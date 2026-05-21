const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const newsController = require('../controllers/newsController');
const { verifyToken } = require('../middleware/auth');
const upload = require('../middleware/upload');

const validateNewsBody = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            message: errors.array()[0]?.msg || 'Ошибка валидации'
        });
    }
    next();
};

const trimField = (value) => (typeof value === 'string' ? value.trim() : value);

const newsBodyValidators = [
    body('title').customSanitizer(trimField).notEmpty().withMessage('Заголовок обязателен'),
    body('content').customSanitizer(trimField).notEmpty().withMessage('Текст новости обязателен'),
];

const uploadNewsFiles = upload.fields([
    { name: 'photos', maxCount: 10 },
    { name: 'documents', maxCount: 2 },
]);

const handleNewsUpload = (req, res, next) => {
    uploadNewsFiles(req, res, (err) => {
        if (!err) return next();
        console.error('upload error:', err);
        const message =
            err.code === 'LIMIT_FILE_SIZE'
                ? 'Файл слишком большой (максимум 10 МБ)'
                : err.message || 'Ошибка загрузки файла';
        return res.status(400).json({ message });
    });
};

// Публичный список
router.get('/published', newsController.getPublishedNews);

// Админские маршруты (до /:id, чтобы не перехватывались параметром)
router.get('/admin/all', verifyToken, newsController.getAllNews);
router.get('/admin/item/:id', verifyToken, newsController.getNewsByIdAdmin);

router.post('/admin/create',
    verifyToken,
    handleNewsUpload,
    ...newsBodyValidators,
    validateNewsBody,
    newsController.createNews
);

router.put('/admin/update/:id',
    verifyToken,
    handleNewsUpload,
    ...newsBodyValidators,
    validateNewsBody,
    newsController.updateNews
);

router.delete('/admin/delete/:id', verifyToken, newsController.deleteNews);
router.delete('/admin/file/:id', verifyToken, newsController.deleteFile);

// Публичная карточка (только опубликованные) — в конце
router.get('/:id', newsController.getNewsById);

module.exports = router;
