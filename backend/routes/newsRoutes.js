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

const newsBodyValidators = [
    body('title').trim().notEmpty().withMessage('Заголовок обязателен'),
    body('content').trim().notEmpty().withMessage('Текст новости обязателен')
];

// Публичный список
router.get('/published', newsController.getPublishedNews);

// Админские маршруты (до /:id, чтобы не перехватывались параметром)
router.get('/admin/all', verifyToken, newsController.getAllNews);
router.get('/admin/item/:id', verifyToken, newsController.getNewsByIdAdmin);

router.post('/admin/create',
    verifyToken,
    upload.fields([
        { name: 'photos', maxCount: 10 },
        { name: 'documents', maxCount: 2 }
    ]),
    ...newsBodyValidators,
    validateNewsBody,
    newsController.createNews
);

router.put('/admin/update/:id',
    verifyToken,
    upload.fields([
        { name: 'photos', maxCount: 10 },
        { name: 'documents', maxCount: 2 }
    ]),
    ...newsBodyValidators,
    validateNewsBody,
    newsController.updateNews
);

router.delete('/admin/delete/:id', verifyToken, newsController.deleteNews);
router.delete('/admin/file/:id', verifyToken, newsController.deleteFile);

// Публичная карточка (только опубликованные) — в конце
router.get('/:id', newsController.getNewsById);

module.exports = router;
