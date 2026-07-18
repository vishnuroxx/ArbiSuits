"""Add user_settings table for per-user valuation preferences

Revision ID: c4f8d2a91e07
Revises: 0a3ed768ba87
Create Date: 2026-07-18
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = 'c4f8d2a91e07'
down_revision = '0a3ed768ba87'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'user_settings',
        sa.Column('user_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id', ondelete='CASCADE'), primary_key=True),
        sa.Column('tax_rate', sa.Numeric(), nullable=False),
        sa.Column('cost_of_equity', sa.Numeric(), nullable=False),
        sa.Column('rnd_multiplier', sa.Numeric(), nullable=False),
        sa.Column('sga_multiplier', sa.Numeric(), nullable=False),
        sa.Column('current_ratio_sensitivity', sa.Numeric(), nullable=False),
        sa.Column('pe_ratio_sensitivity', sa.Numeric(), nullable=False),
        sa.Column('debt_to_assets_ratio', sa.Numeric(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table('user_settings')
