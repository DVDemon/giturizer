import { useMemo } from 'react';

import type { ApiFlow } from 'types';

const KIND_LABEL: Record<string, string> = {
    database: 'БД',
    postgresql: 'PostgreSQL',
    redis: 'Redis',
    http: 'HTTP',
    https: 'HTTPS',
    rabbitmq: 'RabbitMQ',
    kafka: 'Kafka',
    s3: 'S3',
    s3_bucket: 'S3',
};

const COL = 210;
const HEAD = 34;
const GAP = 54;
const TOP = 64;
const PAD = 24;

function kindLabel(kind: string): string {
    return KIND_LABEL[kind] ?? kind;
}

function short(text: string, max = 44): string {
    const value = text.replace(/\s+/g, ' ').trim();
    return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export function SequenceDiagram({ flows }: { flows: ApiFlow[] }) {
    const data = useMemo(() => {
        const service = flows[0]?.input.service || flows[0]?.input.handler?.symbol || 'Сервис';
        const externals = [...new Set(flows.map((flow) => flow.output.kind))];
        const participants = [
            { id: 'client', label: 'Клиент', kind: 'actor' },
            { id: 'service', label: service, kind: 'service' },
            ...externals.map((kind) => ({ id: kind, label: kindLabel(kind), kind: 'external' })),
        ];
        const index = new Map(participants.map((p, i) => [p.id, i]));
        const messages = [
            {
                from: 'client',
                to: 'service',
                label: flows[0]?.input.operation || '',
                type: 'request',
            },
            ...flows.map((flow) => ({
                from: 'service',
                to: flow.output.kind,
                label: flow.output.callee || flow.output.kind,
                type: 'call',
            })),
        ];
        return { participants, messages, index };
    }, [flows]);

    const count = data.participants.length;
    const width = PAD * 2 + count * COL;
    const height = TOP + data.messages.length * GAP + 28;

    const x = (i: number) => PAD + i * COL + COL / 2;

    return (
        <div className="sequence-wrap">
            <svg
                className="sequence-svg"
                viewBox={`0 0 ${width} ${height}`}
                role="img"
                aria-label="UML sequence diagram"
            >
                <defs>
                    <marker
                        id="arrow"
                        viewBox="0 0 10 10"
                        refX="9"
                        refY="5"
                        markerWidth="8"
                        markerHeight="8"
                        orient="auto-start-reverse"
                    >
                        <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--ink)" />
                    </marker>
                </defs>

                {data.participants.map((participant, i) => {
                    const cx = x(i);
                    const isActor = participant.kind === 'actor';
                    return (
                        <g key={participant.id}>
                            <rect
                                x={cx - COL / 2 + 6}
                                y={14}
                                width={COL - 12}
                                height={HEAD}
                                rx={6}
                                className="sequence-head"
                            />
                            <text x={cx} y={14 + HEAD / 2 + 4} textAnchor="middle" className="sequence-label">
                                {short(participant.label, 26)}
                            </text>
                            {isActor && (
                                <circle cx={cx} cy={14 + HEAD + 12} r={7} className="sequence-actor" />
                            )}
                            <line
                                x1={cx}
                                y1={14 + HEAD + (isActor ? 26 : 6)}
                                x2={cx}
                                y2={height - 10}
                                className="sequence-lifeline"
                            />
                        </g>
                    );
                })}

                {data.messages.map((message, i) => {
                    const from = data.index.get(message.from) ?? 0;
                    const to = data.index.get(message.to) ?? 0;
                    const y = TOP + i * GAP;
                    const x1 = x(from);
                    const x2 = x(to);
                    const mid = (x1 + x2) / 2;
                    const dash = message.type === 'call';
                    return (
                        <g key={`${i}:${message.from}:${message.to}`}>
                            <line
                                x1={x1}
                                y1={y}
                                x2={x2}
                                y2={y}
                                className={dash ? 'sequence-arrow sequence-arrow-call' : 'sequence-arrow'}
                                markerEnd="url(#arrow)"
                            />
                            <text x={mid} y={y - 8} textAnchor="middle" className="sequence-msg">
                                {short(message.label, 48)}
                            </text>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}
