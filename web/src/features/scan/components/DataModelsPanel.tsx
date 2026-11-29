import { useMemo, useState } from 'react';

import { Badge } from 'components/ui/Badge';
import { Breadcrumbs } from 'components/ui/Breadcrumbs';
import { Select } from 'components/ui/Select';
import { Toolbar } from 'components/ui/Toolbar';
import type { DataModel, DataModelLink } from 'types';
import { basename } from 'utils/formatters';

export const entityKey = (model: { source?: string; name: string }): string =>
    `${model.source ?? 'ast'}:${model.name}`;

export const refToName = (ref: string | null | undefined): string | null => {
    if (!ref) return null;
    return ref.replace(/^\[/, '').replace(/\]$/, '');
};

interface Props {
    models: DataModel[];
    links: DataModelLink[];
    selectedEntity: string | null;
    onSelectEntity: (key: string | null) => void;
}

export function DataModelsPanel({ models, links, selectedEntity, onSelectEntity }: Props) {
    const [language, setLanguage] = useState('');

    const languages = useMemo(
        () => [...new Set(models.map((m) => m.language).filter(Boolean))].sort() as string[],
        [models],
    );
    const filtered = useMemo(
        () => (language ? models.filter((m) => m.language === language) : models),
        [models, language],
    );

    const selected = useMemo(
        () => models.find((m) => entityKey(m) === selectedEntity) ?? null,
        [models, selectedEntity],
    );

    if (selected) {
        return (
            <div className="stack">
                <Breadcrumbs
                    items={[
                        { label: 'Модель данных', onClick: () => onSelectEntity(null) },
                        { label: selected.name },
                    ]}
                />
                <section className="panel">
                    <div className="panel-head">
                        <div>
                            <h2>{selected.name}</h2>
                            <p className="muted" title={selected.file}>
                                {basename(selected.file)}:{selected.line}
                            </p>
                        </div>
                        <div className="flow-detail-stats">
                            <Badge variant="neutral">{selected.kind}</Badge>
                            <Badge variant="neutral">{selected.source ?? 'ast'}</Badge>
                            {selected.confidence && (
                                <Badge variant="info">{selected.confidence}</Badge>
                            )}
                        </div>
                    </div>
                    <div className="table-wrap">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Поле</th>
                                    <th>Тип</th>
                                    <th>JSON</th>
                                    <th>Строка</th>
                                </tr>
                            </thead>
                            <tbody>
                                {selected.fields.map((field) => (
                                    <tr key={field.name}>
                                        <td>
                                            <strong>{field.name}</strong>
                                        </td>
                                        <td>
                                            <code>{field.type}</code>
                                        </td>
                                        <td>{field.json_name ?? '—'}</td>
                                        <td>{field.line || '—'}</td>
                                    </tr>
                                ))}
                                {selected.fields.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="empty-state">
                                            Поля не найдены.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        );
    }

    return (
        <div className="stack">
            <Toolbar>
                <Select value={language} onChange={(e) => setLanguage(e.target.value)}>
                    <option value="">Все языки</option>
                    {languages.map((lang) => (
                        <option key={lang} value={lang}>
                            {lang}
                        </option>
                    ))}
                </Select>
                <span className="muted">{filtered.length} моделей данных</span>
            </Toolbar>

            <div className="table-wrap">
                <table className="table data-models-table">
                    <thead>
                        <tr>
                            <th>Сущность</th>
                            <th>Тип</th>
                            <th>Язык</th>
                            <th>Источник</th>
                            <th>Поля</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map((model) => (
                            <tr
                                key={entityKey(model)}
                                className="project-row"
                                tabIndex={0}
                                role="button"
                                onClick={() => onSelectEntity(entityKey(model))}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        onSelectEntity(entityKey(model));
                                    }
                                }}
                            >
                                <td>
                                    <strong>{model.name}</strong>
                                </td>
                                <td>
                                    <Badge variant="neutral">{model.kind}</Badge>
                                </td>
                                <td>{model.language ?? '—'}</td>
                                <td>
                                    <div className="flow-meta">
                                        <span title={model.file}>{basename(model.file)}</span>
                                        <Badge variant="neutral">{model.source ?? 'ast'}</Badge>
                                        {model.confidence && (
                                            <span className="muted">{model.confidence}</span>
                                        )}
                                    </div>
                                </td>
                                <td>
                                    <div className="flow-meta">
                                        {model.fields.slice(0, 6).map((field) => (
                                            <div key={field.name}>
                                                {field.name}
                                                {field.json_name ? ` (${field.json_name})` : ''}:{' '}
                                                <code>{field.type}</code>
                                            </div>
                                        ))}
                                        {model.fields.length > 6 && (
                                            <div className="muted">
                                                +{model.fields.length - 6} полей
                                            </div>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {filtered.length === 0 && (
                            <tr>
                                <td colSpan={5} className="empty-state">
                                    Модели данных не найдены.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {links.length > 0 && (
                <>
                    <h3 className="panel-title">Связи операций</h3>
                    <div className="table-wrap">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Операция</th>
                                    <th>Request</th>
                                    <th>Response</th>
                                    <th>Источник</th>
                                </tr>
                            </thead>
                            <tbody>
                                {links.map((link) => (
                                    <tr key={`${link.source}:${link.operation}`}>
                                        <td>
                                            <code>{link.operation}</code>
                                        </td>
                                        <td>
                                            {link.request && (
                                                <button
                                                    className="crumb-link"
                                                    onClick={() =>
                                                        onSelectEntity(
                                                            `${link.source}:${refToName(link.request)}`,
                                                        )
                                                    }
                                                >
                                                    {link.request}
                                                </button>
                                            )}
                                            {!link.request && '—'}
                                        </td>
                                        <td>
                                            {link.response && (
                                                <button
                                                    className="crumb-link"
                                                    onClick={() =>
                                                        onSelectEntity(
                                                            `${link.source}:${refToName(link.response)}`,
                                                        )
                                                    }
                                                >
                                                    {link.response}
                                                </button>
                                            )}
                                            {!link.response && '—'}
                                        </td>
                                        <td>
                                            <Badge variant="neutral">{link.source}</Badge>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </div>
    );
}
