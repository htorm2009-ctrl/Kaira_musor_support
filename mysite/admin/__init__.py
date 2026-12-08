from sqladmin import Admin, ModelView

from mysite.database.db import engine
from mysite.database.models import CollectionPoint, Material


class MaterialAdmin(ModelView, model=Material):
    name = "Материал"
    name_plural = "Материалы"
    column_list = [Material.name, Material.category, Material.paid]
    column_sortable_list = [Material.position, Material.name]
    can_create = can_edit = can_delete = can_export = False


class CollectionPointAdmin(ModelView, model=CollectionPoint):
    name = "Пункт приёма"
    name_plural = "Пункты приёма"
    column_list = [CollectionPoint.name, CollectionPoint.address, CollectionPoint.archive]
    column_sortable_list = [CollectionPoint.name]
    can_create = can_edit = can_delete = can_export = False


def setup_admin(app):
    admin = Admin(app, engine, title="Кайра · каталог")
    admin.add_view(MaterialAdmin)
    admin.add_view(CollectionPointAdmin)
