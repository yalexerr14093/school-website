import { makeAutoObservable } from 'mobx';
import api from '../services/api';

class AuthStore {
    user = null;
    token = localStorage.getItem('token');
    refreshToken = localStorage.getItem('refreshToken');
    isLoading = false;
    error = null;

    constructor() {
        makeAutoObservable(this);
    }

    get isAuthenticated() {
        return !!this.token;
    }

    async login(username, password, rememberMe) {
        this.isLoading = true;
        this.error = null;

        try {
            const response = await api.post('/auth/login', {
                username,
                password,
                rememberMe
            });

            const { token, refreshToken, user } = response.data;

            this.token = token;
            this.refreshToken = refreshToken;
            this.user = user;

            localStorage.setItem('token', token);
            if (refreshToken) {
                localStorage.setItem('refreshToken', refreshToken);
            }

            return true;
        } catch (error) {
            this.error = error.response?.data?.message || 'Ошибка входа';
            return false;
        } finally {
            this.isLoading = false;
        }
    }

    logout() {
        this.user = null;
        this.token = null;
        this.refreshToken = null;
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
    }

    /** После axios interceptor /auth/refresh (без полного логина) */
    syncFromStorage() {
        this.token = localStorage.getItem('token');
        this.refreshToken = localStorage.getItem('refreshToken');
    }
}

export default new AuthStore();