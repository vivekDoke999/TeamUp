
"""add project members table"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '81b59dc73edd'
down_revision: Union[str, Sequence[str], None] = '5daa149dddb9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'project_members',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('project_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('role', sa.String(), nullable=False),
        sa.Column('status', sa.String(), nullable=False),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id']),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint(
            'project_id',
            'user_id',
            name='unique_project_member'
        )
    )

    op.create_index(
        op.f('ix_project_members_id'),
        'project_members',
        ['id'],
        unique=False
    )


def downgrade() -> None:
    op.drop_index(
        op.f('ix_project_members_id'),
        table_name='project_members'
    )

    op.drop_table('project_members')
