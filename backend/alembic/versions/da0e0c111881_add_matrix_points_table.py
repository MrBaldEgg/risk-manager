"""add matrix_points table

Revision ID: da0e0c111881
Revises: 1a6b3a10aa23
Create Date: 2026-12-06 00:55:30.002250

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'da0e0c111881'
down_revision: Union[str, None] = '1a6b3a10aa23'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "matrix_points",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("project_id", sa.String(length=36), nullable=False),
        sa.Column("category", sa.String(length=50), nullable=False),
        sa.Column("text", sa.Text(), nullable=False),
        sa.Column("source", sa.String(length=20), nullable=False),
        sa.Column("source_answer_id", sa.String(length=36), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True),
                  server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True),
                  server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_matrix_points_project_id", "matrix_points", ["project_id"])

    op.execute("""
        INSERT INTO matrix_points (
            id, project_id, category, text, source, source_answer_id,
            created_at, updated_at
        )
        SELECT
            gen_random_uuid()::text,
            l.project_id,
            COALESCE(a.display_category, q.category::text),
            a.text,
            'questionnaire',
            a.id,
            a.created_at,
            a.updated_at
        FROM answers a
        JOIN questions q ON a.question_id = q.id
        JOIN (
            SELECT DISTINCT ON (project_id) project_id, id
            FROM risk_analyses
            WHERE status = 'COMPLETED'
            ORDER BY project_id, created_at DESC
        ) l ON a.analysis_id = l.id
        WHERE q.category::text IN (
            'swot_strength', 'swot_weakness',
            'swot_opportunity', 'swot_threat',
            'pest_political', 'pest_economic',
            'pest_social', 'pest_technological'
        )
    """)


def downgrade() -> None:
    op.drop_index("ix_matrix_points_project_id", table_name="matrix_points")
    op.drop_table("matrix_points")
