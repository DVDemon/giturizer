import { AxiosPromise } from 'axios';

import { API_URL } from 'api/const';
import Api from 'utils/api/axiosWrapper';

import type {
    CreateProjectPayload,
    IGetProjectsParams,
    PagedProjects,
    Project,
} from './types';

export const getProjects = (params: IGetProjectsParams): AxiosPromise<PagedProjects> => {
    return Api.get({ url: `${API_URL}projects`, params });
};

export const getProjectById = (id: string): AxiosPromise<Project> => {
    return Api.get({ url: `${API_URL}projects/${id}` });
};

export const postProject = (data: CreateProjectPayload): AxiosPromise<Project> => {
    return Api.post({ url: `${API_URL}projects`, data });
};

export const deleteProject = (id: string): AxiosPromise<void> => {
    return Api.delete({ url: `${API_URL}projects/${id}` });
};
