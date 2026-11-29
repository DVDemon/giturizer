import React from 'react';

import { StyledLoader } from './units';

export const Loader: React.FC = () => {
    return <StyledLoader role="status" aria-label="Загрузка" />;
};
