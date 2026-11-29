import React from 'react';

import { CrumbCurrent, CrumbLink, StyledBreadcrumbs } from './units';

export const Breadcrumbs: React.FC<{
    items: Array<{ label: string; onClick?: () => void }>;
}> = ({ items }) => {
    return (
        <StyledBreadcrumbs aria-label="Хлебные крошки">
            {items.map((item, index) => (
                <React.Fragment key={item.label}>
                    {index > 0 && <span>/</span>}
                    {index === items.length - 1 || !item.onClick ? (
                        <CrumbCurrent>{item.label}</CrumbCurrent>
                    ) : (
                        <CrumbLink onClick={item.onClick}>{item.label}</CrumbLink>
                    )}
                </React.Fragment>
            ))}
        </StyledBreadcrumbs>
    );
};
