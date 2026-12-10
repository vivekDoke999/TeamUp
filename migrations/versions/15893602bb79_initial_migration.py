
"""initial migration"""

from alembic import op
import sqlalchemy as sa

# Revision identifiers
revision = '15893602bb79'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Upgrade schema."""

    op.alter_column(
        'projects',
        'project_description',
        existing_type=sa.TEXT(),
        nullable=False
    )

    op.alter_column(
        'projects',
        'project_status',
        existing_type=sa.VARCHAR(length=30),
        nullable=False
    )

    op.create_index(
        op.f('ix_projects_id'),
        'projects',
        ['id'],
        unique=False
    )


def downgrade() -> None:
    """Downgrade schema."""

    op.drop_index(
        op.f('ix_projects_id'),
        table_name='projects'
    )

    op.alter_column(
        'projects',
        'project_status',
        existing_type=sa.VARCHAR(length=30),
        nullable=True
    )

    op.alter_column(
        'projects',
        'project_description',
        existing_type=sa.TEXT(),
        nullable=True
    )
