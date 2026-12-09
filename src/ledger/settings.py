"""Application settings read from environment variables."""

import os

# SQLite locally; PostgreSQL when configured by Docker Compose.
DATABASE_URL = os.environ.get(
    "DATABASE_URL",
    "sqlite:///ledger.db",
)

# Browser origins allowed to access the API.
CORS_ORIGINS = [
    origin.strip()
    for origin in os.environ.get(
        "CORS_ORIGINS",
        "http://localhost:5500,http://127.0.0.1:5500",
    ).split(",")
    if origin.strip()
]
