import type {
  C4Model,
  PagedProjects,
  PagedTasks,
  Project,
  Run,
  RunResults,
  RunReport,
} from "./types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const body = (await response.json()) as { detail?: string };
      detail = body.detail ?? detail;
    } catch {
      // ignore non-JSON error bodies
    }
    throw new Error(detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export interface CreateProjectPayload {
  name: string;
  repo_url: string;
  default_branch?: string;
  token?: string;
}

export interface ProjectListParams {
  search?: string;
  provider?: string;
  sort?: string;
  order?: string;
  page?: number;
  per_page?: number;
}

export interface TaskListParams {
  status?: string;
  page?: number;
  per_page?: number;
}

export const api = {
  health: () => request<{ status: string }>("/health"),

  projects: (params: ProjectListParams = {}) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== "") {
        query.set(key, String(value));
      }
    }
    const suffix = query.toString();
    return request<PagedProjects>(`/api/projects${suffix ? `?${suffix}` : ""}`);
  },
  project: (projectId: string) =>
    request<Project>(`/api/projects/${projectId}`),
  createProject: (payload: CreateProjectPayload) =>
    request<Project>("/api/projects", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteProject: (projectId: string) =>
    request<void>(`/api/projects/${projectId}`, { method: "DELETE" }),

  runs: (projectId: string) =>
    request<Run[]>(`/api/projects/${projectId}/runs`),
  startRun: (projectId: string) =>
    request<Run>(`/api/projects/${projectId}/runs`, {
      method: "POST",
      body: JSON.stringify({}),
    }),
  run: (runId: string) => request<Run>(`/api/runs/${runId}`),

  tasks: (params: TaskListParams = {}) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== "") {
        query.set(key, String(value));
      }
    }
    const suffix = query.toString();
    return request<PagedTasks>(`/api/tasks${suffix ? `?${suffix}` : ""}`);
  },

  results: (runId: string) =>
    request<RunResults>(`/api/runs/${runId}/results`),
  c4Model: (runId: string) =>
    request<C4Model>(`/api/runs/${runId}/c4.model`),
  report: (runId: string) =>
    request<RunReport>(`/api/runs/${runId}/report`),
};

export function reportDownloadUrl(runId: string) {
  return `/api/runs/${runId}/report?download=true`;
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  downloadBlob(filename, blob);
}

export function downloadCsv(filename: string, rows: string[][]) {
  const content = rows
    .map((row) =>
      row
        .map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`)
        .join(","),
    )
    .join("\n");
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  downloadBlob(filename, blob);
}

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
