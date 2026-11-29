import { AxiosPromise } from 'axios';

import { API_URL } from 'api/const';
import Api from 'utils/api/axiosWrapper';

import type {
    C4Model,
    PagedTasks,
    Run,
    RunReport,
    RunResults,
    ITaskListParams,
} from './types';

export const getRuns = (projectId: string): AxiosPromise<Run[]> => {
    return Api.get({ url: `${API_URL}projects/${projectId}/runs` });
};

export const startRun = (projectId: string): AxiosPromise<Run> => {
    return Api.post({ url: `${API_URL}projects/${projectId}/runs`, data: {} });
};

export const getRun = (runId: string): AxiosPromise<Run> => {
    return Api.get({ url: `${API_URL}runs/${runId}` });
};

export const getTasks = (params: ITaskListParams = {}): AxiosPromise<PagedTasks> => {
    return Api.get({ url: `${API_URL}tasks`, params });
};

export const getResults = (runId: string): AxiosPromise<RunResults> => {
    return Api.get({ url: `${API_URL}runs/${runId}/results` });
};

export const getC4Model = (runId: string): AxiosPromise<C4Model> => {
    return Api.get({ url: `${API_URL}runs/${runId}/c4.model` });
};

export const getReport = (runId: string): AxiosPromise<RunReport> => {
    return Api.get({ url: `${API_URL}runs/${runId}/report` });
};
