import React from 'react';

import { StyledTabs } from './units';

export const Tabs: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return <StyledTabs role="tablist">{children}</StyledTabs>;
};
