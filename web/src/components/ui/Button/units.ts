import styled from '@emotion/styled';

import type { ButtonSize, ButtonVariant } from './types';

const height = (size: ButtonSize) =>
    size === 'medium' ? 'var(--size-control-height-medium)' : 'var(--size-control-height-small)';

const variantStyles = (variant: ButtonVariant) => {
    switch (variant) {
        case 'primary':
            return `
                background: var(--color-button-plain);
                color: #fff;
                border: 1px solid var(--color-button-plain);
                &:hover:not(:disabled) { background: var(--color-status-info); }
            `;
        case 'danger':
            return `
                background: var(--color-status-error);
                color: #fff;
                border: 1px solid var(--color-status-error);
                &:hover:not(:disabled) { background: var(--color-palette-red-400); }
            `;
        case 'ghost':
            return `
                background: transparent;
                color: var(--color-text-active);
                border: 1px solid var(--color-border);
                &:hover:not(:disabled) { background: var(--color-background-base-hover); }
            `;
        case 'secondary':
        default:
            return `
                background: var(--color-control-background);
                color: var(--color-text-active);
                border: 1px solid transparent;
                &:hover:not(:disabled) { background: var(--color-control-background-hover); }
            `;
    }
};

export const StyledButton = styled.button<{
    $variant: ButtonVariant;
    $size: ButtonSize;
    $fullWidth: boolean;
}>`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--size-spacing-x2);
    height: ${({ $size }) => height($size)};
    padding: 0 var(--size-spacing-x4);
    border-radius: var(--size-border-radius-x3);
    font-family: var(--font-family-text);
    font-size: var(--font-size-body3);
    font-weight: var(--font-weight-medium);
    cursor: pointer;
    transition: background 0.15s ease;
    white-space: nowrap;
    width: ${({ $fullWidth }) => ($fullWidth ? '100%' : 'auto')};

    ${({ $variant }) => variantStyles($variant)}

    &:disabled {
        opacity: var(--color-opacity-disabled);
        cursor: not-allowed;
    }
`;
