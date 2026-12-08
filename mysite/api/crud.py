from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from mysite.database.db import get_db
from mysite.database.models import CollectionPoint, Material
from mysite.database.schema import CatalogOut, CollectionPointOut, MaterialOut


catalog_router = APIRouter(prefix="/api", tags=["Каталог"])
FILTERS = {
    "all": "Все предметы",
    "plastic": "Пластик",
    "paper": "Бумага",
    "glass": "Стекло",
    "metal": "Металл",
    "special": "Спецсбор",
}


@catalog_router.get("/catalog", response_model=CatalogOut)
def get_catalog(db: Session = Depends(get_db)):
    materials = db.scalars(select(Material).order_by(Material.position))
    points = db.scalars(select(CollectionPoint).order_by(CollectionPoint.id))
    return CatalogOut(
        catalog=[MaterialOut.model_validate(material) for material in materials],
        points=[CollectionPointOut.model_validate(point) for point in points],
        filters=FILTERS,
    )
