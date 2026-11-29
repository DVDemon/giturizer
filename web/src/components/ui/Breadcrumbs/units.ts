import styled from '@emotion/styled';

export const StyledBreadcrumbs = styled.nav`
    display: flex;
    align-items: center;
    gap: var(--size-spacing-x2);
    font-size: var(--font-size-body3);
`;

export const CrumbLink = styled.button`
    background: none;
    border: none;
    padding: 0;
    color: var(--color-text-link);
    cursor: pointer;
    font-size: var(--font-size-body3);
`;

export const CrumbCurrent = styled.span`
    color: var(--color-text-active);
`;
