from datetime import datetime
from html import escape
from typing import Iterable

from weasyprint import HTML

from app.models.project import Project
from app.models.risk import Risk
from app.models.user import User


PRIORITY_LABELS = {
    "low": "Низкий",
    "medium": "Средний",
    "high": "Высокий",
}

CATEGORY_LABELS = {
    "operational": "Операционный",
    "financial": "Финансовый",
    "personnel": "Кадровый",
    "legal": "Правовой",
    "market": "Рыночный",
    "reputational": "Репутационный",
    "it": "ИТ-риск",
}

SPHERE_LABELS = {
    "retail": "Розничная торговля",
    "services": "Услуги",
    "production": "Производство",
    "it": "ИТ",
    "construction": "Строительство",
    "logistics": "Логистика",
    "finance": "Финансы",
    "other": "Другое",
}


def _priority_ru(value) -> str:
    if value is None:
        return "—"
    # Enum → его value (строка)
    key = getattr(value, "value", value)
    return PRIORITY_LABELS.get(key, str(key))


def _category_ru(value) -> str:
    key = getattr(value, "value", value)
    return CATEGORY_LABELS.get(key, str(key))


def _sphere_ru(value) -> str:
    key = getattr(value, "value", value)
    return SPHERE_LABELS.get(key, str(key))


def _risk_rows(risks: Iterable[Risk]) -> str:
    rows = []
    for i, r in enumerate(risks, start=1):
        rows.append(
            f"""
            <tr>
              <td>{i}</td>
              <td>{escape(r.title)}</td>
              <td>{escape(_category_ru(r.category))}</td>
              <td class="num">{r.probability}</td>
              <td class="num">{r.impact}</td>
              <td class="num">{r.probability * r.impact}</td>
              <td class="prio prio-{getattr(r.priority, 'value', r.priority or 'none')}">
                {escape(_priority_ru(r.priority))}
              </td>
            </tr>
            """
        )
    return "".join(rows) if rows else (
        '<tr><td colspan="7" class="empty">Риски не выявлены</td></tr>'
    )


def build_report_html(
    project: Project,
    user: User,
    risks: list[Risk],
) -> str:
    now = datetime.now().strftime("%d.%m.%Y %H:%M")

    # Сортировка: сначала высокие, внутри — по убыванию P×I
    order = {"high": 0, "medium": 1, "low": 2, None: 3}
    risks_sorted = sorted(
        risks,
        key=lambda r: (
            order.get(getattr(r.priority, "value", r.priority), 3),
            -(r.probability * r.impact),
        ),
    )

    high = sum(1 for r in risks if getattr(r.priority, "value", r.priority) == "high")
    medium = sum(1 for r in risks if getattr(r.priority, "value", r.priority) == "medium")
    low = sum(1 for r in risks if getattr(r.priority, "value", r.priority) == "low")

    top5 = risks_sorted[:5]

    description_html = ""
    if project.description:
        description_html = (
            f'<p class="description">{escape(project.description)}</p>'
        )

    return f"""<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<style>
  @page {{
    size: A4;
    margin: 20mm 15mm 18mm 15mm;
    @bottom-right {{
      content: "Стр. " counter(page) " из " counter(pages);
      font-size: 9pt;
      color: #666;
    }}
  }}
  body {{
    font-family: 'Arial', 'DejaVu Sans', sans-serif;
    font-size: 10.5pt;
    color: #1a1a1a;
    line-height: 1.45;
  }}
  h1 {{
    font-size: 20pt;
    margin: 0 0 4px 0;
    color: #1e40af;
  }}
  h2 {{
    font-size: 13pt;
    margin: 20px 0 8px 0;
    color: #1f2937;
    border-bottom: 1px solid #d1d5db;
    padding-bottom: 4px;
  }}
  .subtitle {{
    color: #6b7280;
    font-size: 10pt;
    margin: 0 0 16px 0;
  }}
  .meta {{
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 12px;
  }}
  .meta td {{
    padding: 4px 0;
    vertical-align: top;
  }}
  .meta td:first-child {{
    width: 140px;
    color: #6b7280;
  }}
  .description {{
    margin: 8px 0 0 0;
    color: #374151;
  }}
  .stats {{
    display: flex;
    gap: 8px;
    margin: 8px 0 12px 0;
  }}
  .stat {{
    padding: 6px 12px;
    border-radius: 6px;
    font-size: 9.5pt;
  }}
  .stat-high {{ background: #fee2e2; color: #991b1b; }}
  .stat-medium {{ background: #fef3c7; color: #92400e; }}
  .stat-low {{ background: #d1fae5; color: #065f46; }}
  .stat-total {{ background: #f3f4f6; color: #374151; }}
  table.risks {{
    width: 100%;
    border-collapse: collapse;
    margin-top: 6px;
  }}
  table.risks th,
  table.risks td {{
    border: 1px solid #e5e7eb;
    padding: 6px 8px;
    text-align: left;
    font-size: 9.5pt;
  }}
  table.risks th {{
    background: #f3f4f6;
    font-weight: 600;
  }}
  td.num {{ text-align: center; }}
  td.prio {{ font-weight: 600; text-align: center; }}
  td.prio-high {{ color: #991b1b; }}
  td.prio-medium {{ color: #92400e; }}
  td.prio-low {{ color: #065f46; }}
  td.empty {{ text-align: center; color: #9ca3af; padding: 16px; }}
  .footer {{
    margin-top: 24px;
    font-size: 9pt;
    color: #9ca3af;
    text-align: center;
  }}
</style>
</head>
<body>
  <h1>Отчёт по анализу рисков</h1>
  <p class="subtitle">АСУР-МП · система управления рисками малого бизнеса</p>

  <h2>Информация о проекте</h2>
  <table class="meta">
    <tr><td>Название</td><td><strong>{escape(project.name)}</strong></td></tr>
    <tr><td>Сфера</td><td>{escape(_sphere_ru(project.sphere))}</td></tr>
    <tr><td>Владелец</td><td>{escape(user.full_name or user.email)}</td></tr>
    <tr><td>Дата формирования</td><td>{now}</td></tr>
  </table>
  {description_html}

  <h2>Сводка по рискам</h2>
  <div class="stats">
    <span class="stat stat-high">Высоких: {high}</span>
    <span class="stat stat-medium">Средних: {medium}</span>
    <span class="stat stat-low">Низких: {low}</span>
    <span class="stat stat-total">Всего: {len(risks)}</span>
  </div>

  <h2>Приоритетные риски</h2>
  <table class="risks">
    <thead>
      <tr>
        <th style="width: 32px;">#</th>
        <th>Риск</th>
        <th style="width: 110px;">Категория</th>
        <th style="width: 90px;">Вероят.</th>
        <th style="width: 70px;">Влияние</th>
        <th style="width: 60px;">P×I</th>
        <th style="width: 90px;">Приоритет</th>
      </tr>
    </thead>
    <tbody>
      {_risk_rows(top5)}
    </tbody>
  </table>

  <div class="footer">
    Сформировано автоматически системой АСУР-МП
  </div>
</body>
</html>"""


def render_report_pdf(
    project: Project,
    user: User,
    risks: list[Risk],
) -> bytes:
    html = build_report_html(project, user, risks)
    return HTML(string=html).write_pdf()