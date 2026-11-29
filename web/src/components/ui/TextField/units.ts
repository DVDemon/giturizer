import styled from '@emotion/styled';

export const StyledInput = styled.input<{ $fullWidth: boolean }>`
    height: var(--size-control-height-small);
    padding: 0 var(--size-spacing-x3);
    border: 1px solid var(--color-border);
    border-radius: var(--size-border-radius-x3);
    background: var(--color-control-background);
    color: var(--color-text-active);
    font-family: var(--font-family-text);
    font-size: var(--font-size-body3);
    width: ${({ $fullWidth }) => ($fullWidth ? '100%' : 'auto')};
    outline: none;

    &::placeholder {
        color: var(--color-text-disabled);
    }

    &:focus {
        border-color: var(--color-border-focused);
    }
`;
