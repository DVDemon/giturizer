import React from 'react';

import { StyledIconButton } from './units';

export const IconButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
    children,
    ...props
}) => {
    return <StyledIconButton {...props}>{children}</StyledIconButton>;
};
