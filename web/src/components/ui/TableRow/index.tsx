import React from 'react';

import { StyledTableRow } from './units';

export const TableRow: React.FC<{
    clickable?: boolean;
    onClick?: React.MouseEventHandler<HTMLTableRowElement>;
    children: React.ReactNode;
}> = ({ clickable = false, onClick, children }) => {
    return (
        <StyledTableRow $clickable={clickable} onClick={onClick}>
            {children}
        </StyledTableRow>
    );
};
