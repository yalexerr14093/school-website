/**
 * Одноразово: привязать обложки к уже существующим новостям (без удаления новостей).
 * Нужны: PostgreSQL (.env), папка frontend/src/assets с картинками.
 *
 * Скопируйте на другой ПК только:
 *   backend/scripts/attach-news-photos.js
 *   backend/.env
 *   frontend/src/assets/*.jpg (и school.jfif)
 * и запустите из backend:
 *   node scripts/attach-news-photos.js
 */
const fsp = require('fs').promises;
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const pool = new Pool({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
});

const UPLOADS_PHOTOS = path.join(__dirname, '..', 'uploads', 'photos');
const ASSETS_DIR = path.join(__dirname, '..', '..', 'frontend', 'src', 'assets');

const COVER_FILES = ['school.jfif', 'main.jpg', 'teacher1.jpg', 'teacher2.jpg', 'teacher3.jpg'];
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.jfif': 'image/jpeg', '.png': 'image/png' };

async function main() {
    await fsp.mkdir(UPLOADS_PHOTOS, { recursive: true });

    const { rows: newsList } = await pool.query(
        `SELECT id, title FROM news WHERE status = 'published' ORDER BY created_at DESC`
    );
    if (!newsList.length) {
        console.log('Нет опубликованных новостей в БД.');
        return;
    }

    const admin = await pool.query(`
        SELECT u.id FROM users u
        JOIN user_roles ur ON ur.user_id = u.id
        JOIN roles r ON r.id = ur.role_id AND r.code = 'admin'
        ORDER BY u.id LIMIT 1
    `);
    const authorId = admin.rows[0]?.id ?? null;

    let attached = 0;
    for (let i = 0; i < newsList.length; i++) {
        const news = newsList[i];
        const { rows: existing } = await pool.query(
            `SELECT 1 FROM files WHERE news_id = $1 AND file_type = 'photo' LIMIT 1`,
            [news.id]
        );
        if (existing.length) {
            console.log(`Пропуск (уже есть фото): #${news.id} ${news.title.slice(0, 40)}…`);
            continue;
        }

        const assetName = COVER_FILES[i % COVER_FILES.length];
        const src = path.join(ASSETS_DIR, assetName);
        try {
            await fsp.access(src);
        } catch {
            console.warn(`Нет файла ${src} — положите картинки в frontend/src/assets`);
            continue;
        }

        const ext = path.extname(assetName).toLowerCase();
        const filename = `attach-news-${news.id}${ext}`;
        await fsp.copyFile(src, path.join(UPLOADS_PHOTOS, filename));
        const filepath = path.posix.join('uploads', 'photos', filename);

        await pool.query(
            `INSERT INTO files (news_id, filename, filepath, mimetype, file_type, is_cover, uploaded_by)
             VALUES ($1, $2, $3, $4, 'photo', true, $5)`,
            [news.id, filename, filepath, MIME[ext] || 'image/jpeg', authorId]
        );
        attached += 1;
        console.log(`✓ #${news.id}: ${filepath}`);
    }

    console.log(`\nГотово. Добавлено обложек: ${attached}. Проверка: http://localhost:5000/uploads/photos/`);
}

main()
    .catch((e) => {
        console.error(e.message);
        process.exitCode = 1;
    })
    .finally(() => pool.end());
