import { makeAutoObservable, runInAction } from 'mobx';
import api from '../services/api';

class NewsStore {
    news = [];
    currentNews = null;
    isLoading = false;
    error = null;

    constructor() {
        makeAutoObservable(this);
    }

    async fetchPublishedNews() {
        this.isLoading = true;
        try {
            const response = await api.get('/news/published');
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

    async fetchNewsById(id) {
        this.isLoading = true;
        try {
            const response = await api.get(`/news/${id}`);
            runInAction(() => {
                this.currentNews = response.data;
                this.error = null;
            });
        } catch {
            runInAction(() => {
                this.currentNews = null;
                this.error = 'Ошибка при загрузке новости';
            });
        } finally {
            runInAction(() => {
                this.isLoading = false;
            });
        }
    }

    clearCurrentNews() {
        this.currentNews = null;
    }
}

export default new NewsStore();