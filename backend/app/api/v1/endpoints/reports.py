from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.answer import Answer
from app.models.project import Project
from app.models.question import Question, QuestionCategory
from app.models.risk import Risk
from app.models.risk_analysis import RiskAnalysis
from app.models.solution import TemplateSolution
from app.models.user import User
from app.services.report_generator import render_report_pdf

router = APIRouter()

# 8 категорий SWOT/PEST (enum-объекты для SQL-фильтра)
MATRIX_ENUM_CATEGORIES = [
    QuestionCategory.SWOT_STRENGTH,
    QuestionCategory.SWOT_WEAKNESS,
    QuestionCategory.SWOT_OPPORTUNITY,
    QuestionCategory.SWOT_THREAT,
    QuestionCategory.PEST_POLITICAL,
    QuestionCategory.PEST_ECONOMIC,
    QuestionCategory.PEST_SOCIAL,
    QuestionCategory.PEST_TECHNOLOGICAL,
]


def _value(x):
    """Достать .value у enum, иначе вернуть как есть."""
    return getattr(x, "value", x)


@router.get("/{project_id}/report/pdf")
async def download_project_report(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Сгенерировать PDF-отчёт по проекту."""
    # 1. Проект
    project_result = await db.execute(
        select(Project).where(
            Project.id == project_id,
            Project.owner_id == current_user.id,
        )
    )
    project = project_result.scalar_one_or_none()
    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Проект не найден",
        )

    # 2. Риски проекта
    risks_result = await db.execute(
        select(Risk).where(Risk.project_id == project.id)
    )
    risks = list(risks_result.scalars().all())

    # 3. Матрицы SWOT/PEST — берём последний анализ, в котором ЕСТЬ
    #    ответы на SWOT/PEST-вопросы (а не просто последний по дате,
    #    иначе «переживание» перебивает анкету)
    latest_analysis_result = await db.execute(
        select(RiskAnalysis)
        .join(Answer, Answer.analysis_id == RiskAnalysis.id)
        .join(Question, Answer.question_id == Question.id)
        .where(
            RiskAnalysis.project_id == project.id,
            Question.category.in_(MATRIX_ENUM_CATEGORIES),
        )
        .order_by(RiskAnalysis.created_at.desc())
        .limit(1)
    )
    latest_analysis = latest_analysis_result.scalar_one_or_none()

    matrix_items: list[dict] = []
    if latest_analysis:
        rows = await db.execute(
            select(Answer, Question)
            .join(Question, Answer.question_id == Question.id)
            .where(Answer.analysis_id == latest_analysis.id)
            .order_by(Question.order)
        )
        for answer, question in rows.all():
            effective = _value(answer.display_category) if answer.display_category else _value(question.category)
            matrix_items.append({
                "text": answer.text,
                "category": effective,
            })

    # 4. Рекомендации по высокоприоритетным рискам
    sphere = _value(project.sphere)
    high_risks = [
        r for r in risks
        if _value(r.priority) == "high"
    ]
    # Сортируем high-риски по P×I убыванию — самые критичные сверху
    high_risks.sort(key=lambda r: -(r.probability * r.impact))

    recommendations: list[dict] = []
    for risk in high_risks:
        risk_cat = _value(risk.category)
        tpl_result = await db.execute(
            select(TemplateSolution)
            .where(
                TemplateSolution.risk_category == risk_cat,
                (TemplateSolution.business_sphere == sphere)
                | (TemplateSolution.business_sphere.is_(None)),
            )
            .order_by(
                (TemplateSolution.business_sphere == sphere).desc(),
                TemplateSolution.duration_days,
            )
            .limit(3)
        )
        templates = tpl_result.scalars().all()
        if not templates:
            continue
        recommendations.append({
            "risk_title": risk.title,
            "risk_category": risk_cat,
            "probability": risk.probability,
            "impact": risk.impact,
            "product": risk.probability * risk.impact,
            "templates": [
                {"title": t.title, "duration_days": t.duration_days}
                for t in templates
            ],
        })

    # 5. PDF
    pdf_bytes = render_report_pdf(
        project, current_user, risks, matrix_items, recommendations
    )

    # 6. Имя файла
    safe_ascii_name = "".join(
        c if c.isalnum() and ord(c) < 128 or c in " -_" else "_"
        for c in project.name
    )[:60].strip() or "report"
    ascii_filename = f"{safe_ascii_name}-report.pdf"

    utf8_filename = f"{project.name}-отчёт.pdf"
    encoded_utf8 = quote(utf8_filename, safe="")

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": (
                f'attachment; filename="{ascii_filename}"; '
                f"filename*=UTF-8''{encoded_utf8}"
            ),
        },
    )