import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.user import User
from app.models.project import Project
from app.models.question import Question, QuestionCategory
from app.models.answer import Answer
from app.models.matrix_point import MatrixPoint
from app.models.risk_analysis import RiskAnalysis, AnalysisStatus
from app.models.risk import Risk
from app.schemas.questionnaire import (
    QuestionResponse,
    AnswerCreate,
    AnswerResponse,
    SubmitRequest,
    AnalysisResponse,
)
from app.services.risk_generator import risk_generator
from app.api.deps import get_current_active_user

router = APIRouter(prefix="/questionnaire", tags=["questionnaire"])

# 8 категорий, которые попадают в матрицы
MATRIX_CATEGORIES = {
    QuestionCategory.SWOT_STRENGTH,
    QuestionCategory.SWOT_WEAKNESS,
    QuestionCategory.SWOT_OPPORTUNITY,
    QuestionCategory.SWOT_THREAT,
    QuestionCategory.PEST_POLITICAL,
    QuestionCategory.PEST_ECONOMIC,
    QuestionCategory.PEST_SOCIAL,
    QuestionCategory.PEST_TECHNOLOGICAL,
}


@router.get("/questions", response_model=List[QuestionResponse])
async def get_questions(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Получить список вопросов анкеты."""
    result = await db.execute(
        select(Question).order_by(Question.order)
    )
    questions = result.scalars().all()
    return questions


@router.post("/submit", response_model=AnalysisResponse, status_code=status.HTTP_201_CREATED)
async def submit_questionnaire(
    request: SubmitRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Отправить ответы на анкету.
    Создает сессию анализа, сохраняет ответы, обновляет матрицы SWOT/PEST,
    генерирует риски.
    """
    # Проверка принадлежности проекта пользователю
    result = await db.execute(
        select(Project).where(
            Project.id == request.project_id,
            Project.owner_id == current_user.id
        )
    )
    project = result.scalar_one_or_none()

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Проект не найден"
        )

    # Сессия анализа
    analysis = RiskAnalysis(
        id=str(uuid.uuid4()),
        user_id=current_user.id,
        project_id=project.id,
        status=AnalysisStatus.IN_PROGRESS
    )
    db.add(analysis)

    # Ответы
    answers = []
    for answer_in in request.answers:
        answer = Answer(
            id=str(uuid.uuid4()),
            text=answer_in.text,
            question_id=answer_in.question_id,
            analysis_id=analysis.id
        )
        db.add(answer)
        answers.append(answer)

    await db.flush()

    # Загружаем вопросы одним запросом (чтобы знать их категории)
    question_ids = [a.question_id for a in request.answers]
    q_result = await db.execute(
        select(Question).where(Question.id.in_(question_ids))
    )
    questions_map = {q.id: q for q in q_result.scalars().all()}

    # Удаляем старые точки матриц из предыдущих анкет
    # (ручные точки с source='manual' сохраняем)
    await db.execute(
        delete(MatrixPoint).where(
            MatrixPoint.project_id == project.id,
            MatrixPoint.source == "questionnaire",
        )
    )

    # Создаём новые точки матриц из ответов
    for answer in answers:
        question = questions_map.get(answer.question_id)
        if not question:
            continue
        if question.category in MATRIX_CATEGORIES:
            cat_value = getattr(question.category, "value", question.category)
            mp = MatrixPoint(
                id=str(uuid.uuid4()),
                project_id=project.id,
                category=cat_value,
                text=answer.text.strip(),
                source="questionnaire",
                source_answer_id=answer.id,
            )
            db.add(mp)

    # Генерация рисков
    question_categories = {
        answer.id: getattr(questions_map[answer.question_id].category, "value",
                        questions_map[answer.question_id].category)
        for answer in answers
        if answer.question_id in questions_map
    }

    generated_risks = risk_generator.analyze_answers(answers, question_categories)

    # Привязка к проекту
    for risk in generated_risks:
        risk.project_id = project.id
        risk.analysis_id = analysis.id
        db.add(risk)

    analysis.status = AnalysisStatus.COMPLETED

    await db.commit()
    await db.refresh(analysis)

    return analysis