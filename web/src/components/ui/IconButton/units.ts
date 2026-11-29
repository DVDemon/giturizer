import styled from '@emotion/styled';

export const StyledIconButton = styled.button`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--size-control-height-small);
    height: var(--size-control-height-small);
    border: 1px solid transparent;
    border-radius: var(--size-border-radius-x3);
    background: transparent;
    color: var(--color-text-inactive);
    font-size: var(--font-size-body2);
    cursor: pointer;

    &:hover:not(:disabled) {
        background: var(--color-background-base-hover);
        color: var(--color-text-active);
    }

    &:disabled {
        opacity: var(--color-opacity-disabled);
        cursor: not-allowed;
    }
`;
