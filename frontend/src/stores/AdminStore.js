import { makeAutoObservable, runInAction } from 'mobx';
import api from '../services/api';

class AdminStore {
    news = [];
    currentNews = null;
    isLoading = false;
    error = null;
    filter = 'all';

    constructor() {
        makeAutoObservable(this);
    }

    get filteredNews() {
        if (this.filter === 'all') return this.news;
        return this.news.filter(item => item.status === this.filter);
    }

    setFilter(filter) {
        this.filter = filter;
    }

    async fetchAllNews() {
        this.isLoading = true;
        try {
            const response = await api.get('/news/admin/all');
            runInAction(() => {
                this.news = response.data;
                this.error = null;
            });
        } catch {
            runInAction(() => {
                this.error = 'Ошибка при загрузке новостей';
            });
        } finally {
            runInAction(() => {
                this.isLoading = false;
            });
        }
    }

    async createNews(formData) {
        this.isLoading = true;
        try {
            const response = await api.post('/news/admin/create', formData); // без заголовков
            runInAction(() => {
                this.news.unshift(response.data);
                this.error = null;
            });
            return true;
        } catch (error) {
            const data = error.response?.data;
            runInAction(() => {
                this.error =
                    data?.detail || data?.message || 'Ошибка при создании новости';
            });
            return false;
        } finally {
            runInAction(() => {
                this.isLoading = false;
            });
        }
    }

    async updateNews(id, formData) {
        this.isLoading = true;
        try {
            const response = await api.put(`/news/admin/update/${id}`, formData);
            runInAction(() => {
                const index = this.news.findIndex(item => item.id === id);
                if (index !== -1) {
                    this.news[index] = response.data;
                }
                this.error = null;
            });
            return true;
        } catch (error) {
            const data = error.response?.data;
            runInAction(() => {
                this.error =
                    data?.detail || data?.message || 'Ошибка при обновлении новости';
            });
            return false;
        } finally {
            runInAction(() => {
                this.isLoading = false;
            });
        }
    }

    async deleteNews(id) {
        if (!window.confirm('Вы уверены, что хотите удалить эту новость?')) return false;
        this.isLoading = true;
        try {
            await api.delete(`/news/admin/delete/${id}`);
            runInAction(() => {
                this.news = this.news.filter(item => item.id !== id);
                this.error = null;
            });
            return true;
        } catch {
            runInAction(() => {
                this.error = 'Ошибка при удалении новости';
            });
            return false;
        } finally {
            runInAction(() => {
                this.isLoading = false;
            });
        }
    }

    async deleteFile(fileId) {
        try {
            await api.delete(`/news/admin/file/${fileId}`);
            return true;
        } catch {
            this.error = 'Ошибка при удалении файла';
            return false;
        }
    }

    setCurrentNews(news) {
        this.currentNews = news;
    }

    clearCurrentNews() {
        this.currentNews = null;
    }
}

export default new AdminStore();