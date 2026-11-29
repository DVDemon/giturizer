import React from 'react';

import { StyledTab } from './units';

export const Tab: React.FC<{
    active?: boolean;
    onClick?: () => void;
    children: React.ReactNode;
}> = ({ active = false, onClick, children }) => {
    return (
        <StyledTab $active={active} role="tab" aria-selected={active} onClick={onClick}>
            {children}
        </StyledTab>
    );
};
