import React from 'react';

import { TextFieldProps } from './types';
import { StyledInput } from './units';

export const TextField: React.FC<TextFieldProps> = ({ fullWidth = false, ...props }) => {
    return <StyledInput $fullWidth={fullWidth} {...props} />;
};
