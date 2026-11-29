from concurrent.futures import ThreadPoolExecutor

from archdiscovery.queue.memory import enqueue_run, get_executor, shutdown
from archdiscovery.queue.tasks import run_analysis


def test_memory_queue_uses_thread_pool() -> None:
    executor = get_executor()
    assert isinstance(executor, ThreadPoolExecutor)
    assert callable(run_analysis)
    assert callable(enqueue_run)
    shutdown(wait=True)
