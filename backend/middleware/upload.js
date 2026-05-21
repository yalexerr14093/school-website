const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Создаём папки для загрузок, если их нет
const createFolders = () => {
    const folders = ['uploads/photos', 'uploads/documents'];
    folders.forEach(folder => {
        if (!fs.existsSync(folder)) {
            fs.mkdirSync(folder, { recursive: true });
            console.log(`✅ Создана папка: ${folder}`);
        }
    });
};
createFolders();

// Настройка хранилища
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname === 'photos') {
            cb(null, 'uploads/photos/');
        } else if (file.fieldname === 'documents') {
            cb(null, 'uploads/documents/');
        } else {
            cb(new Error('Неизвестное поле'), false);
        }
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        const prefix = file.fieldname === 'photos' ? 'photo' : 'doc';
        const filename = prefix + '-' + uniqueSuffix + ext;
        console.log(`📁 Сохраняем файл: ${filename}`);
        cb(null, filename);
    }
});

// Фильтр файлов
const fileFilter = (req, file, cb) => {
    console.log(`🔍 Проверка файла: ${file.fieldname}, ${file.originalname}, ${file.mimetype}`);
    if (file.fieldname === 'photos') {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Только изображения разрешены для фото'), false);
        }
    } else if (file.fieldname === 'documents') {
        const allowedTypes = [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Только PDF и Word документы разрешены'), false);
        }
    } else {
        cb(new Error('Неизвестное поле'), false);
    }
};

// Лимиты размера (10 MB)
const limits = {
    fileSize: 10 * 1024 * 1024 // 10 MB
};

const upload = multer({ storage, fileFilter, limits });

module.exports = upload;