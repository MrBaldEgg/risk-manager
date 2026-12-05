import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.matrix_point import MatrixPoint
from app.models.project import Project
from app.models.user import User
from app.schemas.matrix import (
    MatrixGroupResponse,
    MatrixItemCreate,
    MatrixItemResponse,
    MatrixItemUpdate,
)
from app.services.matrix_risk import risk_from_point

router = APIRouter()

SWOT_CATEGORIES = {
    "swot_strength", "swot_weakness",
    "swot_opportunity", "swot_threat",
}
PEST_CATEGORIES = {
    "pest_political", "pest_economic",
    "pest_social", "pest_technological",
}
ALL_CATEGORIES = SWOT_CATEGORIES | PEST_CATEGORIES


async def _check_project_owner(
    db: AsyncSession, project_id: str, user: User
) -> Project:
    result = await db.execute(
        select(Project).where(
            Project.id == project_id, Project.owner_id == user.id,
        )
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")
    return project


@router.get("/{project_id}/matrix", response_model=MatrixGroupResponse)
async def get_project_matrix(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Вернуть точки SWOT/PEST проекта."""
    await _check_project_owner(db, project_id, current_user)

    result = await db.execute(
        select(MatrixPoint)
        .where(MatrixPoint.project_id == project_id)
        .order_by(MatrixPoint.created_at)
    )
    points = result.scalars().all()

    swot: list[MatrixItemResponse] = []
    pest: list[MatrixItemResponse] = []

    for p in points:
        item = MatrixItemResponse(
            id=p.id,
            text=p.text,
            category=p.category,
            original_category=p.category,
            question_id="",  # оставлено для совместимости схемы
            order=0,
        )
        if p.category in SWOT_CATEGORIES:
            swot.append(item)
        elif p.category in PEST_CATEGORIES:
            pest.append(item)

    return MatrixGroupResponse(swot=swot, pest=pest, analysis_id=None)


@router.post(
    "/{project_id}/matrix/points",
    response_model=MatrixItemResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_matrix_point(
    project_id: str,
    payload: MatrixItemCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Создать точку матрицы вручную. Если сектор рисковый — создать Risk."""
    await _check_project_owner(db, project_id, current_user)

    if payload.category not in ALL_CATEGORIES:
        raise HTTPException(
            status_code=422,
            detail=f"Недопустимая категория: {payload.category}",
        )

    point = MatrixPoint(
        id=str(uuid.uuid4()),
        project_id=project_id,
        category=payload.category,
        text=payload.text.strip(),
        source="manual",
    )
    db.add(point)
    await db.flush()

    # Автоматически создаём риск, если сектор рисковый
    risk = risk_from_point(point)
    if risk is not None:
        db.add(risk)

    await db.commit()
    await db.refresh(point)

    return MatrixItemResponse(
        id=point.id,
        text=point.text,
        category=point.category,
        original_category=point.category,
        question_id="",
        order=0,
    )


@router.patch(
    "/matrix/points/{point_id}",
    response_model=MatrixItemResponse,
)
async def update_matrix_point(
    point_id: str,
    payload: MatrixItemUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Обновить текст или категорию точки."""
    result = await db.execute(
        select(MatrixPoint, Project)
        .join(Project, MatrixPoint.project_id == Project.id)
        .where(
            MatrixPoint.id == point_id,
            Project.owner_id == current_user.id,
        )
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Точка не найдена")

    point, _ = row

    if payload.text is not None:
        point.text = payload.text.strip()

    if payload.display_category is not None:
        if payload.display_category not in ALL_CATEGORIES:
            raise HTTPException(
                status_code=422,
                detail=f"Недопустимая категория: {payload.display_category}",
            )
        point.category = payload.display_category

    await db.commit()
    await db.refresh(point)

    return MatrixItemResponse(
        id=point.id,
        text=point.text,
        category=point.category,
        original_category=point.category,
        question_id="",
        order=0,
    )


@router.delete(
    "/matrix/points/{point_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_matrix_point(
    point_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Удалить точку матрицы. Связанные риски НЕ удаляются."""
    result = await db.execute(
        select(MatrixPoint, Project)
        .join(Project, MatrixPoint.project_id == Project.id)
        .where(
            MatrixPoint.id == point_id,
            Project.owner_id == current_user.id,
        )
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Точка не найдена")

    point, _ = row
    await db.delete(point)
    await db.commit()