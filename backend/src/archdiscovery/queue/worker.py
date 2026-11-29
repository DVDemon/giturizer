"""Очередь задач анализа в PostgreSQL с одиночным воркером.

Один фоновый поток в процессе `api` последовательно берёт самую старую
`queued`-задачу и выполняет её. После рестарта незавершённые `running`
возвращаются в `queued`.
"""

from __future__ import annotations

import logging
import threading
from uuid import UUID

from sqlalchemy import select

from archdiscovery.db.models import AnalysisRun, RunStatus
from archdiscovery.db.session import SessionLocal
from archdiscovery.services.pipeline import execute_run

logger = logging.getLogger(__name__)


class QueueWorker:
    def __init__(self) -> None:
        self._stop = threading.Event()
        self._wake = threading.Event()
        self._thread: threading.Thread | None = None

    def start(self) -> None:
        if self._thread is not None and self._thread.is_alive():
            return
        self._stop.clear()
        self._thread = threading.Thread(
            target=self._loop, name="analysis-queue-worker", daemon=True
        )
        self._thread.start()

    def notify(self) -> None:
        self._wake.set()

    def stop(self) -> None:
        self._stop.set()
        self._wake.set()
        if self._thread is not None:
            self._thread.join(timeout=10)

    def _recover_interrupted(self) -> None:
        """Возврат незавершённых `running` задач в `queued` после рестарта."""
        try:
            with SessionLocal() as session:
                runs = session.scalars(
                    select(AnalysisRun).where(AnalysisRun.status == RunStatus.running)
                ).all()
                for run in runs:
                    run.status = RunStatus.queued
                    run.started_at = None
                    run.error = "re-queued after restart"
                session.commit()
        except Exception:  # noqa: BLE001 - старт не должен падать из-за БД
            logger.exception("queue: recover interrupted runs failed")

    def _claim_next(self) -> UUID | None:
        with SessionLocal() as session:
            run_id = session.scalars(
                select(AnalysisRun.id)
                .where(AnalysisRun.status == RunStatus.queued)
                .order_by(AnalysisRun.created_at.asc(), AnalysisRun.id.asc())
                .limit(1)
            ).first()
            return run_id

    def _loop(self) -> None:
        self._recover_interrupted()
        while not self._stop.is_set():
            run_id = self._claim_next()
            if run_id is None:
                self._wake.wait(timeout=5)
                self._wake.clear()
                continue
            try:
                self._execute(str(run_id))
            except Exception:  # noqa: BLE001 - execute_run сам помечает failed
                logger.exception("queue: run %s failed", run_id)

    def _execute(self, run_id: str) -> None:
        with SessionLocal() as session:
            execute_run(session, UUID(run_id))


_worker = QueueWorker()


def get_worker() -> QueueWorker:
    return _worker


def notify_queue() -> None:
    _worker.notify()


def start_worker() -> None:
    _worker.start()


def stop_worker() -> None:
    _worker.stop()
