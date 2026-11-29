import styled from '@emotion/styled';

import type { BadgeVariant } from './types';

const color = (variant: BadgeVariant) => {
    switch (variant) {
        case 'queued':
            return 'color: var(--color-text-inactive); border-color: var(--color-border);';
        case 'running':
            return 'color: var(--color-status-info); border-color: var(--color-status-info);';
        case 'done':
            return 'color: var(--color-status-success); border-color: var(--color-status-success);';
        case 'failed':
            return 'color: var(--color-status-error); border-color: var(--color-status-error);';
        case 'info':
            return 'color: var(--color-status-info); border-color: var(--color-status-info);';
        case 'neutral':
        default:
            return 'color: var(--color-status-neutral); border-color: var(--color-status-neutral);';
    }
};

export const StyledBadge = styled.span<{ $variant: BadgeVariant }>`
    display: inline-flex;
    align-items: center;
    gap: var(--size-spacing-x1);
    padding: 2px var(--size-spacing-x2);
    border: 1px solid;
    border-radius: var(--size-border-radius-x4);
    font-size: var(--font-size-caption);
    line-height: var(--font-line-height-caption);
    ${({ $variant }) => color($variant)}
`;
