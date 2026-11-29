import React from 'react';

import { StyledSelect } from './units';

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({
    children,
    ...props
}) => {
    return <StyledSelect {...props}>{children}</StyledSelect>;
};
