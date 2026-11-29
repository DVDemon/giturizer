import React from 'react';

import { TextField } from '../TextField';

export const Search: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => {
    return <TextField fullWidth {...props} />;
};
