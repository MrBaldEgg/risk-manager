import enum

from sqlalchemy import (
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.db.base import Base


class RiskSolutionStatus(str, enum.Enum):
    ACTIVE = "active"
    COMPLETED = "completed"
    OVERDUE = "overdue"


class TemplateSolution(Base):
    """Типовое решение из банка (шаблон)."""

    __tablename__ = "template_solutions"

    id = Column(String(36), primary_key=True, index=True)
    risk_category = Column(String(50), nullable=False, index=True)
    business_sphere = Column(String(50), nullable=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    duration_days = Column(Integer, nullable=False, default=30)

    steps = relationship(
        "SolutionStepTemplate",
        back_populates="solution",
        cascade="all, delete-orphan",
        order_by="SolutionStepTemplate.order",
        lazy="selectin",
    )


class SolutionStepTemplate(Base):
    """Шаг типового решения (шаблон)."""

    __tablename__ = "solution_steps_template"

    id = Column(String(36), primary_key=True, index=True)
    solution_id = Column(
        String(36),
        ForeignKey("template_solutions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    order = Column(Integer, nullable=False, default=0)
    title = Column(String(255), nullable=False)
    offset_days = Column(Integer, nullable=False, default=0)

    solution = relationship("TemplateSolution", back_populates="steps")


class RiskSolution(Base):
    """План, выбранный пользователем для конкретного риска."""

    __tablename__ = "risk_solutions"

    id = Column(String(36), primary_key=True, index=True)
    risk_id = Column(
        String(36),
        ForeignKey("risks.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    template_id = Column(
        String(36),
        ForeignKey("template_solutions.id", ondelete="SET NULL"),
        nullable=True,
    )
    title = Column(String(255), nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    status = Column(
        String(20),
        nullable=False,
        default=RiskSolutionStatus.ACTIVE.value,
    )
    completed_at = Column(DateTime(timezone=True), nullable=True)

    steps = relationship(
        "RiskSolutionStep",
        back_populates="solution",
        cascade="all, delete-orphan",
        order_by="RiskSolutionStep.order",
        lazy="selectin",
        
    )

    risk = relationship("Risk", lazy="selectin", viewonly=True)

    @property
    def risk_title(self) -> str | None:
        return self.risk.title if self.risk else None


class RiskSolutionStep(Base):
    """Конкретный шаг плана (редактируемый пользователем)."""

    __tablename__ = "risk_solution_steps"

    id = Column(String(36), primary_key=True, index=True)
    solution_id = Column(
        String(36),
        ForeignKey("risk_solutions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    order = Column(Integer, nullable=False, default=0)
    title = Column(String(255), nullable=False)
    due_date = Column(Date, nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    solution = relationship("RiskSolution", back_populates="steps")