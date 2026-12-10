"""add user_id to projects

Revision ID: 6c4554645051
Revises: 15893602bb79
Create Date: 2026-12-09 01:23:39.516891

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '6c4554645051'
down_revision: Union[str, Sequence[str], None] = '15893602bb79'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None



def upgrade() -> None:
    op.add_column(
        'projects',
        sa.Column('user_id', sa.Integer(), nullable=True)
    )

    op.create_foreign_key(
        'fk_projects_user_id_us ers',
        'projects',
        'users',
        ['user_id'],
        ['id']
    )


def downgrade() -> None:
    op.drop_constraint(
        'fk_projects_user_id_users',
        'projects',
        type_='foreignkey'
    )

    op.drop_column('projects', 'user_id')

    # ### end Alembic commands ###
