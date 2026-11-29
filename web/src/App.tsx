import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HashRouter } from 'react-router-dom';

import { Header } from 'components/core/Header';
import { AppRoutes } from 'router';
import { GlobalStyles } from 'styles';

const queryClient = new QueryClient();

export default function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <HashRouter>
                <div className="lightTheme">
                    <GlobalStyles />
                    <Header />
                    <main className="content content-wide">
                        <AppRoutes />
                    </main>
                </div>
            </HashRouter>
        </QueryClientProvider>
    );
}
