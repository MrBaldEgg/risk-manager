from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.project import Project
from app.models.risk import Risk
from app.models.user import User
from app.services.report_generator import render_report_pdf
from urllib.parse import quote
from app.models.answer import Answer
from app.models.question import Question
from app.models.risk_analysis import RiskAnalysis

router = APIRouter()


@router.get("/{project_id}/report/pdf")
async def download_project_report(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Сгенерировать PDF-отчёт по проекту и вернуть файлом."""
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

    risks_result = await db.execute(
        select(Risk).where(Risk.project_id == project.id)
    )
    risks = list(risks_result.scalars().all())

    latest_analysis_result = await db.execute(
    select(RiskAnalysis)
    .where(RiskAnalysis.project_id == project.id)
    .order_by(RiskAnalysis.created_at.desc())
    .limit(1)
)
    latest_analysis = latest_analysis_result.scalar_one_or_none()

    matrix_items = []
    if latest_analysis:
        rows = await db.execute(
            select(Answer, Question)
            .join(Question, Answer.question_id == Question.id)
            .where(Answer.analysis_id == latest_analysis.id)
            .order_by(Question.order)
        )
        for answer, question in rows.all():
            matrix_items.append({
                "text": answer.text,
                "category": answer.display_category or question.category,
            })

    pdf_bytes = render_report_pdf(project, current_user, risks, matrix_items)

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