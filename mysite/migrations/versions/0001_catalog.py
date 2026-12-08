import json
from pathlib import Path

import sqlalchemy as sa
from alembic import op


revision = "0001_catalog"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    materials = op.create_table(
        "materials",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("subtitle", sa.String(), nullable=False),
        sa.Column("category", sa.String(), nullable=False),
        sa.Column("code", sa.String(), nullable=False),
        sa.Column("color", sa.String(), nullable=False),
        sa.Column("keywords", sa.Text(), nullable=False),
        sa.Column("guide", sa.Text(), nullable=False),
        sa.Column("paid", sa.Boolean(), nullable=False),
    )
    points = op.create_table(
        "collection_points",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("address", sa.String(), nullable=False),
        sa.Column("accepts", sa.JSON(), nullable=False),
        sa.Column("priority", sa.Integer(), nullable=False),
        sa.Column("note", sa.Text(), nullable=False),
        sa.Column("source", sa.String(), nullable=False),
        sa.Column("source_label", sa.String(), nullable=False),
        sa.Column("map", sa.String(), nullable=True),
        sa.Column("archive", sa.Boolean(), nullable=False),
        sa.Column("label", sa.String(), nullable=False),
        sa.Column("payment", sa.String(), nullable=False),
    )

    seed_path = Path(__file__).with_name("initial_catalog.json")
    data = json.loads(seed_path.read_text(encoding="utf-8"))
    op.bulk_insert(materials, [
        dict(material, position=position)
        for position, material in enumerate(data["catalog"])
    ])
    point_rows = []
    for position, item in enumerate(data["points"], start=1):
        point = dict(item, id=position)
        point["source_label"] = point.pop("sourceLabel")
        point.setdefault("map", None)
        point_rows.append(point)
    op.bulk_insert(points, point_rows)


def downgrade():
    op.drop_table("collection_points")
    op.drop_table("materials")
