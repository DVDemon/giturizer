import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { deleteProject, getProjectById, getProjects, postProject } from 'api/projects';
import type { CreateProjectPayload, IGetProjectsParams } from 'api/projects/types';

const PROJECTS_PREFIX = 'PROJECTS_PREFIX';

export const useGetProjectsQuery = (params: IGetProjectsParams = {}) => {
    return useQuery({
        queryKey: [PROJECTS_PREFIX, 'LIST', params],
        queryFn: () => getProjects(params).then((res) => res.data),
        placeholderData: keepPreviousData,
    });
};

export const useGetProjectQuery = (id?: string | null) => {
    return useQuery({
        queryKey: [PROJECTS_PREFIX, 'ITEM', id],
        queryFn: () => getProjectById(id!).then((res) => res.data),
        enabled: !!id,
    });
};

export const useCreateProjectMutation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: [PROJECTS_PREFIX, 'CREATE'],
        mutationFn: (data: CreateProjectPayload) => postProject(data).then((res) => res.data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [PROJECTS_PREFIX] });
        },
    });
};

export const useDeleteProjectMutation = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: [PROJECTS_PREFIX, 'DELETE'],
        mutationFn: (id: string) => deleteProject(id).then((res) => res.data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [PROJECTS_PREFIX] });
        },
    });
};
