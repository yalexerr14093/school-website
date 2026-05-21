import AuthStore from './AuthStore';
import NewsStore from './NewsStore';
import AdminStore from './AdminStore';

class RootStore {
    constructor() {
        this.authStore = AuthStore;
        this.newsStore = NewsStore;
        this.adminStore = AdminStore;
    }
}

const rootStore = new RootStore();
export default rootStore;