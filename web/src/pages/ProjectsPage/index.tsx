import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
    useCreateProjectMutation,
    useDeleteProjectMutation,
    useGetProjectsQuery,
} from 'api/queries/projects';
import { useStartRunMutation } from 'api/queries/runs';
import { Button } from 'components/ui/Button';
import { Select } from 'components/ui/Select';
import { TextField } from 'components/ui/TextField';
import { scanRoute } from 'router/const';
import type { CreateProjectPayload } from 'api/projects/types';
import { formatDate, message, pageNumbers } from 'utils/formatters';

const PAGE_SIZES = [10, 20, 50, 100];
const SORT_OPTIONS = [
    { value: 'name:asc', label: 'Имя А→Я' },
    { value: 'name:desc', label: 'Имя Я→А' },
    { value: 'repo_url:asc', label: 'URL А→Я' },
    { value: 'repo_url:desc', label: 'URL Я→А' },
    { value: 'created_at:desc', label: 'Дата создания ↓' },
    { value: 'created_at:asc', label: 'Дата создания ↑' },
    { value: 'last_scan_at:desc', label: 'Последнее сканирование ↓' },
    { value: 'last_scan_at:asc', label: 'Последнее сканирование ↑' },
];

const EMPTY_FORM = { name: '', repo_url: '', branch: '', token: '' };

export const ProjectsPage = () => {
    const navigate = useNavigate();
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [provider, setProvider] = useState('');
    const [sortValue, setSortValue] = useState('name:asc');
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(20);
    const [showCreate, setShowCreate] = useState(false);
    const [form, setForm] = useState(EMPTY_FORM);
    const [busyId, setBusyId] = useState<string | null>(null);

    const [sort, order] = sortValue.split(':');
    const projectsQuery = useGetProjectsQuery({
        search: search || undefined,
        provider: provider || undefined,
        sort,
        order,
        page,
        per_page: perPage,
    });
    const createMutation = useCreateProjectMutation();
    const deleteMutation = useDeleteProjectMutation();
    const startMutation = useStartRunMutation();

    const data = projectsQuery.data;
    const error = projectsQuery.error ? message(projectsQuery.error) : null;

    useEffect(() => {
        const timer = setTimeout(() => {
            setSearch(searchInput.trim());
            setPage(1);
        }, 350);
        return () => clearTimeout(timer);
    }, [searchInput]);

    async function handleCreate(event: React.FormEvent) {
        event.preventDefault();
        const payload: CreateProjectPayload = {
            name: form.name.trim(),
            repo_url: form.repo_url.trim(),
            default_branch: form.branch.trim() || undefined,
            token: form.token.trim() || undefined,
        };
        try {
            const project = await createMutation.mutateAsync(payload);
            setForm(EMPTY_FORM);
            setShowCreate(false);
            navigate(scanRoute(project.id));
        } catch {
            // ошибка выводится из состояния mutation
        }
    }

    async function handleDelete(projectId: string, name: string) {
        if (!window.confirm(`Удалить проект «${name}» и все его запуски?`)) {
            return;
        }
        setBusyId(projectId);
        try {
            await deleteMutation.mutateAsync(projectId);
        } finally {
            setBusyId(null);
        }
    }

    async function handleStart(projectId: string) {
        setBusyId(projectId);
        try {
            await startMutation.mutateAsync(projectId);
            navigate(scanRoute(projectId));
        } finally {
            setBusyId(null);
        }
    }

    const totalPages = data ? Math.max(1, Math.ceil(data.total / data.per_page)) : 1;
    const from = data && data.total > 0 ? (data.page - 1) * data.per_page + 1 : 0;
    const to = data ? Math.min(data.page * data.per_page, data.total) : 0;

    return (
        <div className="page">
            <div className="page-head">
                <div>
                    <h2>Проекты</h2>
                    <p className="muted">{data ? `${data.total} проектов` : 'Загрузка…'}</p>
                </div>
                <Button variant="primary" onClick={() => setShowCreate((v) => !v)}>
                    {showCreate ? 'Скрыть форму' : '+ Новый проект'}
                </Button>
            </div>

            {(error || createMutation.error || deleteMutation.error || startMutation.error) && (
                <div className="alert error">
                    {error ??
                        message(createMutation.error) ??
                        message(deleteMutation.error) ??
                        message(startMutation.error)}
                </div>
            )}

            {showCreate && (
                <form className="panel create-panel" onSubmit={handleCreate}>
                    <h3>Новый проект</h3>
                    <div className="create-grid">
                        <TextField
                            placeholder="Имя проекта"
                            required
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                        />
                        <TextField
                            placeholder="https://github.com/owner/repo или GitLab"
                            required
                            value={form.repo_url}
                            onChange={(e) => setForm({ ...form, repo_url: e.target.value })}
                        />
                        <TextField
                            placeholder="Ветка (авто, если пусто)"
                            value={form.branch}
                            onChange={(e) => setForm({ ...form, branch: e.target.value })}
                        />
                        <TextField
                            type="password"
                            placeholder="Токен (только для приватных)"
                            value={form.token}
                            onChange={(e) => setForm({ ...form, token: e.target.value })}
                        />
                    </div>
                    <p className="muted">Публичные репозитории GitHub и GitLab клонируются без токена.</p>
                    <Button variant="primary" type="submit" disabled={createMutation.isPending}>
                        {createMutation.isPending ? 'Создание…' : 'Создать проект'}
                    </Button>
                </form>
            )}

            <div className="toolbar">
                <input
                    className="input search"
                    placeholder="Поиск по имени или URL"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                />
                <Select value={provider} onChange={(e) => { setProvider(e.target.value); setPage(1); }}>
                    <option value="">Все провайдеры</option>
                    <option value="github">GitHub</option>
                    <option value="gitlab">GitLab</option>
                    <option value="other">Другие</option>
                </Select>
                <Select value={sortValue} onChange={(e) => { setSortValue(e.target.value); setPage(1); }}>
                    {SORT_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                </Select>
                <Select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }}>
                    {PAGE_SIZES.map((size) => (
                        <option key={size} value={size}>{size} на странице</option>
                    ))}
                </Select>
            </div>

            <div className={projectsQuery.isLoading ? 'table-wrap loading' : 'table-wrap'}>
                <table className="projects-table">
                    <colgroup>
                        <col className="col-project" />
                        <col className="col-url" />
                        <col className="col-date" />
                        <col className="col-actions" />
                    </colgroup>
                    <thead>
                        <tr>
                            <th>Проект</th>
                            <th>URL</th>
                            <th>Последнее сканирование</th>
                            <th className="actions-head">Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        {(data?.items ?? []).map((project) => (
                            <tr
                                key={project.id}
                                className="project-row"
                                onClick={() => navigate(scanRoute(project.id))}
                            >
                                <td>
                                    <button
                                        className="project-name"
                                        onClick={(e) => { e.stopPropagation(); navigate(scanRoute(project.id)); }}
                                    >
                                        {project.name}
                                    </button>
                                    <div className="project-sub">
                                        <span className={`provider-pill provider-${project.provider}`}>
                                            {project.provider}
                                        </span>
                                        <span className="muted">{project.default_branch ?? 'ветка авто'}</span>
                                    </div>
                                </td>
                                <td>
                                    <span className="url-cell" title={project.repo_url}>{project.repo_url}</span>
                                </td>
                                <td>{formatDate(project.last_scan_at)}</td>
                                <td className="actions-cell">
                                    <div className="row-actions">
                                        <Button
                                            size="small"
                                            disabled={busyId === project.id}
                                            onClick={(e) => { e.stopPropagation(); void handleStart(project.id); }}
                                        >
                                            Анализ
                                        </Button>
                                        <button
                                            className="icon-button"
                                            title="Удалить проект"
                                            disabled={busyId === project.id}
                                            onClick={(e) => { e.stopPropagation(); void handleDelete(project.id, project.name); }}
                                        >
                                            ×
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {data && data.items.length === 0 && (
                            <tr>
                                <td colSpan={4} className="empty-state">
                                    Ничего не найдено. Измените фильтры или создайте проект.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="pagination">
                <span className="muted">
                    {data && data.total > 0 ? `Показано ${from}–${to} из ${data.total}` : 'Нет проектов'}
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
