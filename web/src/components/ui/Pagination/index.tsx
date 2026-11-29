import React from 'react';

import { pageNumbers } from 'utils/formatters';

import { Button } from '../Button';
import { Caption } from '../Typography';
import { Controls, StyledPagination } from './units';

export const Pagination: React.FC<{
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
    from: number;
    to: number;
    total: number;
}> = ({ page, totalPages, onChange, from, to, total }) => {
    return (
        <StyledPagination>
            <Caption>
                {total > 0 ? `Показано ${from}–${to} из ${total}` : 'Нет записей'}
            </Caption>
            <Controls>
                <Button variant="ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>
                    ←
                </Button>
                {pageNumbers(page, totalPages).map((value, index) =>
                    value === '…' ? (
                        <Caption key={`gap-${index}`}>…</Caption>
                    ) : (
                        <Button
                            key={value}
                            variant={value === page ? 'primary' : 'ghost'}
                            onClick={() => onChange(value)}
                        >
                            {value}
                        </Button>
                    ),
                )}
                <Button
                    variant="ghost"
                    disabled={page >= totalPages}
                    onClick={() => onChange(page + 1)}
                >
                    →
                </Button>
            </Controls>
        </StyledPagination>
    );
};
