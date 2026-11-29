import React from 'react';

import { StyledPaper } from './units';

export const Paper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return <StyledPaper>{children}</StyledPaper>;
};
