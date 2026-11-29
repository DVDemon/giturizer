import shutil
import uuid
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from archdiscovery.services.pipeline import execute_run


def create_project(client: TestClient) -> str:
    response = client.post(
        "/api/projects",
        json={"name": "demo", "repo_url": "https://gitlab.example.com/group/demo"},
    )
    assert response.status_code == 201
    return response.json()["id"]


def make_repo(path: Path) -> Path:
    repo = path / "repo"
    repo.mkdir()
    (repo / "CMakeLists.txt").write_text("cmake_minimum_required(VERSION 3.12)\n", encoding="utf-8")
    (repo / "main.cpp").write_text("int main() { return 0; }\n", encoding="utf-8")
    return repo


def test_create_run_queued(client: TestClient) -> None:
    project_id = create_project(client)
    response = client.post(
        f"/api/projects/{project_id}/runs",
        json={"config": {"branch": "main"}},
    )
    assert response.status_code == 202
    body = response.json()
    assert body["status"] == "queued"
    assert body["config"] == {"branch": "main"}
    assert body["started_at"] is None
    assert body["finished_at"] is None


def test_run_completed_by_pipeline(client: TestClient, session: Session, tmp_path: Path) -> None:
    project_id = create_project(client)
    run = client.post(f"/api/projects/{project_id}/runs", json={}).json()
    repo = make_repo(tmp_path)

    def fake_clone(url: str, branch: str, token: str | None, dest: Path) -> str:
        shutil.copytree(repo, dest)
        return "deadbeef"

    def fake_dispatch(repo_path: Path, artifacts_dir: Path) -> dict:
        return {"language": "C++", "files": [], "stats": {"files": 1}}

    result = execute_run(
        session,
        uuid.UUID(run["id"]),
        data_dir=tmp_path / "data",
        clone=fake_clone,
        dispatch=fake_dispatch,
    )
    assert result is not None
    assert result.status.value == "done"

    fetched = client.get(f"/api/runs/{run['id']}")
    assert fetched.status_code == 200
    body = fetched.json()
    assert body["status"] == "done"
    assert body["started_at"] is not None
    assert body["finished_at"] is not None


def test_list_runs(client: TestClient) -> None:
    project_id = create_project(client)
    client.post(f"/api/projects/{project_id}/runs", json={})
    client.post(f"/api/projects/{project_id}/runs", json={})

    response = client.get(f"/api/projects/{project_id}/runs")
    assert response.status_code == 200
    assert len(response.json()) == 2


def test_run_for_missing_project_returns_404(client: TestClient) -> None:
    response = client.post(f"/api/projects/{uuid.uuid4()}/runs", json={})
    assert response.status_code == 404


def test_get_missing_run_returns_404(client: TestClient) -> None:
    assert client.get(f"/api/runs/{uuid.uuid4()}").status_code == 404


def test_results_by_url(client: TestClient, session: Session) -> None:
    from archdiscovery.db.models import AnalysisRun, Project

    project = Project(
        name="demo",
        repo_url="https://github.com/acme/demo.git",
        provider="github",
    )
    session.add(project)
    session.commit()
    session.refresh(project)
    run = AnalysisRun(project_id=project.id)
    session.add(run)
    session.commit()
    session.refresh(run)

    response = client.post(
        "/api/runs/by-url",
        json={"url": "https://github.com/acme/demo/"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["project"]["repo_url"] == "https://github.com/acme/demo.git"
    assert body["run"]["id"] == str(run.id)
    assert set(body["report"]) == {"technologies", "api", "deployment", "api_flows"}


def test_results_by_url_not_found(client: TestClient) -> None:
    response = client.post(
        "/api/runs/by-url",
        json={"url": "https://github.com/acme/missing"},
    )
    assert response.status_code == 404


def test_tasks_list_endpoint(client: TestClient, session: Session) -> None:
    from archdiscovery.db.models import AnalysisRun, Project, RunStatus

    project = Project(
        name="demo",
        repo_url="https://github.com/acme/demo",
        provider="github",
    )
    session.add(project)
    session.commit()
    session.refresh(project)

    done = AnalysisRun(project_id=project.id, status=RunStatus.done)
    queued = AnalysisRun(project_id=project.id, status=RunStatus.queued)
    session.add_all([done, queued])
    session.commit()

    response = client.get("/api/tasks")
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 2
    assert {item["project_name"] for item in body["items"]} == {"demo"}
    assert {item["repo_url"] for item in body["items"]} == {"https://github.com/acme/demo"}

    filtered = client.get("/api/tasks?status=queued")
    assert filtered.status_code == 200
    assert filtered.json()["total"] == 1
    assert filtered.json()["items"][0]["status"] == "queued"
