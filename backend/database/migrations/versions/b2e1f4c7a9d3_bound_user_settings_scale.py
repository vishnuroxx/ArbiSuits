"""Bound user_settings float columns to numeric(8,4)

Unbounded NUMERIC stored the full binary64 expansion of values like 0.1
(0.100000000000000005551...). Fixing the scale rounds both new writes and the
existing rows to 4 decimal places, which comfortably covers the 0.005 slider step.

Revision ID: b2e1f4c7a9d3
Revises: c4f8d2a91e07
Create Date: 2026-07-18
"""

from alembic import op
import sqlalchemy as sa


revision = 'b2e1f4c7a9d3'
down_revision = 'c4f8d2a91e07'
branch_labels = None
depends_on = None

_COLUMNS = ('tax_rate', 'cost_of_equity', 'current_ratio_sensitivity', 'debt_to_assets_ratio')


def upgrade() -> None:
    for col in _COLUMNS:
        op.alter_column('user_settings', col, type_=sa.Numeric(8, 4))


def downgrade() -> None:
    for col in _COLUMNS:
        op.alter_column('user_settings', col, type_=sa.Numeric())
