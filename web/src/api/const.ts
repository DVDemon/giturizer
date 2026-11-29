const IS_DEV = import.meta.env.DEV;

const PREFIX_API = '/api/';

export const API_URL = IS_DEV ? PREFIX_API : PREFIX_API;

export const ROUTES = {
    projects: 'projects',
    tasks: 'tasks',
    scan: 'scan',
} as const;
