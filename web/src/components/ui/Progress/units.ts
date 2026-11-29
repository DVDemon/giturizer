import styled from '@emotion/styled';

export const StyledTrack = styled.div`
    height: 8px;
    border-radius: var(--size-border-radius-x4);
    background: var(--color-control-background);
    overflow: hidden;
    width: 100%;
`;

export const StyledFill = styled.div<{ $value: number }>`
    height: 100%;
    width: ${({ $value }) => Math.min(100, Math.max(0, $value))}%;
    background: var(--color-button-plain);
    transition: width 0.3s ease;
`;
