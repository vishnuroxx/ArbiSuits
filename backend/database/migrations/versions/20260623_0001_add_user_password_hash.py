"""add user password_hash

Revision ID: 20260623_0001
Revises: d41e0fd909eb
Create Date: 2026-06-23
"""

import sqlalchemy as sa
from alembic import op

revision = "20260623_0001"
down_revision = "d41e0fd909eb"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("password_hash", sa.Text(), nullable=False))


def downgrade() -> None:
    op.drop_column("users", "password_hash")
