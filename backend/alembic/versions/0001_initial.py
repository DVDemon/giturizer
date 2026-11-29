"""initial schema (archdiscovery)

Revision ID: 0001
Revises:
Create Date: 2026-11-29
"""

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

SCHEMA = "archdiscovery"


def upgrade() -> None:
    op.execute(f"CREATE SCHEMA IF NOT EXISTS {SCHEMA}")

    op.create_table(
        "projects",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("repo_url", sa.String(length=1024), nullable=False),
        sa.Column("provider", sa.String(length=16), nullable=False),
        sa.Column("default_branch", sa.String(length=255), nullable=True),
        sa.Column("token_encrypted", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
        schema=SCHEMA,
    )

    op.create_table(
        "analysis_runs",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("project_id", sa.Uuid(), nullable=False),
        sa.Column(
            "status",
            sa.Enum(
                "queued",
                "running",
                "done",
                "failed",
                name="run_status",
                native_enum=False,
                length=16,
            ),
            nullable=False,
        ),
        sa.Column("commit_sha", sa.String(length=64), nullable=True),
        sa.Column("stage", sa.String(length=32), nullable=True),
        sa.Column("progress", sa.Integer(), nullable=False),
        sa.Column("progress_detail", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("technologies_count", sa.Integer(), nullable=False),
        sa.Column("services_count", sa.Integer(), nullable=False),
        sa.Column("api_count", sa.Integer(), nullable=False),
        sa.Column("config", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("error", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("finished_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["project_id"], [f"{SCHEMA}.projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        schema=SCHEMA,
    )
    op.create_index("ix_analysis_runs_project_id", "analysis_runs", ["project_id"], schema=SCHEMA)

    op.create_table(
        "tech_registries",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("project_id", sa.Uuid(), nullable=False),
        sa.Column("run_id", sa.Uuid(), nullable=False),
        sa.Column("technologies", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["project_id"], [f"{SCHEMA}.projects.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["run_id"], [f"{SCHEMA}.analysis_runs.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        schema=SCHEMA,
    )
    op.create_index(
        "ix_tech_registries_project_id", "tech_registries", ["project_id"], schema=SCHEMA
    )
    op.create_index("ix_tech_registries_run_id", "tech_registries", ["run_id"], schema=SCHEMA)

    op.create_table(
        "api_specs",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("project_id", sa.Uuid(), nullable=False),
        sa.Column("run_id", sa.Uuid(), nullable=False),
        sa.Column("kind", sa.String(length=32), nullable=False),
        sa.Column("name", sa.String(length=1024), nullable=False),
        sa.Column("spec", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["project_id"], [f"{SCHEMA}.projects.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["run_id"], [f"{SCHEMA}.analysis_runs.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        schema=SCHEMA,
    )
    op.create_index("ix_api_specs_project_id", "api_specs", ["project_id"], schema=SCHEMA)
    op.create_index("ix_api_specs_run_id", "api_specs", ["run_id"], schema=SCHEMA)

    op.create_table(
        "deployment_models",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("project_id", sa.Uuid(), nullable=False),
        sa.Column("run_id", sa.Uuid(), nullable=False),
        sa.Column("model", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["project_id"], [f"{SCHEMA}.projects.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["run_id"], [f"{SCHEMA}.analysis_runs.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        schema=SCHEMA,
    )
    op.create_index(
        "ix_deployment_models_project_id", "deployment_models", ["project_id"], schema=SCHEMA
    )
    op.create_index("ix_deployment_models_run_id", "deployment_models", ["run_id"], schema=SCHEMA)

    op.create_table(
        "run_artifacts",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("run_id", sa.Uuid(), nullable=False),
        sa.Column("kind", sa.String(length=64), nullable=False),
        sa.Column("path", sa.String(length=1024), nullable=False),
        sa.Column("content", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["run_id"], [f"{SCHEMA}.analysis_runs.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        schema=SCHEMA,
    )
    op.create_index("ix_run_artifacts_run_id", "run_artifacts", ["run_id"], schema=SCHEMA)

    op.create_table(
        "architecture_snapshots",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("project_id", sa.Uuid(), nullable=False),
        sa.Column("run_id", sa.Uuid(), nullable=False),
        sa.Column("dsl", sa.Text(), nullable=False),
        sa.Column("workspace", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("report", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column(
            "generated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["project_id"], [f"{SCHEMA}.projects.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["run_id"], [f"{SCHEMA}.analysis_runs.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        schema=SCHEMA,
    )
    op.create_index(
        "ix_architecture_snapshots_project_id",
        "architecture_snapshots",
        ["project_id"],
        schema=SCHEMA,
    )
    op.create_index(
        "ix_architecture_snapshots_run_id",
        "architecture_snapshots",
        ["run_id"],
        schema=SCHEMA,
    )


def downgrade() -> None:
    op.drop_index(
        "ix_architecture_snapshots_run_id", table_name="architecture_snapshots", schema=SCHEMA
    )
    op.drop_index(
        "ix_architecture_snapshots_project_id", table_name="architecture_snapshots", schema=SCHEMA
    )
    op.drop_table("architecture_snapshots", schema=SCHEMA)
    op.drop_index("ix_run_artifacts_run_id", table_name="run_artifacts", schema=SCHEMA)
    op.drop_table("run_artifacts", schema=SCHEMA)
    op.drop_index("ix_deployment_models_run_id", table_name="deployment_models", schema=SCHEMA)
    op.drop_index("ix_deployment_models_project_id", table_name="deployment_models", schema=SCHEMA)
    op.drop_table("deployment_models", schema=SCHEMA)
    op.drop_index("ix_api_specs_run_id", table_name="api_specs", schema=SCHEMA)
    op.drop_index("ix_api_specs_project_id", table_name="api_specs", schema=SCHEMA)
    op.drop_table("api_specs", schema=SCHEMA)
    op.drop_index("ix_tech_registries_run_id", table_name="tech_registries", schema=SCHEMA)
    op.drop_index("ix_tech_registries_project_id", table_name="tech_registries", schema=SCHEMA)
    op.drop_table("tech_registries", schema=SCHEMA)
    op.drop_index("ix_analysis_runs_project_id", table_name="analysis_runs", schema=SCHEMA)
    op.drop_table("analysis_runs", schema=SCHEMA)
    op.drop_table("projects", schema=SCHEMA)
