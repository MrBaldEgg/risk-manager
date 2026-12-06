"""add solutions bank and risk plans

Revision ID: 9fbc0e6fa6eb
Revises: da0e0c111881
Create Date: 2026-12-06 19:45:07.466845

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '9fbc0e6fa6eb'
down_revision: Union[str, None] = 'da0e0c111881'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # === 1. Таблицы ===
    op.create_table(
        "template_solutions",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("risk_category", sa.String(length=50), nullable=False),
        sa.Column("business_sphere", sa.String(length=50), nullable=True),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("duration_days", sa.Integer(), nullable=False, server_default="30"),
        sa.Column("created_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_template_solutions_risk_category", "template_solutions", ["risk_category"])
    op.create_index("ix_template_solutions_business_sphere", "template_solutions", ["business_sphere"])

    op.create_table(
        "solution_steps_template",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("solution_id", sa.String(length=36), nullable=False),
        sa.Column("order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("offset_days", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["solution_id"], ["template_solutions.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_solution_steps_template_solution_id", "solution_steps_template", ["solution_id"])

    op.create_table(
        "risk_solutions",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("risk_id", sa.String(length=36), nullable=False),
        sa.Column("template_id", sa.String(length=36), nullable=True),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("start_date", sa.Date(), nullable=False),
        sa.Column("end_date", sa.Date(), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="active"),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["risk_id"], ["risks.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["template_id"], ["template_solutions.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_risk_solutions_risk_id", "risk_solutions", ["risk_id"])

    op.create_table(
        "risk_solution_steps",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("solution_id", sa.String(length=36), nullable=False),
        sa.Column("order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("due_date", sa.Date(), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True),
                  server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["solution_id"], ["risk_solutions.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_risk_solution_steps_solution_id", "risk_solution_steps", ["solution_id"])

    # === 2. Сид банка решений ===
    from app.services.solution_bank_seed import SOLUTION_BANK

    conn = op.get_bind()

    template_table = sa.table(
        "template_solutions",
        sa.column("id", sa.String),
        sa.column("risk_category", sa.String),
        sa.column("business_sphere", sa.String),
        sa.column("title", sa.String),
        sa.column("description", sa.Text),
        sa.column("duration_days", sa.Integer),
    )
    steps_table = sa.table(
        "solution_steps_template",
        sa.column("id", sa.String),
        sa.column("solution_id", sa.String),
        sa.column("order", sa.Integer),
        sa.column("title", sa.String),
        sa.column("offset_days", sa.Integer),
    )

    templates_to_insert = []
    steps_to_insert = []

    for t in SOLUTION_BANK:
        templates_to_insert.append({
            "id": t["id"],
            "risk_category": t["risk_category"],
            "business_sphere": t.get("business_sphere"),
            "title": t["title"],
            "description": t.get("description"),
            "duration_days": t["duration_days"],
        })
        for s in t["steps"]:
            steps_to_insert.append({
                "id": f"{t['id']}-s{s['order']}",
                "solution_id": t["id"],
                "order": s["order"],
                "title": s["title"],
                "offset_days": s["offset_days"],
            })

    op.bulk_insert(template_table, templates_to_insert)
    op.bulk_insert(steps_table, steps_to_insert)


def downgrade() -> None:
    op.drop_index("ix_risk_solution_steps_solution_id", table_name="risk_solution_steps")
    op.drop_table("risk_solution_steps")
    op.drop_index("ix_risk_solutions_risk_id", table_name="risk_solutions")
    op.drop_table("risk_solutions")
    op.drop_index("ix_solution_steps_template_solution_id", table_name="solution_steps_template")
    op.drop_table("solution_steps_template")
    op.drop_index("ix_template_solutions_business_sphere", table_name="template_solutions")
    op.drop_index("ix_template_solutions_risk_category", table_name="template_solutions")
    op.drop_table("template_solutions")