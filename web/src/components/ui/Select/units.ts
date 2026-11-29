import styled from '@emotion/styled';

export const StyledSelect = styled.select`
    height: var(--size-control-height-small);
    padding: 0 var(--size-spacing-x3);
    border: 1px solid var(--color-border);
    border-radius: var(--size-border-radius-x3);
    background: var(--color-control-background);
    color: var(--color-text-active);
    font-family: var(--font-family-text);
    font-size: var(--font-size-body3);
    outline: none;
    cursor: pointer;

    &:focus {
        border-color: var(--color-border-focused);
    }
`;
