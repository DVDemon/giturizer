"""Прямой запуск анализаторов in-process (без Celery/Redis)."""

from pathlib import Path

from archdiscovery.analyzer.archguard import analyze_archguard
from archdiscovery.analyzer.cpp import analyze_cpp
from archdiscovery.analyzer.frontend.analyze import analyze_frontend
from archdiscovery.analyzer.syntax.analyze import analyze_syntax


def dispatch_cpp_analyzer(
    repo_path: Path,
    artifacts_dir: Path,
    timeout: int | None = None,
) -> dict:
    """C++-анализатор: doxygen + include-граф; пишет JSON."""
    del timeout  # doxygen уже имеет собственный timeout
    output = artifacts_dir / "cpp.json"
    result = analyze_cpp(repo_path, output)
    if not output.exists():
        raise RuntimeError("C++ analyzer produced no output")
    return result


def dispatch_archguard_analyzer(
    repo_path: Path,
    artifacts_dir: Path,
    languages: list[str],
    timeout: int | None = None,
) -> dict:
    """ArchGuard scanner по языкам; пишет сводный JSON."""
    output = artifacts_dir / "archguard.json"
    from archdiscovery.config import settings

    result = analyze_archguard(repo_path, output, languages, timeout or settings.analyzer_timeout)
    if not output.exists():
        raise RuntimeError("ArchGuard analyzer produced no output")
    return result


def dispatch_syntax_analyzer(
    repo_path: Path,
    artifacts_dir: Path,
    languages: list[str],
    timeout: int | None = None,
    run_id: str | None = None,
) -> dict:
    """Tree-sitter syntax-index + прогресс по файлам."""
    del timeout
    output = artifacts_dir / "syntax.json"

    def report(current: int, total: int, message: str) -> None:
        if not run_id:
            return
        import uuid as _uuid

        from archdiscovery.db.models import AnalysisRun
        from archdiscovery.db.session import SessionLocal

        try:
            with SessionLocal() as session:
                run = session.get(AnalysisRun, _uuid.UUID(run_id))
                if run is None:
                    return
                percent = 30
                if total > 0:
                    percent = 30 + min(15, int(15 * current / total))
                run.progress = percent
                run.progress_detail = {
                    "message": message,
                    "current": current,
                    "total": total,
                    "unit": "files",
                }
                session.commit()
        except Exception:  # noqa: BLE001 - прогресс не должен валить анализ
            return

    result = analyze_syntax(repo_path, output, languages, progress=report)
    if not output.exists():
        raise RuntimeError("syntax analyzer produced no output")
    return result


def dispatch_frontend_analyzer(
    repo_path: Path,
    artifacts_dir: Path,
    timeout: int | None = None,
    run_id: str | None = None,
) -> dict:
    """React frontend API index."""
    del timeout
    del run_id
    output = artifacts_dir / "frontend.json"
    result = analyze_frontend(repo_path, output)
    if not output.exists():
        raise RuntimeError("frontend analyzer produced no output")
    return result
