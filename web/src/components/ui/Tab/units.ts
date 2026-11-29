import styled from '@emotion/styled';

export const StyledTab = styled.button<{ $active: boolean }>`
    padding: var(--size-spacing-x3) var(--size-spacing-x4);
    background: transparent;
    border: none;
    border-bottom: 2px solid ${({ $active }) => ($active ? 'var(--color-button-plain)' : 'transparent')};
    color: ${({ $active }) => ($active ? 'var(--color-text-active)' : 'var(--color-text-inactive)')};
    font-family: var(--font-family-text);
    font-size: var(--font-size-body3);
    font-weight: ${({ $active }) => ($active ? 'var(--font-weight-medium)' : 'var(--font-weight-regular)')};
    cursor: pointer;
`;
