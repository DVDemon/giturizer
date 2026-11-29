import { useCallback, useEffect, useState } from "react";

import { api } from "../api";
import { formatDate, formatDuration, pageNumbers, stageLabel } from "../format";
import type { PagedTasks, RunStatus } from "../types";
import { StatusBadge } from "./StatusBadge";

const PAGE_SIZES = [10, 20, 50, 100];

const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "", label: "Все задачи" },
  { value: "queued", label: "В очереди" },
  { value: "running", label: "В работе" },
  { value: "done", label: "Выполненные" },
  { value: "failed", label: "Ошибки" },
];

interface Props {
  onOpenProject: (projectId: string) => void;
}

function message(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

export function TasksPage({ onOpenProject }: Props) {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [data, setData] = useState<PagedTasks | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.tasks({
        status: status || undefined,
        page,
        per_page: perPage,
      });
      setData(result);
      if (result.items.length === 0 && page > 1) {
        setPage((value) => Math.max(1, value - 1));
      }
    } catch (cause) {
      setError(message(cause));
    } finally {
      setLoading(false);
    }
  }, [status, page, perPage]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 2500);
    return () => window.clearInterval(timer);
  }, [load]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.per_page)) : 1;
  const from = data && data.total > 0 ? (data.page - 1) * data.per_page + 1 : 0;
  const to = data ? Math.min(data.page * data.per_page, data.total) : 0;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>Задачи</h2>
          <p className="muted">
            {data ? `${data.total} задач` : "Загрузка…"}
          </p>
        </div>
      </div>

      {error && (
        <div className="alert error">
          {error}
          <button className="icon-button" onClick={() => setError(null)}>
            ×
          </button>
        </div>
      )}

      <div className="toolbar">
        <select
          className="input select"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          className="input select"
          value={perPage}
          onChange={(event) => {
            setPerPage(Number(event.target.value));
            setPage(1);
          }}
        >
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size} на странице
            </option>
          ))}
        </select>
      </div>

      <div className={loading ? "table-wrap loading" : "table-wrap"}>
        <table className="projects-table">
          <colgroup>
            <col className="col-project" />
            <col className="col-url" />
            <col className="col-status" />
            <col className="col-date" />
            <col className="col-date" />
          </colgroup>
          <thead>
            <tr>
              <th>Проект</th>
              <th>URL</th>
              <th>Статус / этап</th>
              <th>Длительность</th>
              <th>Создано</th>
            </tr>
          </thead>
          <tbody>
            {(data?.items ?? []).map((task) => (
              <tr
                key={task.id}
                className="project-row"
                onClick={() => onOpenProject(task.project_id)}
              >
                <td>
                  <button
                    className="project-name"
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpenProject(task.project_id);
                    }}
                  >
                    {task.project_name}
                  </button>
                </td>
                <td>
                  <span className="url-cell" title={task.repo_url}>
                    {task.repo_url}
                  </span>
                </td>
                <td>
                  <div className="task-status">
                    <StatusBadge status={task.status as RunStatus} />
                    {task.progress > 0 && (
                      <span className="muted">
                        {stageLabel(task.stage)} · {task.progress}%
                      </span>
                    )}
                    {task.error && (
                      <span className="muted error-text" title={task.error}>
                        {task.error}
                      </span>
                    )}
                  </div>
                </td>
                <td>{formatDuration(task)}</td>
                <td>{formatDate(task.created_at)}</td>
              </tr>
            ))}
            {data && data.items.length === 0 && (
              <tr>
                <td colSpan={5} className="empty-state">
                  Задач пока нет. Создайте проект и запустите анализ.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <span className="muted">
          {data && data.total > 0
            ? `Показано ${from}–${to} из ${data.total}`
            : "Нет задач"}
        </span>
        <div className="pagination-controls">
          <button
            className="button ghost small"
            disabled={page <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            ←
          </button>
          {pageNumbers(page, totalPages).map((value, index) =>
            value === "…" ? (
              <span key={`gap-${index}`} className="muted">
                …
              </span>
            ) : (
              <button
                key={value}
                className={value === page ? "button small" : "button ghost small"}
                onClick={() => setPage(value)}
              >
                {value}
              </button>
            ),
          )}
          <button
            className="button ghost small"
            disabled={page >= totalPages}
            onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}
