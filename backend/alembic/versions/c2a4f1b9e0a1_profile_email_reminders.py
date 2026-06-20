"""Add email_reminders_enabled to profiles.

Revision ID: c2a4f1b9e0a1
Revises: b31e9158ad3c
Create Date: 2026-05-24

"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "c2a4f1b9e0a1"
down_revision: Union[str, Sequence[str], None] = "b31e9158ad3c"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "profiles",
        sa.Column(
            "email_reminders_enabled",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )


def downgrade() -> None:
    op.drop_column("profiles", "email_reminders_enabled")
