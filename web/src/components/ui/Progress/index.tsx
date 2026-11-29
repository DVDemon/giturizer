import React from 'react';

import { StyledFill, StyledTrack } from './units';

export const Progress: React.FC<{ value: number }> = ({ value }) => {
    return (
        <StyledTrack>
            <StyledFill $value={value} />
        </StyledTrack>
    );
};
