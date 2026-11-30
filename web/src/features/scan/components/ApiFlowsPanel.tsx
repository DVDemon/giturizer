import { useEffect, useMemo, useState } from "react";

import { Badge } from "components/ui/Badge";
import { pageNumbers } from "utils/formatters";
import type { ApiFlow, CallChain, DataModelLink } from "types";

import { SequenceDiagram } from "./SequenceDiagram";

type SortKey = "service" | "identification" | "steps";
type SortDirection = "asc" | "desc";
type Sort = { key: SortKey; direction: SortDirection };

const PAGE_SIZES = [10, 20, 50];

function basename(path: string | null | undefined): string {
    if (!path) return "—";
    return path.split("/").pop() ?? path;
}

function protocolLabel(protocol: string): string {
    const labels: Record<string, string> = {
        rest: "REST",
        grpc: "gRPC",
        soap: "SOAP",
        rabbit: "RabbitMQ",
        kafka: "Kafka",
    };
    return labels[protocol] ?? protocol;
}

function technologyLabel(technology: string): string {
    const labels: Record<string, string> = {
        rest: "REST",
        grpc: "gRPC",
        soap: "SOAP",
        rabbit: "RabbitMQ",
        kafka: "Kafka",
        postgresql: "PostgreSQL",
        mysql: "MySQL",
        mongodb: "MongoDB",
        redis: "Redis",
        clickhouse: "ClickHouse",
        neo4j: "Neo4j",
        s3: "S3",
        database: "БД",
    };
    return labels[technology] ?? technology;
}

function normalizeOperation(operation: string): string {
    const parts = operation.split(" ");
    const method = (parts[0] ?? "").toUpperCase();
    let path = parts.slice(1).join(" ");
    const apiIndex = path.indexOf("/api/");
    if (apiIndex > 0) {
        path = path.slice(apiIndex);
    }
    path = path.replace(/\{[^}]+\}/g, "{}");
    return `${method} ${path}`;
}

function deriveChains(flows: ApiFlow[]): CallChain[] {
    const groups = new Map<string, ApiFlow[]>();
    for (const flow of flows) {
        const key = flow.input.operation;
        const list = groups.get(key) ?? [];
        list.push(flow);
        groups.set(key, list);
    }
    return [...groups.entries()].map(([operation, list]) => {
        const ordered = [...list].sort((left, right) =>
            left.output.file === right.output.file
                ? left.output.line - right.output.line
                : left.output.file.localeCompare(right.output.file),
        );
        const input = ordered[0].input;
        return {
            entry: {
                protocol: input.source ?? "rest",
                identification: operation,
                file: input.handler.file,
                line: input.handler.line,
                service: input.service ?? null,
            },
            steps: ordered.map((flow, index) => ({
                number: index + 1,
                technology: flow.output.kind,
                identification: flow.output.callee || flow.output.kind,
                data_model: null,
                file: flow.output.file,
                line: flow.output.line,
                callee: flow.output.callee,
            })),
        };
    });
}

function chainText(chain: CallChain): string {
    return [
        chain.entry.identification,
        chain.entry.service,
        chain.entry.file,
        chain.entry.protocol,
        ...chain.steps.flatMap((step) => [
            step.technology,
            step.identification,
            step.file,
            step.data_model?.name ?? "",
        ]),
    ]
        .join(" ")
        .toLowerCase();
}

function technologiesOf(chain: CallChain): string[] {
    return [...new Set(chain.steps.map((step) => step.technology))];
}

export function ApiFlowsPanel({
    flows,
    links = [],
    chains = [],
    onOpenEntity,
}: {
    flows: ApiFlow[];
    links?: DataModelLink[];
    chains?: CallChain[];
    onOpenEntity?: (key: string) => void;
}) {
    const [query, setQuery] = useState("");
    const [service, setService] = useState("");
    const [technology, setTechnology] = useState("");
    const [sort, setSort] = useState<Sort>({ key: "service", direction: "asc" });
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [selectedIdentification, setSelectedIdentification] = useState<string | null>(null);
    const [chainView, setChainView] = useState<"table" | "sequence">("table");

    const effectiveChains = useMemo(
        () => (chains.length > 0 ? chains : deriveChains(flows)),
        [chains, flows],
    );

    const services = useMemo(
        () =>
            [...new Set(effectiveChains.map((chain) => chain.entry.service).filter(Boolean) as string[])]
                .sort((a, b) => a.localeCompare(b, "ru", { sensitivity: "base" })),
        [effectiveChains],
    );
    const technologies = useMemo(
        () =>
            [...new Set(effectiveChains.flatMap(technologiesOf))].sort((a, b) =>
                technologyLabel(a).localeCompare(technologyLabel(b), "ru"),
            ),
        [effectiveChains],
    );

    const filteredChains = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return effectiveChains.filter((chain) => {
            if (service && chain.entry.service !== service) return false;
            if (technology && !technologiesOf(chain).includes(technology)) return false;
            return !needle || chainText(chain).includes(needle);
        });
    }, [effectiveChains, service, technology, query]);

    const sortedChains = useMemo(() => {
        const sorted = [...filteredChains].sort((left, right) => {
            let result: number;
            if (sort.key === "steps") {
                result = left.steps.length - right.steps.length;
            } else if (sort.key === "identification") {
                result = left.entry.identification.localeCompare(right.entry.identification, "ru", {
                    numeric: true,
                    sensitivity: "base",
                });
            } else {
                result = (left.entry.service ?? "").localeCompare(right.entry.service ?? "", "ru", {
                    sensitivity: "base",
                });
            }
            return sort.direction === "asc" ? result : -result;
        });
        return sorted;
    }, [filteredChains, sort]);

    const totalPages = Math.max(1, Math.ceil(sortedChains.length / pageSize));
    const pageChains = sortedChains.slice((page - 1) * pageSize, page * pageSize);

    useEffect(() => {
        setPage((current) => Math.min(current, totalPages));
    }, [totalPages]);

    function toggleSort(key: SortKey) {
        setSort((current) =>
            current.key === key
                ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
                : { key, direction: "asc" },
        );
        setPage(1);
    }

    function SortHeader({ column, label }: { column: SortKey; label: string }) {
        const active = sort.key === column;
        return (
            <th aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}>
                <button className="sort-button" onClick={() => toggleSort(column)}>
                    {label}
                    <span className={active ? "sort-arrow active" : "sort-arrow"}>
                        {active ? (sort.direction === "asc" ? "↑" : "↓") : "↕"}
                    </span>
                </button>
            </th>
        );
    }

    if (selectedIdentification) {
        const chain =
            effectiveChains.find((item) => item.entry.identification === selectedIdentification) ??
            null;
        const link = links.find(
            (item) =>
                normalizeOperation(item.operation) === normalizeOperation(selectedIdentification),
        );
        return (
            <div className="stack">
                <nav className="breadcrumbs" aria-label="Хлебные крошки">
                    <button className="crumb-link" onClick={() => setSelectedIdentification(null)}>
                        API-потоки
                    </button>
                    <span className="crumb-sep">/</span>
                    <span>{selectedIdentification}</span>
                </nav>

                {chain === null ? (
                    <p className="muted">Цепочка не найдена для выбранной операции.</p>
                ) : (
                    <section className="panel">
                        <div className="panel-head">
                            <div>
                                <h2>{chain.entry.identification}</h2>
                                <p className="muted">
                                    {chain.entry.service ?? "—"} ·{" "}
                                    {basename(chain.entry.file)}:{chain.entry.line ?? "—"}
                                </p>
                            </div>
                        </div>

                        <div className="chain-entry">
                            <div>
                                <span>Протокол</span>
                                <Badge variant="neutral">{protocolLabel(chain.entry.protocol)}</Badge>
                            </div>
                            <div>
                                <span>Идентификация</span>
                                <code>{chain.entry.identification}</code>
                            </div>
                            <div>
                                <span>Исходник</span>
                                <code title={chain.entry.file ?? ""}>
                                    {basename(chain.entry.file)}:{chain.entry.line ?? "—"}
                                </code>
                            </div>
                        </div>

                        <div className="view-toggle">
                            <button
                                className={chainView === "table" ? "button small" : "button ghost small"}
                                onClick={() => setChainView("table")}
                            >
                                Таблица
                            </button>
                            <button
                                className={chainView === "sequence" ? "button small" : "button ghost small"}
                                onClick={() => setChainView("sequence")}
                            >
                                Sequence
                            </button>
                        </div>

                        {chainView === "sequence" ? (
                            <SequenceDiagram chain={chain} />
                        ) : (
                            <div className="table-wrap">
                                <table className="table chain-steps-table">
                                    <thead>
                                        <tr>
                                            <th>№</th>
                                            <th>Технология</th>
                                            <th>Идентификация</th>
                                            <th>Модель данных</th>
                                            <th>Код</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {chain.steps.map((step) => (
                                            <tr key={step.number}>
                                                <td>
                                                    <span className="flow-count">{step.number}</span>
                                                </td>
                                                <td>
                                                    <Badge variant="neutral">
                                                        {technologyLabel(step.technology)}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    <code>{step.identification}</code>
                                                </td>
                                                <td>
                                                    {step.data_model ? (
                                                        <button
                                                            className="crumb-link"
                                                            onClick={() =>
                                                                onOpenEntity?.(
                                                                    `${step.data_model!.source}:${step.data_model!.name}`,
                                                                )
                                                            }
                                                        >
                                                            {step.data_model.name}
                                                        </button>
                                                    ) : (
                                                        "—"
                                                    )}
                                                </td>
                                                <td>
                                                    <span title={step.file}>
                                                        {basename(step.file)}:{step.line}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                        {chain.steps.length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="empty-state">
                                                    Внешние вызовы не найдены.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {link && onOpenEntity && (link.request || link.response) && (
                            <div className="flow-detail-stats">
                                {link.request && (
                                    <button
                                        className="crumb-link"
                                        onClick={() =>
                                            onOpenEntity(
                                                `${link.source}:${String(link.request).replace(/^\[/, "").replace(/\]$/, "")}`,
                                            )
                                        }
                                    >
                                        Request: {link.request}
                                    </button>
                                )}
                                {link.response && (
                                    <button
                                        className="crumb-link"
                                        onClick={() =>
                                            onOpenEntity(
                                                `${link.source}:${String(link.response).replace(/^\[/, "").replace(/\]$/, "")}`,
                                            )
                                        }
                                    >
                                        Response: {link.response}
                                    </button>
                                )}
                            </div>
                        )}
                    </section>
                )}
            </div>
        );
    }

    return (
        <div className="stack">
            <section className="panel">
                <div className="panel-head">
                    <div>
                        <h2>Цепочки вызовов</h2>
                        <p className="muted">
                            Входная точка (протокол, идентификация, исходник) и упорядоченные внешние
                            вызовы. Нажмите на строку, чтобы открыть шаги цепочки.
                        </p>
                    </div>
                    <span className="badge">{effectiveChains.length}</span>
                </div>

                <div className="toolbar flow-toolbar">
                    <input
                        className="input search"
                        placeholder="Поиск по endpoint, очереди, вызову, модели…"
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setPage(1);
                        }}
                    />
                    <select
                        className="input select"
                        value={service}
                        onChange={(event) => {
                            setService(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">Все сервисы</option>
                        {services.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>
                    <select
                        className="input select"
                        value={technology}
                        onChange={(event) => {
                            setTechnology(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">Все технологии</option>
                        {technologies.map((item) => (
                            <option key={item} value={item}>
                                {technologyLabel(item)}
                            </option>
                        ))}
                    </select>
                    <select
                        className="input select"
                        value={pageSize}
                        onChange={(event) => {
                            setPageSize(Number(event.target.value));
                            setPage(1);
                        }}
                    >
                        {PAGE_SIZES.map((size) => (
                            <option key={size} value={size}>
                                {size} на странице
                            </option>
                        ))}
                    </select>
                    <span className="muted api-counter">
                        {filteredChains.length} цепочек ·{" "}
                        {filteredChains.reduce((sum, chain) => sum + chain.steps.length, 0)} шагов
                    </span>
                </div>

                <div className="table-wrap">
                    <table className="table flow-group-table">
                        <thead>
                            <tr>
                                <th>Протокол</th>
                                <SortHeader column="identification" label="Идентификация" />
                                <SortHeader column="steps" label="Шагов" />
                                <th>Технологии</th>
                                <SortHeader column="service" label="Сервис" />
                                <th>Исходник</th>
                            </tr>
                        </thead>
                        <tbody>
                            {pageChains.map((chain) => (
                                <tr
                                    key={chain.entry.identification}
                                    className="flow-group-row"
                                    tabIndex={0}
                                    role="button"
                                    onClick={() => setSelectedIdentification(chain.entry.identification)}
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter" || event.key === " ") {
                                            event.preventDefault();
                                            setSelectedIdentification(chain.entry.identification);
                                        }
                                    }}
                                >
                                    <td>
                                        <Badge variant="neutral">
                                            {protocolLabel(chain.entry.protocol)}
                                        </Badge>
                                    </td>
                                    <td>
                                        <strong>{chain.entry.identification}</strong>
                                        <div className="flow-meta">входная точка провайдера</div>
                                    </td>
                                    <td>
                                        <span className="flow-count">{chain.steps.length}</span>
                                    </td>
                                    <td>
                                        <div className="flow-meta">
                                            {technologiesOf(chain)
                                                .slice(0, 4)
                                                .map((item) => technologyLabel(item))
                                                .join(", ")}
                                            {technologiesOf(chain).length > 4 ? " +" : ""}
                                        </div>
                                    </td>
                                    <td>{chain.entry.service ?? <span className="muted">—</span>}</td>
                                    <td>
                                        <span title={chain.entry.file ?? ""}>
                                            {basename(chain.entry.file)}:{chain.entry.line ?? "—"}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {pageChains.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="empty-state">
                                        Цепочки не найдены.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="pagination">
                    <span className="muted">
                        {sortedChains.length > 0
                            ? `Показано ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, sortedChains.length)} из ${sortedChains.length}`
                            : "Нет цепочек"}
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
            </section>
        </div>
    );
}
