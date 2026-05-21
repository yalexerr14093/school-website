/**
 * Удаляет все новости и прикреплённые файлы, затем добавляет 5 демонстрационных новостей с обложками.
 *
 * Ожидается схема после `npm run db:migrate-professional`.
 * Фото копируются из frontend/src/assets в backend/uploads/photos.
 *
 * Запуск из папки backend: npm run seed
 */
const fsp = require('fs').promises;
const path = require('path');
const pool = require('./config/database');

const UPLOADS_PHOTOS = path.join(__dirname, 'uploads', 'photos');
const UPLOADS_DOCS = path.join(__dirname, 'uploads', 'documents');
const ASSETS_DIR = path.join(__dirname, '..', 'frontend', 'src', 'assets');

const MIME_BY_EXT = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.jfif': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
};

/** По одному изображению на каждую демо-новость */
const SEED_COVER_FILES = [
    'school.jfif',
    'main.jpg',
    'teacher1.jpg',
    'teacher2.jpg',
    'teacher3.jpg',
];

const NEWS_ITEMS = [
    {
        title: 'Торжественная линейка 1 сентября: добро пожаловать в новый учебный год!',
        content: `1 сентября во дворе школы прошла традиционная торжественная линейка. Ученики 1–11 классов, учителя и гости собрались, чтобы отметить начало учебного года.

Директор поздравила школьное сообщество с праздником знаний и пожелала учащимся любознательности, настойчивости и взаимной поддержки. Особенно тёпло встретили первоклассников: для них прозвенел «первый звонок».

После официальной части классные руководители провели организационные собрания. Желаем всем успешного старта и яркого учебного года!`,
        daysAgo: 3,
    },
    {
        title: 'Наши одиннадцатиклассники — призёры муниципального этапа олимпиады по информатике',
        content: `Подведены итоги муниципального тура всероссийской олимпиады школьников по информатике. Команда 11 «А» показала отличный результат: два призёра второй степени и один дипломант третьей степени.

Ребята готовились на факультативе «Алгоритмы и программирование». Жюри отметило чёткость решений и аккуратность кода.

Поздравляем участников и наставников! Следующий этап — региональный тур.`,
        daysAgo: 7,
    },
    {
        title: 'Школьная библиотека приглашает на «Неделю детской и юношеской книги»',
        content: `В библиотеке школы пройдёт тематическая неделя: выставка новинок детской литературы, викторина «Узнай книгу по цитате» и встреча с приглашённым гостем (по предварительной записи).

Ученикам 5–8 классов рекомендуем заглянуть на полку «Что почитать перед сном». Для старшеклассников подготовлен обзор нон-фикшена о науке и путешествиях.

Запись на мероприятия — у библиотекаря в большой перемене.`,
        daysAgo: 12,
    },
    {
        title: 'Спортивный фестиваль «Здоровье»: баскетболистки 9 «Б» заняли первое место',
        content: `На базе спорткомплекса района прошёл школьный фестиваль по баскетболу среди девушек. Наша сборная выиграла все матчи группового этапа и в финале одержала победу со счётом 42:36.

Тренер отметила слаженную защиту и точные передачи капитана команды. Грамоты и кубок выставлены в актовом зале.

Спасибо родителям за поддержку!`,
        daysAgo: 18,
    },
    {
        title: 'Собрание для родителей учеников 9-х классов: подготовка к ОГЭ',
        content: `Приглашаем родителей и законных представителей на информационную встречу с завучем по учебной части.

На повестке: календарь государственной итоговой аттестации, форматы экзаменов в текущем году, психологическая поддержка в период подготовки и ответы на вопросы.

Точные дата и время будут сообщены через электронный дневник и объявление на сайте не позднее чем за неделю до события.`,
        daysAgo: 24,
    },
];

function buildExcerpt(text, maxLen = 280) {
    if (!text) return '';
    const t = String(text).trim();
    return t.length <= maxLen ? t : `${t.slice(0, maxLen)}…`;
}

async function emptyUploadDirs() {
    for (const dir of [UPLOADS_PHOTOS, UPLOADS_DOCS]) {
        await fsp.mkdir(dir, { recursive: true });
        const names = await fsp.readdir(dir);
        for (const name of names) {
            await fsp.unlink(path.join(dir, name)).catch(() => {});
        }
    }
}

async function removeAllNewsAndFiles(client) {
    const { rows } = await client.query('SELECT filepath FROM files');
    for (const row of rows) {
        const abs = path.isAbsolute(row.filepath)
            ? row.filepath
            : path.join(__dirname, row.filepath.replace(/\//g, path.sep));
        await fsp.unlink(abs).catch(() => {});
    }
    await client.query('DELETE FROM news');
}

async function attachCoverPhoto(client, newsId, itemIndex, authorId) {
    const assetName = SEED_COVER_FILES[itemIndex % SEED_COVER_FILES.length];
    const srcPath = path.join(ASSETS_DIR, assetName);
    try {
        await fsp.access(srcPath);
    } catch {
        console.warn(`  ⚠ Фото не найдено: ${srcPath}`);
        return;
    }

    const ext = path.extname(assetName).toLowerCase();
    const filename = `seed-news-${newsId}${ext}`;
    const destPath = path.join(UPLOADS_PHOTOS, filename);
    await fsp.copyFile(srcPath, destPath);

    const filepath = path.posix.join('uploads', 'photos', filename);
    const mimetype = MIME_BY_EXT[ext] || 'image/jpeg';

    await client.query(
        `INSERT INTO files (news_id, filename, filepath, mimetype, file_type, is_cover, uploaded_by)
         VALUES ($1, $2, $3, $4, 'photo', true, $5)`,
        [newsId, filename, filepath, mimetype, authorId]
    );
}

async function seedDatabase() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await removeAllNewsAndFiles(client);
        await emptyUploadDirs();

        const adminRes = await client.query(`
            SELECT u.id
            FROM users u
            JOIN user_roles ur ON ur.user_id = u.id
            JOIN roles r ON r.id = ur.role_id
            WHERE r.code = 'admin'
            ORDER BY u.id
            LIMIT 1
        `);
        const authorId = adminRes.rows[0]?.id ?? null;

        const catRes = await client.query(`SELECT id FROM news_categories WHERE slug = 'general' LIMIT 1`);
        const generalCategoryId = catRes.rows[0]?.id ?? null;

        const now = Date.now();
        let slugCounter = 0;
        for (let i = 0; i < NEWS_ITEMS.length; i += 1) {
            const item = NEWS_ITEMS[i];
            const createdAt = new Date(now - item.daysAgo * 24 * 60 * 60 * 1000);
            const excerpt = buildExcerpt(item.content);
            slugCounter += 1;
            const tempSlug = `seed-${now}-${slugCounter}`;

            const newsRes = await client.query(
                `INSERT INTO news (title, content, status, created_at, author_id, excerpt, published_at, slug)
                 VALUES ($1, $2, 'published', $3, $4, $5, $6, $7)
                 RETURNING id`,
                [item.title, item.content, createdAt, authorId, excerpt, createdAt, tempSlug]
            );
            const newsId = newsRes.rows[0].id;
            await client.query(`UPDATE news SET slug = $1 WHERE id = $2`, [`news-${newsId}`, newsId]);

            if (generalCategoryId) {
                await client.query(
                    `INSERT INTO news_category_assignments (news_id, category_id) VALUES ($1, $2)
                     ON CONFLICT (news_id, category_id) DO NOTHING`,
                    [newsId, generalCategoryId]
                );
            }

            await attachCoverPhoto(client, newsId, i, authorId);
            console.log(`✓ ${item.title.slice(0, 60)}…`);
        }

        await client.query('COMMIT');
        console.log(
            `\nГотово: ${NEWS_ITEMS.length} новостей с обложками. Статика: http://localhost:5000/uploads/photos/`
        );
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Ошибка seed:', error.message);
        process.exitCode = 1;
    } finally {
        client.release();
        await pool.end();
    }
}

seedDatabase();
