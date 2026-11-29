import React from 'react';

import { StyledTableHeaderData } from './units';

export const TableHeaderData: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
    return <StyledTableHeaderData>{children}</StyledTableHeaderData>;
};
