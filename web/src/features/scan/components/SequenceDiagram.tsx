import { useMemo } from 'react';

import type { CallChain } from 'types';

const COL = 210;
const HEAD = 34;
const GAP = 54;
const TOP = 64;
const PAD = 24;

function short(text: string, max = 44): string {
    const value = text.replace(/\s+/g, ' ').trim();
    return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export function SequenceDiagram({ chain }: { chain: CallChain }) {
    const data = useMemo(() => {
        const service = chain.entry.service || 'Сервис';
        const externals = [...new Set(chain.steps.map((step) => step.technology))];
        const participants = [
            { id: 'client', label: 'Клиент', kind: 'actor' },
            { id: 'service', label: service, kind: 'service' },
            ...externals.map((tech) => ({ id: tech, label: tech, kind: 'external' })),
        ];
        const index = new Map(participants.map((participant, i) => [participant.id, i]));
        const messages = [
            {
                from: 'client',
                to: 'service',
                label: `${chain.entry.protocol}: ${chain.entry.identification}`,
                type: 'request',
            },
            ...chain.steps.map((step) => ({
                from: 'service',
                to: step.technology,
                label: `${step.number}. ${step.identification}`,
                type: 'call',
            })),
        ];
        return { participants, messages, index };
    }, [chain]);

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
