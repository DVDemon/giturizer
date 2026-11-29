"""In-memory очередь анализа: ThreadPoolExecutor внутри процесса api."""

from __future__ import annotations

import atexit
import threading
from concurrent.futures import ThreadPoolExecutor
from typing import Any

from archdiscovery.config import settings

_executor: ThreadPoolExecutor | None = None
_lock = threading.Lock()


def get_executor() -> ThreadPoolExecutor:
    global _executor
    with _lock:
        if _executor is None:
            _executor = ThreadPoolExecutor(
                max_workers=settings.analyzer_workers,
                thread_name_prefix="analysis",
            )
        return _executor


def enqueue_run(run_id: Any) -> None:
    """Запускает анализ в фоновом потоке in-memory очереди."""
    from archdiscovery.queue.tasks import run_analysis

    get_executor().submit(run_analysis, str(run_id))


def shutdown(wait: bool = False) -> None:
    global _executor
    with _lock:
        if _executor is not None:
            _executor.shutdown(wait=wait, cancel_futures=False)
            _executor = None


atexit.register(shutdown)
