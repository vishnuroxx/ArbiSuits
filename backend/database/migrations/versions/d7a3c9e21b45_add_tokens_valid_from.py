"""Add users.tokens_valid_from for server-side token revocation on logout

A logout stamps this column with the current time; any JWT whose `iat` predates
it is rejected by get_current_user. NULL means nothing has been revoked yet.

Revision ID: d7a3c9e21b45
Revises: b2e1f4c7a9d3
Create Date: 2026-07-19
"""

from alembic import op
import sqlalchemy as sa


revision = 'd7a3c9e21b45'
down_revision = 'b2e1f4c7a9d3'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('users', sa.Column('tokens_valid_from', sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column('users', 'tokens_valid_from')
