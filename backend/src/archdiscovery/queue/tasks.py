"""Фоновое выполнение пайплайна из in-memory очереди."""

from uuid import UUID

from archdiscovery.db.session import SessionLocal
from archdiscovery.services.pipeline import execute_run


def run_analysis(run_id: str) -> str:
    """Клонирование, анализ и сохранение результата одного запуска."""
    with SessionLocal() as session:
        run = execute_run(session, UUID(run_id))
        return run.status.value if run is not None else "not_found"
