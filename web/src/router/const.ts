export const ROUTES = {
    projects: '/',
    tasks: '/tasks',
    scan: '/scan/:projectId',
} as const;

export const scanRoute = (projectId: string): string => `/scan/${projectId}`;
