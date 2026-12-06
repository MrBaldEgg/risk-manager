import uuid
from datetime import date, datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.project import Project
from app.models.risk import Risk
from app.models.solution import (
    RiskSolution,
    RiskSolutionStatus,
    RiskSolutionStep,
    TemplateSolution,
)
from app.models.user import User
from app.schemas.solution import (
    CreateSolutionRequest,
    RiskSolutionResponse,
    SolutionTemplateResponse,
    UpdateSolutionRequest,
    UpdateStepRequest,
)

router = APIRouter()


async def _check_project_owner(
    db: AsyncSession, project_id: str, user: User
) -> Project:
    result = await db.execute(
        select(Project).where(
            Project.id == project_id, Project.owner_id == user.id
        )
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")
    return project


def _refresh_status(sol: RiskSolution) -> bool:
    """Пересчитать статус решения. Возвращает True, если изменился."""
    today = date.today()
    all_done = bool(sol.steps) and all(
        s.completed_at is not None for s in sol.steps
    )

    if all_done:
        new_status = RiskSolutionStatus.COMPLETED.value
        new_completed = sol.completed_at or datetime.now(timezone.utc)
    elif sol.end_date < today:
        new_status = RiskSolutionStatus.OVERDUE.value
        new_completed = None
    else:
        new_status = RiskSolutionStatus.ACTIVE.value
        new_completed = None

    changed = False
    if sol.status != new_status:
        sol.status = new_status
        changed = True
    if sol.completed_at != new_completed:
        sol.completed_at = new_completed
        changed = True
    return changed


@router.get(
    "/{project_id}/risks/{risk_id}/recommendations",
    response_model=list[SolutionTemplateResponse],
)
async def get_recommendations(
    project_id: str,
    risk_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Типовые решения для риска: приоритет — решения под сферу проекта."""
    project = await _check_project_owner(db, project_id, current_user)

    risk_result = await db.execute(
        select(Risk).where(
            Risk.id == risk_id, Risk.project_id == project_id
        )
    )
    risk = risk_result.scalar_one_or_none()
    if not risk:
        raise HTTPException(status_code=404, detail="Риск не найден")

    risk_cat = getattr(risk.category, "value", risk.category)
    sphere = getattr(project.sphere, "value", project.sphere)

    result = await db.execute(
        select(TemplateSolution)
        .where(
            TemplateSolution.risk_category == risk_cat,
            (TemplateSolution.business_sphere == sphere)
            | (TemplateSolution.business_sphere.is_(None)),
        )
        .order_by(
            # Решения под сферу — выше общих
            (TemplateSolution.business_sphere == sphere).desc(),
            TemplateSolution.title,
        )
    )
    templates = result.scalars().all()
    return templates


@router.post(
    "/{project_id}/risks/{risk_id}/solutions",
    response_model=RiskSolutionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_solution_from_template(
    project_id: str,
    risk_id: str,
    payload: CreateSolutionRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Создать план по типовому решению."""
    await _check_project_owner(db, project_id, current_user)

    risk_result = await db.execute(
        select(Risk).where(
            Risk.id == risk_id, Risk.project_id == project_id
        )
    )
    risk = risk_result.scalar_one_or_none()
    if not risk:
        raise HTTPException(status_code=404, detail="Риск не найден")

    template = await db.get(TemplateSolution, payload.template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Шаблон не найден")

    start = payload.start_date or date.today()
    end = start + timedelta(days=template.duration_days)

    sol = RiskSolution(
        id=str(uuid.uuid4()),
        risk_id=risk_id,
        template_id=template.id,
        title=template.title,
        start_date=start,
        end_date=end,
        status=RiskSolutionStatus.ACTIVE.value,
    )
    db.add(sol)
    await db.flush()

    for step_tpl in template.steps:
        due = start + timedelta(days=step_tpl.offset_days)
        if due > end:
            due = end
        db.add(
            RiskSolutionStep(
                id=str(uuid.uuid4()),
                solution_id=sol.id,
                order=step_tpl.order,
                title=step_tpl.title,
                due_date=due,
            )
        )

    await db.commit()
    await db.refresh(sol)
    return sol


@router.get(
    "/{project_id}/risks/{risk_id}/solutions",
    response_model=list[RiskSolutionResponse],
)
async def list_risk_solutions(
    project_id: str,
    risk_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Все планы для конкретного риска."""
    await _check_project_owner(db, project_id, current_user)

    result = await db.execute(
        select(RiskSolution)
        .join(Risk, RiskSolution.risk_id == Risk.id)
        .where(
            RiskSolution.risk_id == risk_id,
            Risk.project_id == project_id,
        )
        .order_by(RiskSolution.created_at.desc())
    )
    solutions = list(result.scalars().all())

    changed = any(_refresh_status(s) for s in solutions)
    if changed:
        await db.commit()
        for s in solutions:
            await db.refresh(s)

    return solutions


@router.get(
    "/{project_id}/solutions",
    response_model=list[RiskSolutionResponse],
)
async def list_project_solutions(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Все планы проекта — для календаря и истории."""
    await _check_project_owner(db, project_id, current_user)

    result = await db.execute(
        select(RiskSolution)
        .join(Risk, RiskSolution.risk_id == Risk.id)
        .where(Risk.project_id == project_id)
        .order_by(RiskSolution.end_date)
    )
    solutions = list(result.scalars().all())

    changed = any(_refresh_status(s) for s in solutions)
    if changed:
        await db.commit()
        for s in solutions:
            await db.refresh(s)

    return solutions


@router.patch(
    "/{project_id}/solutions/{solution_id}",
    response_model=RiskSolutionResponse,
)
async def update_solution(
    project_id: str,
    solution_id: str,
    payload: UpdateSolutionRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Редактировать план (название, даты)."""
    await _check_project_owner(db, project_id, current_user)

    result = await db.execute(
        select(RiskSolution)
        .join(Risk, RiskSolution.risk_id == Risk.id)
        .where(
            RiskSolution.id == solution_id,
            Risk.project_id == project_id,
        )
    )
    sol = result.scalar_one_or_none()
    if not sol:
        raise HTTPException(status_code=404, detail="План не найден")

    if payload.title is not None:
        sol.title = payload.title
    if payload.start_date is not None:
        sol.start_date = payload.start_date
    if payload.end_date is not None:
        sol.end_date = payload.end_date
    if sol.end_date < sol.start_date:
        raise HTTPException(
            status_code=422, detail="Конец раньше начала"
        )

    _refresh_status(sol)
    await db.commit()
    await db.refresh(sol)
    return sol


@router.patch(
    "/{project_id}/solutions/{solution_id}/steps/{step_id}",
    response_model=RiskSolutionResponse,
)
async def update_solution_step(
    project_id: str,
    solution_id: str,
    step_id: str,
    payload: UpdateStepRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Редактировать шаг: заголовок, дата, отметка выполнения."""
    await _check_project_owner(db, project_id, current_user)

    result = await db.execute(
        select(RiskSolution)
        .join(Risk, RiskSolution.risk_id == Risk.id)
        .where(
            RiskSolution.id == solution_id,
            Risk.project_id == project_id,
        )
    )
    sol = result.scalar_one_or_none()
    if not sol:
        raise HTTPException(status_code=404, detail="План не найден")

    step = next((s for s in sol.steps if s.id == step_id), None)
    if not step:
        raise HTTPException(status_code=404, detail="Шаг не найден")

    if payload.title is not None:
        step.title = payload.title
    if payload.due_date is not None:
        step.due_date = payload.due_date
    if payload.completed is not None:
        step.completed_at = (
            datetime.now(timezone.utc) if payload.completed else None
        )

    _refresh_status(sol)
    await db.commit()
    await db.refresh(sol)
    return sol


@router.delete(
    "/{project_id}/solutions/{solution_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_solution(
    project_id: str,
    solution_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Удалить план (шаги удалятся каскадом)."""
    await _check_project_owner(db, project_id, current_user)

    result = await db.execute(
        select(RiskSolution)
        .join(Risk, RiskSolution.risk_id == Risk.id)
        .where(
            RiskSolution.id == solution_id,
            Risk.project_id == project_id,
        )
    )
    sol = result.scalar_one_or_none()
    if not sol:
        raise HTTPException(status_code=404, detail="План не найден")

    await db.delete(sol)
    await db.commit()