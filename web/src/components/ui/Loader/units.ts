import styled from '@emotion/styled';
import { keyframes } from '@emotion/react';

const spin = keyframes`
    to { transform: rotate(360deg); }
`;

export const StyledLoader = styled.div`
    width: var(--size-icon-large);
    height: var(--size-icon-large);
    border: 2px solid var(--color-control-background);
    border-top-color: var(--color-button-plain);
    border-radius: var(--size-border-radius-circle);
    animation: ${spin} 0.8s linear infinite;
`;
