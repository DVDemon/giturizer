import styled from '@emotion/styled';

export const StyledTableRow = styled.tr<{ $clickable?: boolean }>`
    border-bottom: 1px solid var(--color-divider);
    ${({ $clickable }) => ($clickable ? 'cursor: pointer;' : '')}

    &:hover {
        background: var(--color-background-base-hover);
    }
`;
