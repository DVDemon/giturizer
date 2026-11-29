import uuid
from collections.abc import Callable

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from archdiscovery.db.models import AnalysisRun, Project, RunStatus
from archdiscovery.schemas.run import RunCreate
from archdiscovery.services.errors import DispatchError, NotFoundError

Publisher = Callable[[uuid.UUID], None]


class RunService:
    def __init__(self, session: Session, publisher: Publisher) -> None:
        self._session = session
        self._publisher = publisher

    def create(self, project_id: uuid.UUID, payload: RunCreate) -> AnalysisRun:
        project = self._session.get(Project, project_id)
        if project is None:
            raise NotFoundError(f"project {project_id} not found")

        run = AnalysisRun(
            project_id=project.id,
            commit_sha=payload.commit_sha,
            config=payload.config,
        )
        self._session.add(run)
        self._session.commit()
        self._session.refresh(run)

        try:
            self._publisher(run.id)
        except Exception as exc:  # noqa: BLE001 - любая ошибка брокера
            run.status = RunStatus.failed
            run.error = f"failed to enqueue: {exc}"
            self._session.commit()
            raise DispatchError(str(exc)) from exc

        return run

    def get(self, run_id: uuid.UUID) -> AnalysisRun:
        run = self._session.get(AnalysisRun, run_id)
        if run is None:
            raise NotFoundError(f"run {run_id} not found")
        return run

    def list_for_project(
        self, project_id: uuid.UUID, skip: int = 0, limit: int = 100
    ) -> list[AnalysisRun]:
        project = self._session.get(Project, project_id)
        if project is None:
            raise NotFoundError(f"project {project_id} not found")
        stmt = (
            select(AnalysisRun)
            .where(AnalysisRun.project_id == project_id)
            .order_by(AnalysisRun.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        return list(self._session.scalars(stmt))

    def list_tasks(
        self,
        *,
        status: RunStatus | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> tuple[int, list[tuple[AnalysisRun, Project]]]:
        filters = []
        if status is not None:
            filters.append(AnalysisRun.status == status)

        count_subq = select(AnalysisRun.id).where(*filters).subquery()
        total = self._session.scalar(select(func.count()).select_from(count_subq)) or 0
        stmt = (
            select(AnalysisRun, Project)
            .join(Project, Project.id == AnalysisRun.project_id)
            .where(*filters)
            .order_by(AnalysisRun.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        rows = self._session.execute(stmt).all()
        return total, [(run, project) for run, project in rows]
