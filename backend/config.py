import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")

DATABASE_URL = os.getenv("DATABASE_URL")

APP_BASE_URL = os.getenv(
    "APP_BASE_URL",
    "http://localhost:8000"
).rstrip("/")

ADMIN_TOKEN = os.getenv("ADMIN_TOKEN")

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is missing")

if not ADMIN_TOKEN:
    raise RuntimeError("ADMIN_TOKEN is missing")

MCP_TOKEN = os.getenv("MCP_TOKEN")

if not MCP_TOKEN:
    raise RuntimeError("MCP_TOKEN is missing")