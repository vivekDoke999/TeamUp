"""make project user_id non nullable

Revision ID: 5daa149dddb9
Revises: 6c4554645051
Create Date: 2026-12-09 01:41:28.204244

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '5daa149dddb9'
down_revision: Union[str, Sequence[str], None] = '6c4554645051'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None



def upgrade() -> None:
    op.alter_column(
        'projects',
        'user_id',
        existing_type=sa.INTEGER(),
        nullable=False
    )


def downgrade() -> None:
    op.alter_column(
        'projects',
        'user_id',
        existing_type=sa.INTEGER(),
        nullable=True
    )
