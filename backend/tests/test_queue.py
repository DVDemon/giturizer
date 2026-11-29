from archdiscovery.queue.tasks import run_analysis
from archdiscovery.queue.worker import (
    QueueWorker,
    get_worker,
    notify_queue,
    start_worker,
    stop_worker,
)


def test_queue_worker_api_surface() -> None:
    worker = get_worker()
    assert isinstance(worker, QueueWorker)
    for fn in (run_analysis, notify_queue, start_worker, stop_worker):
        assert callable(fn)
