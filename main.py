import uvicorn
from alembic import command
from alembic.config import Config

from mysite.config import BASE_DIR
from mysite.main import app


if __name__ == "__main__":
    command.upgrade(Config(str(BASE_DIR / "alembic.ini")), "head")
    uvicorn.run("mysite.main:app", host="127.0.0.1", port=8000)
