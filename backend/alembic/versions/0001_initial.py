"""Начальная миграция — создание 7 таблиц БД

Revision ID: 0001_initial
Revises:
Create Date: 2024-01-01 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ─── 1. users ───
    op.create_table(
        "users",
        sa.Column("id", sa.String(36), nullable=False),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("hashed_password", sa.String(255), nullable=False),
        sa.Column("full_name", sa.String(120), nullable=False),
        sa.Column("role", sa.String(20), nullable=False, server_default="athlete"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("sensitivity_k", sa.Numeric(4, 3), nullable=False, server_default="0.030"),
        sa.Column("weight_step", sa.Numeric(4, 2), nullable=False, server_default="2.50"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email"),
    )
    op.create_index("ix_users_email", "users", ["email"])

    # ─── 2. exercises ───
    op.create_table(
        "exercises",
        sa.Column("id", sa.String(36), nullable=False),
        sa.Column("name", sa.String(150), nullable=False),
        sa.Column("category", sa.String(30), nullable=False),
        sa.Column("primary_muscle", sa.String(30), nullable=False),
        sa.Column("is_compound", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("created_by_user_id", sa.String(36), nullable=True),
        sa.Column("is_custom", sa.Boolean(), nullable=False, server_default="false"),
        sa.ForeignKeyConstraint(["created_by_user_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("idx_exercises_muscle", "exercises", ["primary_muscle"])
    op.create_index("ix_exercises_name", "exercises", ["name"])

    # ─── 3. programs ───
    op.create_table(
        "programs",
        sa.Column("id", sa.String(36), nullable=False),
        sa.Column("user_id", sa.String(36), nullable=False),
        sa.Column("title", sa.String(150), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("periodization", sa.String(20), nullable=False, server_default="dup"),
        sa.Column("microcycles_count", sa.Integer(), nullable=False, server_default="4"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("meta_params", sa.JSON(), nullable=False, server_default="{}"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_programs_user_id", "programs", ["user_id"])

    # ─── 4. workouts ───
    op.create_table(
        "workouts",
        sa.Column("id", sa.String(36), nullable=False),
        sa.Column("program_id", sa.String(36), nullable=False),
        sa.Column("day_number", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(100), nullable=False),
        sa.Column("order_index", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["program_id"], ["programs.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_workouts_program_id", "workouts", ["program_id"])

    # ─── 5. workout_exercises ───
    op.create_table(
        "workout_exercises",
        sa.Column("id", sa.String(36), nullable=False),
        sa.Column("workout_id", sa.String(36), nullable=False),
        sa.Column("exercise_id", sa.String(36), nullable=False),
        sa.Column("order_index", sa.Integer(), nullable=False),
        sa.Column("target_sets_count", sa.Integer(), nullable=False),
        sa.Column("target_reps", sa.Integer(), nullable=False),
        sa.Column("target_intensity_pct", sa.Numeric(5, 2), nullable=True),
        sa.Column("target_rpe", sa.Numeric(3, 1), nullable=False, server_default="8.0"),
        sa.Column("rest_seconds", sa.Integer(), nullable=False, server_default="180"),
        sa.ForeignKeyConstraint(["workout_id"], ["workouts.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["exercise_id"], ["exercises.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_workout_exercises_workout_id", "workout_exercises", ["workout_id"])
    op.create_index("ix_workout_exercises_exercise_id", "workout_exercises", ["exercise_id"])

    # ─── 6. workout_sessions ───
    op.create_table(
        "workout_sessions",
        sa.Column("id", sa.String(36), nullable=False),
        sa.Column("user_id", sa.String(36), nullable=False),
        sa.Column("workout_id", sa.String(36), nullable=True),
        sa.Column("start_time", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("end_time", sa.DateTime(timezone=True), nullable=True),
        sa.Column("is_completed", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("readiness_score", sa.Integer(), nullable=True),
        sa.Column("total_tonnage", sa.Numeric(10, 2), nullable=False, server_default="0"),
        sa.Column("hard_sets_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint("readiness_score IS NULL OR (readiness_score >= 1 AND readiness_score <= 10)", name="check_readiness_score_range"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["workout_id"], ["workouts.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("idx_sessions_user_date", "workout_sessions", ["user_id", sa.text("start_time DESC")])

    # ─── 7. session_sets ───
    op.create_table(
        "session_sets",
        sa.Column("id", sa.String(36), nullable=False),
        sa.Column("session_id", sa.String(36), nullable=False),
        sa.Column("exercise_id", sa.String(36), nullable=False),
        sa.Column("set_order", sa.Integer(), nullable=False),
        sa.Column("set_type", sa.String(20), nullable=False, server_default="work"),
        sa.Column("plan_weight", sa.Numeric(6, 2), nullable=False),
        sa.Column("plan_reps", sa.Integer(), nullable=False),
        sa.Column("plan_rpe", sa.Numeric(3, 1), nullable=False),
        sa.Column("fact_weight", sa.Numeric(6, 2), nullable=True),
        sa.Column("fact_reps", sa.Integer(), nullable=True),
        sa.Column("fact_rpe", sa.Numeric(3, 1), nullable=True),
        sa.Column("fact_rir", sa.Numeric(3, 1), nullable=True),
        sa.Column("delta_rpe", sa.Numeric(3, 1), nullable=True),
        sa.Column("computed_e1rm", sa.Numeric(6, 2), nullable=True),
        sa.Column("recommended_next_weight", sa.Numeric(6, 2), nullable=True),
        sa.Column("is_completed", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["session_id"], ["workout_sessions.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["exercise_id"], ["exercises.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("idx_sets_exercise_completed", "session_sets", ["exercise_id", sa.text("completed_at DESC")])


def downgrade() -> None:
    op.drop_table("session_sets")
    op.drop_table("workout_sessions")
    op.drop_table("workout_exercises")
    op.drop_table("workouts")
    op.drop_table("programs")
    op.drop_table("exercises")
    op.drop_table("users")
