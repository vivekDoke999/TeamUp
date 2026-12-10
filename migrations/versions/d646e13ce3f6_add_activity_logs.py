
"""add activity logs

Revision ID: d646e13ce3f6
Revises: b50f79c6a189
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'd646e13ce3f6'
down_revision: Union[str, Sequence[str], None] = 'b50f79c6a189'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'activity_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('action', sa.String(), nullable=False),
        sa.Column('description', sa.String(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('project_id', sa.Integer(), nullable=False),
        sa.Column('task_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id']),
        sa.ForeignKeyConstraint(['task_id'], ['tasks.id']),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_index(
        op.f('ix_activity_logs_id'),
        'activity_logs',
        ['id'],
        unique=False
    )


def downgrade() -> None:
    op.drop_index(
        op.f('ix_activity_logs_id'),
        table_name='activity_logs'
    )
    op.drop_table('activity_logs')
