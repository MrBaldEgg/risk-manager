import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.answer import Answer
from app.models.project import Project
from app.models.question import Question, QuestionCategory
from app.models.risk import Risk
from app.models.risk_analysis import RiskAnalysis, AnalysisStatus
from app.models.user import User
from app.schemas.risk import (
    ConcernCreate,
    ConcernResponse,
    RiskCreate,
    RiskResponse,
    RiskUpdate,
)
from app.services.risk_generator import risk_generator


router = APIRouter()


async def _check_project_owner(
    db: AsyncSession, project_id: str, user: User
) -> Project:
    """Проверяет, что проект принадлежит текущему пользователю."""
    result = await db.execute(
        select(Project).where(
            Project.id == project_id,
            Project.owner_id == user.id,
        )
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")
    return project


@router.post(
    "/{project_id}/risks/",
    response_model=RiskResponse,
    status_code=status.HTTP_201_CREATED,
)
async def add_risk_to_project(
    project_id: str,
    payload: RiskCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Добавление риска вручную."""
    await _check_project_owner(db, project_id, current_user)

    risk = Risk(
        id=str(uuid.uuid4()),
        title=payload.title,
        description=payload.description,
        category=payload.category,
        probability=payload.probability,
        impact=payload.impact,
        project_id=project_id,
    )
    risk.calculate_priority()

    db.add(risk)
    await db.commit()
    await db.refresh(risk)

    return RiskResponse.model_validate(risk)


@router.get(
    "/{project_id}/risks/",
    response_model=list[RiskResponse],
)
async def list_project_risks(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Список всех рисков проекта."""
    await _check_project_owner(db, project_id, current_user)

    result = await db.execute(
        select(Risk)
        .where(Risk.project_id == project_id)
        .order_by(Risk.created_at.desc())
    )
    risks = result.scalars().all()

    return [RiskResponse.model_validate(r) for r in risks]


@router.get(
    "/{project_id}/risks/{risk_id}",
    response_model=RiskResponse,
)
async def get_risk(
    project_id: str,
    risk_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Получение информации о конкретном риске."""
    await _check_project_owner(db, project_id, current_user)
    

    result = await db.execute(
        select(Risk).where(
            Risk.id == risk_id,
            Risk.project_id == project_id,
        )
    )
    risk = result.scalar_one_or_none()
    if not risk:
        raise HTTPException(status_code=404, detail="Риск не найден")

    return RiskResponse.model_validate(risk)


@router.patch(
    "/{project_id}/risks/{risk_id}",
    response_model=RiskResponse,
)
async def update_risk(
    project_id: str,
    risk_id: str,
    payload: RiskUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Обновление риска. При изменении P/I пересчитывается приоритет."""
    await _check_project_owner(db, project_id, current_user)

    result = await db.execute(
        select(Risk).where(
            Risk.id == risk_id,
            Risk.project_id == project_id,
        )
    )
    risk = result.scalar_one_or_none()
    if not risk:
        raise HTTPException(status_code=404, detail="Риск не найден")

    if payload.title is not None:
        risk.title = payload.title
    if payload.description is not None:
        risk.description = payload.description
    if payload.category is not None:
        risk.category = payload.category
    if payload.probability is not None:
        risk.probability = payload.probability
    if payload.impact is not None:
        risk.impact = payload.impact

    if payload.probability is not None or payload.impact is not None:
        risk.calculate_priority()

    await db.commit()
    await db.refresh(risk)

    return RiskResponse.model_validate(risk)


@router.delete(
    "/{project_id}/risks/{risk_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_risk(
    project_id: str,
    risk_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Удаление риска."""
    await _check_project_owner(db, project_id, current_user)

    result = await db.execute(
        select(Risk).where(
            Risk.id == risk_id,
            Risk.project_id == project_id,
        )
    )
    risk = result.scalar_one_or_none()
    if not risk:
        raise HTTPException(status_code=404, detail="Риск не найден")

    await db.delete(risk)
    await db.commit()


@router.post(
    "/{project_id}/risks/concern",
    response_model=ConcernResponse,
    status_code=status.HTTP_201_CREATED,
)
async def submit_concern(
    project_id: str,
    payload: ConcernCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Принять текст «переживания», прогнать через risk_generator, сохранить риски."""
    cleaned = payload.text.strip()
    if len(cleaned) < 3:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Текст переживания слишком короткий",
        )

    project = await _check_project_owner(db, project_id, current_user)

    q_result = await db.execute(
        select(Question)
        .where(Question.category == QuestionCategory.FREE_FORM)
        .limit(1)
    )
    free_form_q = q_result.scalar_one_or_none()
    if not free_form_q:
        raise HTTPException(
            status_code=500,
            detail="В системе нет FREE_FORM-вопроса",
        )

    analysis = RiskAnalysis(
        id=str(uuid.uuid4()),
        user_id=current_user.id,
        project_id=project.id,
        status=AnalysisStatus.COMPLETED,
    )
    db.add(analysis)
    await db.flush()

    answer = Answer(
        id=str(uuid.uuid4()),
        text=cleaned,
        analysis_id=analysis.id,
        question_id=free_form_q.id,
    )
    db.add(answer)
    await db.flush()

    generated = risk_generator.analyze_answers(
        [answer], {answer.id: "free_form"}
    )
    generated = [r for r in generated if r.title != "Неопределенный риск"]

    if not generated:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                "Не удалось определить риск из этого описания. "
                "Попробуйте упомянуть конкретную угрозу: "
                "конкурент, налоговая, поставщик, увольнение, сбой и т.п."
            ),
        )

    created: list[Risk] = []
    for r in generated:
        r.project_id = project.id
        r.analysis_id = analysis.id
        db.add(r)
        created.append(r)

    await db.commit()
    for r in created:
        await db.refresh(r)

    return ConcernResponse(
        analysis_id=analysis.id,
        risks=[RiskResponse.model_validate(r) for r in created],
    )