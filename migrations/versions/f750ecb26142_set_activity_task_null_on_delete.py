
"""set activity task null on delete

Revision ID: f750ecb26142
Revises: d646e13ce3f6
"""

from typing import Sequence, Union

from alembic import op

# revision identifiers
revision: str = 'f750ecb26142'
down_revision: Union[str, Sequence[str], None] = 'd646e13ce3f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_constraint(
        'activity_logs_task_id_fkey',
        'activity_logs',
        type_='foreignkey'
    )

    op.create_foreign_key(
        'activity_logs_task_id_fkey',
        'activity_logs',
        'tasks',
        ['task_id'],
        ['id'],
        ondelete='SET NULL'
    )


def downgrade() -> None:
    op.drop_constraint(
        'activity_logs_task_id_fkey',
        'activity_logs',
        type_='foreignkey'
    )

    op.create_foreign_key(
        'activity_logs_task_id_fkey',
        'activity_logs',
        'tasks',
        ['task_id'],
        ['id']
    )
