import React from 'react';

import { StyledTableHead } from './units';

export const TableHead: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return <StyledTableHead>{children}</StyledTableHead>;
};
