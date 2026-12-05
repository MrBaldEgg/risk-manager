from sqlalchemy import Column, ForeignKey, String, Text

from app.db.base import Base


class MatrixPoint(Base):
    __tablename__ = "matrix_points"

    id = Column(String(36), primary_key=True, index=True)
    project_id = Column(
        String(36),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    category = Column(
        String(50),
        nullable=False,
        comment="swot_strength | ... | pest_technological",
    )
    text = Column(Text, nullable=False)
    source = Column(
        String(20),
        nullable=False,
        default="manual",
        comment="questionnaire | manual",
    )
    source_answer_id = Column(String(36), nullable=True)