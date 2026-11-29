import styled from '@emotion/styled';
import { NavLink } from 'react-router-dom';

export const StyledHeader = styled.header`
    display: flex;
    align-items: center;
    gap: var(--size-spacing-x6);
    height: 64px;
    padding: 0 var(--size-spacing-x6);
    border-bottom: 1px solid var(--color-divider);
    background: var(--color-background-base);
    position: sticky;
    top: 0;
    z-index: 3;
`;

export const StyledBrand = styled.div`
    display: flex;
    align-items: center;
    gap: var(--size-spacing-x3);

    .brand-mark {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        border-radius: var(--size-border-radius-x4);
        background: var(--color-background-brand);
        color: var(--color-text-black-active);
        font-weight: var(--font-weight-bold);
        font-size: var(--font-size-h6);
    }
`;

export const StyledTitle = styled.h1`
    font-size: var(--font-size-h6);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-active);
    margin: 0;
`;

export const StyledSubtitle = styled.p`
    font-size: var(--font-size-caption);
    color: var(--color-text-inactive);
    margin: 0;
`;

export const StyledNav = styled.nav`
    display: flex;
    gap: var(--size-spacing-x1);
    flex: 1;
`;

export const StyledNavLink = styled(NavLink)`
    padding: var(--size-spacing-x2) var(--size-spacing-x4);
    border-radius: var(--size-border-radius-x3);
    color: var(--color-text-inactive);
    font-size: var(--font-size-body3);
    text-decoration: none;

    &:hover {
        background: var(--color-background-base-hover);
    }

    &.active {
        color: var(--color-text-active);
        background: var(--color-control-background);
    }
`;
