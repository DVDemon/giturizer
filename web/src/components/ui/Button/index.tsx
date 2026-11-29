import React from 'react';

import { ButtonProps } from './types';
import { StyledButton } from './units';

export const Button: React.FC<ButtonProps> = ({
    variant = 'secondary',
    size = 'small',
    fullWidth = false,
    children,
    ...props
}) => {
    return (
        <StyledButton
            $variant={variant}
            $size={size}
            $fullWidth={fullWidth}
            {...props}
        >
            {children}
        </StyledButton>
    );
};
