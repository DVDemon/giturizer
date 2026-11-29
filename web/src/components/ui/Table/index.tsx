import React from 'react';

import { StyledTable } from './units';

export const Table: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return <StyledTable>{children}</StyledTable>;
};
