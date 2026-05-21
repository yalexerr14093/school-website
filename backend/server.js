const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

// Middleware для логирования (только в разработке)
app.use((req, res, next) => {
    if (process.env.NODE_ENV !== 'production') {
        console.log(`${req.method} ${req.url} - Content-Type: ${req.headers['content-type']}`);
    }
    next();
});

// Важно: порядок middleware!
// Сначала cors, потом multer будет обрабатывать multipart, потом json для остальных
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Статическая папка для загруженных файлов
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Базовый роут для проверки
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Server is running' });
});

// Подключаем роуты
const authRoutes = require('./routes/authRoutes');
const newsRoutes = require('./routes/newsRoutes');
const staffRoutes = require('./routes/staffRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/staff', staffRoutes);

// Глобальный обработчик ошибок (должен быть в конце)
app.use((err, req, res, next) => {
    console.error('❌ Global error:', err);
    res.status(500).json({ message: err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`✅ Server is running on port ${PORT}`);
});