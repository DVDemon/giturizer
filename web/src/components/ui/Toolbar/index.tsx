import React from 'react';

import { StyledToolbar } from './units';

export const Toolbar: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return <StyledToolbar>{children}</StyledToolbar>;
};
