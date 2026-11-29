import axios from 'axios';

import Api from './Api';

const instanceOfAxios = axios.create({
    baseURL: '',
});

instanceOfAxios.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error?.response?.status === 404 && error?.response?.data?.detail) {
            error.message = error.response.data.detail;
        }
        return Promise.reject(error);
    },
);

export default new Api(instanceOfAxios);
