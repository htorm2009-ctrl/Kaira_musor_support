from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from mysite.admin import setup_admin
from mysite.api.crud import catalog_router
from mysite.config import STATIC_DIR


app = FastAPI(title="Кайра 2.0")
app.include_router(catalog_router)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
setup_admin(app)


@app.get("/", include_in_schema=False)
def main_page():
    return FileResponse(STATIC_DIR / "index.html")
