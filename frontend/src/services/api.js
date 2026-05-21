import axios from 'axios';
import { API_BASE } from '../config';

const api = axios.create({
    baseURL: API_BASE,
    headers: {
        'Content-Type': 'application/json',
    },
});

/** Один общий refresh на все параллельные 401, чтобы не слать несколько /auth/refresh подряд */
let refreshAccessPromise = null;

function clearAuthAndRedirectToLogin() {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
    }
}

function requestShouldSkipTokenRefresh(config) {
    const url = config?.url || '';
    return url.includes('/auth/login') || url.includes('/auth/refresh');
}

function refreshAccessToken() {
    if (refreshAccessPromise) {
        return refreshAccessPromise;
    }

    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) {
        return Promise.reject(new Error('No refresh token'));
    }

    refreshAccessPromise = axios
        .post(`${API_BASE}/auth/refresh`, { refreshToken })
        .then((response) => {
            const newToken = response.data?.token;
            if (!newToken) {
                throw new Error('No token in refresh response');
            }
            localStorage.setItem('token', newToken);
            import('../stores').then((mod) => {
                mod.default?.authStore?.syncFromStorage?.();
            });
            return newToken;
        })
        .finally(() => {
            refreshAccessPromise = null;
        });

    return refreshAccessPromise;
}

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        if (config.data instanceof FormData) {
            delete config.headers['Content-Type'];
        }
        if (import.meta.env.DEV) {
            console.log('Request:', config.method, config.url);
        }
        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        const status = error.response?.status;

        if (status !== 401 || !originalRequest || originalRequest._skipAuthRefresh) {
            return Promise.reject(error);
        }

        if (requestShouldSkipTokenRefresh(originalRequest)) {
            return Promise.reject(error);
        }

        if (originalRequest._retry) {
            return Promise.reject(error);
        }
        originalRequest._retry = true;

        try {
            const newToken = await refreshAccessToken();
            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return api(originalRequest);
        } catch (refreshError) {
            console.error('Refresh token failed', refreshError);
            clearAuthAndRedirectToLogin();
            return Promise.reject(error);
        }
    }
);

export default api;
