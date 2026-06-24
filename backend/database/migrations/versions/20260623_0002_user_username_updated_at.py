"""rename users.display_name -> username; add users.updated_at

Revision ID: 20260623_0002
Revises: 20260623_0001
Create Date: 2026-06-23
"""

import sqlalchemy as sa
from alembic import op

revision = "20260623_0002"
down_revision = "20260623_0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column("users", "display_name", new_column_name="username")
    op.add_column(
        "users",
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
    )


def downgrade() -> None:
    op.drop_column("users", "updated_at")
    op.alter_column("users", "username", new_column_name="display_name")
