import os
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
DATABASE_URL = os.environ.get("SITE_DATABASE_URL", f"sqlite:///{BASE_DIR / 'site.db'}")
