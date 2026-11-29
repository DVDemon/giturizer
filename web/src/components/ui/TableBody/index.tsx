import React from 'react';

import { StyledTableBody } from './units';

export const TableBody: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return <StyledTableBody>{children}</StyledTableBody>;
};
