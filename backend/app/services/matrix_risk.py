import uuid

from app.models.matrix_point import MatrixPoint
from app.models.risk import Risk, RiskCategory
from app.services.risk_generator import risk_generator


RISKY_SECTORS = {
    "swot_weakness": (RiskCategory.OPERATIONAL, 3, 3),
    "swot_threat": (RiskCategory.MARKET, 3, 4),
    "pest_political": (RiskCategory.LEGAL, 2, 4),
    "pest_economic": (RiskCategory.FINANCIAL, 3, 3),
    "pest_social": (RiskCategory.REPUTATIONAL, 2, 3),
    "pest_technological": (RiskCategory.IT, 3, 3),
}


def risk_from_point(point: MatrixPoint) -> Risk | None:
    """Создаёт Risk из точки матрицы, если её сектор «рисковый»."""
    if point.category not in RISKY_SECTORS:
        return None

    fake = type("FakeAnswer", (), {
        "text": point.text,
    })()
    candidates = risk_generator.analyze_answers([fake])
    candidates = [r for r in candidates if r.title != "Неопределенный риск"]

    if candidates:
        risk = candidates[0]
        risk.id = str(uuid.uuid4())
    else:
        cat, p, i = RISKY_SECTORS[point.category]
        risk = Risk(
            id=str(uuid.uuid4()),
            title=point.text[:500],
            description=f"Из матрицы: {point.category}",
            category=cat,
            probability=p,
            impact=i,
        )
        risk.calculate_priority()

    risk.project_id = point.project_id
    return risk