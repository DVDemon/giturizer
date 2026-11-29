import React from 'react';

import { StyledTableData } from './units';

export const TableData: React.FC<{ children?: React.ReactNode; colSpan?: number }> = ({
    children,
    colSpan,
}) => {
    return <StyledTableData colSpan={colSpan}>{children}</StyledTableData>;
};
