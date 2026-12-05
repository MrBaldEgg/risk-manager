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

    pdf_bytes = render_report_pdf(project, current_user, risks)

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