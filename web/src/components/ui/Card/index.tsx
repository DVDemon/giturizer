import React from 'react';

import { StyledCard } from './units';

export const Card: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return <StyledCard>{children}</StyledCard>;
};
