import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useGetTasksQuery } from 'api/queries/runs';
import { Badge } from 'components/ui/Badge';
import { Select } from 'components/ui/Select';
import { Button } from 'components/ui/Button';
import { scanRoute } from 'router/const';
import type { RunStatus } from 'types';
import { formatDate, formatDuration, pageNumbers, stageLabel } from 'utils/formatters';

const PAGE_SIZES = [10, 20, 50, 100];

const STATUS_OPTIONS = [
    { value: '', label: 'Все задачи' },
    { value: 'queued', label: 'В очереди' },
    { value: 'running', label: 'В работе' },
    { value: 'done', label: 'Выполненные' },
    { value: 'failed', label: 'Ошибки' },
];

export const TasksPage = () => {
    const navigate = useNavigate();
    const [status, setStatus] = useState('');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(20);

    const query = useGetTasksQuery({
        status: status || undefined,
        page,
        per_page: perPage,
    });
    const data = query.data;

    const totalPages = data ? Math.max(1, Math.ceil(data.total / data.per_page)) : 1;
    const from = data && data.total > 0 ? (data.page - 1) * data.per_page + 1 : 0;
    const to = data ? Math.min(data.page * data.per_page, data.total) : 0;

    return (
        <div className="page">
            <div className="page-head">
                <div>
                    <h2>Задачи</h2>
                    <p className="muted">{data ? `${data.total} задач` : 'Загрузка…'}</p>
                </div>
            </div>

            <div className="toolbar">
                <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
                    {STATUS_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                </Select>
                <Select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }}>
                    {PAGE_SIZES.map((size) => (
                        <option key={size} value={size}>{size} на странице</option>
                    ))}
                </Select>
            </div>

            <div className={query.isLoading ? 'table-wrap loading' : 'table-wrap'}>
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
                                onClick={() => navigate(scanRoute(task.project_id))}
                            >
                                <td>
                                    <button
                                        className="project-name"
                                        onClick={(e) => { e.stopPropagation(); navigate(scanRoute(task.project_id)); }}
                                    >
                                        {task.project_name}
                                    </button>
                                </td>
                                <td>
                                    <span className="url-cell" title={task.repo_url}>{task.repo_url}</span>
                                </td>
                                <td>
                                    <div className="task-status">
                                        <Badge variant={task.status as RunStatus}>{task.status}</Badge>
                                        {task.progress > 0 && (
                                            <span className="muted">{stageLabel(task.stage)} · {task.progress}%</span>
                                        )}
                                        {task.error && (
                                            <span className="muted error-text" title={task.error}>{task.error}</span>
                                        )}
                                    </div>
                                </td>
                                <td>{formatDuration(task)}</td>
                                <td>{formatDate(task.created_at)}</td>
                            </tr>
                        ))}
                        {data && data.items.length === 0 && (
                            <tr>
                                <td colSpan={5} className="empty-state">Задач пока нет.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="pagination">
                <span className="muted">
                    {data && data.total > 0 ? `Показано ${from}–${to} из ${data.total}` : 'Нет задач'}
                </span>
                <div className="pagination-controls">
                    <Button variant="ghost" size="small" disabled={page <= 1} onClick={() => setPage((v) => Math.max(1, v - 1))}>
                        ←
                    </Button>
                    {pageNumbers(page, totalPages).map((value, index) =>
                        value === '…' ? (
                            <span key={`gap-${index}`} className="muted">…</span>
                        ) : (
                            <Button key={value} variant={value === page ? 'primary' : 'ghost'} size="small" onClick={() => setPage(value)}>
                                {value}
                            </Button>
                        ),
                    )}
                    <Button variant="ghost" size="small" disabled={page >= totalPages} onClick={() => setPage((v) => Math.min(totalPages, v + 1))}>
                        →
                    </Button>
                </div>
            </div>
        </div>
    );
};
