from __future__ import annotations

from typing import Generator

from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings


def normalize_database_url(url: str) -> str:
    """Normalize provider PostgreSQL URLs (Neon / Render) for SQLAlchemy + psycopg3."""
    clean = (url or "").strip()
    if clean.startswith("postgres://"):
        clean = "postgresql+psycopg://" + clean[len("postgres://") :]
    elif clean.startswith("postgresql://") and "+psycopg" not in clean and "+psycopg2" not in clean:
        clean = "postgresql+psycopg://" + clean[len("postgresql://") :]
    return clean


def _build_engine(raw_database_url: str):
    database_url = normalize_database_url(raw_database_url)
    connect_args = {}
    engine_kwargs = {
        "future": True,
        "pool_pre_ping": True,
    }
    if database_url.startswith("sqlite"):
        connect_args = {"check_same_thread": False, "timeout": 15}
    else:
        # Neon Free serverless PostgreSQL scales to zero after 5 min idle;
        # keep pool lean and recycle connections cleanly to prevent SSL EOF errors.
        engine_kwargs.update(
            {
                "pool_size": 5,
                "max_overflow": 5,
                "pool_recycle": 240,
                "pool_timeout": 30,
            }
        )

    eng = create_engine(
        database_url,
        connect_args=connect_args,
        **engine_kwargs,
    )
    if database_url.startswith("sqlite"):
        @event.listens_for(eng, "connect")
        def _set_sqlite_pragma(dbapi_connection, _connection_record):
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.execute("PRAGMA busy_timeout=5000")
            cursor.close()
    return eng


engine = _build_engine(settings.database_url)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    from app.models import entities  # noqa: F401
    Base.metadata.create_all(bind=engine)
    if normalize_database_url(settings.database_url).startswith("sqlite"):
        with engine.begin() as conn:
            conn.execute(text("PRAGMA journal_mode=WAL"))
