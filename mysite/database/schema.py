from pydantic import BaseModel, ConfigDict, Field


class MaterialOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    subtitle: str
    category: str
    code: str
    color: str
    keywords: str
    guide: str
    paid: bool


class CollectionPointOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    name: str
    address: str
    accepts: list[str]
    priority: int
    note: str
    source: str
    source_label: str = Field(serialization_alias="sourceLabel")
    map: str | None
    archive: bool
    label: str
    payment: str


class CatalogOut(BaseModel):
    catalog: list[MaterialOut]
    points: list[CollectionPointOut]
    filters: dict[str, str]
