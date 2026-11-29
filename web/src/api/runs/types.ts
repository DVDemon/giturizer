import type {
    C4Model,
    PagedTasks,
    Run,
    RunReport,
    RunResults,
} from 'types';

export type { C4Model, PagedTasks, Run, RunReport, RunResults };

export interface ITaskListParams {
    status?: string;
    page?: number;
    per_page?: number;
}
