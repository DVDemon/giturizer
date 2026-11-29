import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import { ProjectsPage } from 'pages/ProjectsPage';
import { ScanPage } from 'pages/ScanPage';
import { TasksPage } from 'pages/TasksPage';

import { ROUTES } from './const';

export const AppRoutes: React.FC = () => {
    return (
        <Routes>
            <Route path={ROUTES.projects} element={<ProjectsPage />} />
            <Route path={ROUTES.tasks} element={<TasksPage />} />
            <Route path={ROUTES.scan} element={<ScanPage />} />
            <Route path="*" element={<Navigate to={ROUTES.projects} replace />} />
        </Routes>
    );
};
