import { Global, css } from '@emotion/react';

export const GlobalStyles = () => (
    <Global
        styles={css`
            * {
                box-sizing: border-box;
            }

            html,
            body,
            #root {
                height: 100%;
                margin: 0;
                padding: 0;
            }

            body {
                font-family: var(--font-family-text);
                font-size: var(--font-size-body3);
                color: var(--color-text-active);
                background: var(--color-background-base);
            }

            a {
                color: var(--color-text-link);
                text-decoration: none;
            }

            code {
                font-family: var(--font-family-mono);
            }
        `}
    />
);
