"""Добавление полей OAuth (oauth_provider, oauth_id, avatar_url)

Revision ID: 0002_add_oauth_fields
Revises: 0001_initial
Create Date: 2026-11-11 16:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0002_add_oauth_fields"
down_revision: Union[str, None] = "0001_initial"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("oauth_provider", sa.String(50), nullable=True))
    op.add_column("users", sa.Column("oauth_id", sa.String(255), nullable=True))
    op.add_column("users", sa.Column("avatar_url", sa.String(500), nullable=True))
    op.create_index(
        "ix_users_oauth",
        "users",
        ["oauth_provider", "oauth_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_users_oauth", table_name="users")
    op.drop_column("users", "avatar_url")
    op.drop_column("users", "oauth_id")
    op.drop_column("users", "oauth_provider")

