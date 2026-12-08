from sqlalchemy import JSON, Text
from sqlalchemy.orm import Mapped, mapped_column

from mysite.database.db import Base


class Material(Base):
    __tablename__ = "materials"

    id: Mapped[str] = mapped_column(primary_key=True)
    position: Mapped[int]
    name: Mapped[str]
    subtitle: Mapped[str]
    category: Mapped[str]
    code: Mapped[str]
    color: Mapped[str]
    keywords: Mapped[str] = mapped_column(Text)
    guide: Mapped[str] = mapped_column(Text)
    paid: Mapped[bool]


class CollectionPoint(Base):
    __tablename__ = "collection_points"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    address: Mapped[str]
    accepts: Mapped[list[str]] = mapped_column(JSON)
    priority: Mapped[int]
    note: Mapped[str] = mapped_column(Text)
    source: Mapped[str]
    source_label: Mapped[str]
    map: Mapped[str | None]
    archive: Mapped[bool]
    label: Mapped[str]
    payment: Mapped[str]
