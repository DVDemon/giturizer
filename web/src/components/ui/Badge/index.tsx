import React from 'react';

import { BadgeVariant } from './types';
import { StyledBadge } from './units';

export const Badge: React.FC<{ variant?: BadgeVariant; children: React.ReactNode }> = ({
    variant = 'neutral',
    children,
}) => {
    return <StyledBadge $variant={variant}>{children}</StyledBadge>;
};
