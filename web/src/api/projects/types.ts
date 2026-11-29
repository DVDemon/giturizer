export interface CreateProjectPayload {
    name: string;
    repo_url: string;
    default_branch?: string;
    token?: string;
}

export interface IGetProjectsParams {
    search?: string;
    provider?: string;
    sort?: string;
    order?: string;
    page?: number;
    per_page?: number;
}

export interface PagedProjects {
    items: Project[];
    total: number;
    page: number;
    per_page: number;
}

export interface Project {
    id: string;
    name: string;
    repo_url: string;
    provider: 'github' | 'gitlab' | 'other';
    default_branch: string | null;
    created_at: string;
    last_scan_at?: string | null;
}
