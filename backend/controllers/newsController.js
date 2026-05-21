const path = require('path');
const pool = require('../config/database');
const fs = require('fs').promises;

/** Путь для хранения в БД и для URL (всегда с /) */
const relativeUploadPath = (file) => {
    const subdir = file.fieldname === 'photos' ? 'photos' : 'documents';
    return path.posix.join('uploads', subdir, file.filename);
};

const absoluteUploadPath = (storedPath) => {
    if (path.isAbsolute(storedPath)) {
        return storedPath;
    }
    return path.join(__dirname, '..', storedPath);
};

/** Фрагмент SELECT: автор, файлы, категории (без GROUP BY). */
const NEWS_RELATIONS_SQL = `
  (SELECT jsonb_build_object(
      'id', u.id, 'username', u.username, 'full_name', u.full_name, 'email', u.email
    ) FROM users u WHERE u.id = n.author_id) AS author,
  (SELECT COALESCE(json_agg(
      jsonb_build_object(
        'id', f.id,
        'filename', f.filename,
        'filepath', f.filepath,
        'mimetype', f.mimetype,
        'file_type', f.file_type,
        'is_cover', f.is_cover
      ) ORDER BY f.id
    ), '[]'::json)
   FROM files f WHERE f.news_id = n.id) AS files,
  (SELECT COALESCE(json_agg(
      jsonb_build_object('id', c.id, 'name', c.name, 'slug', c.slug)
      ORDER BY c.sort_order, c.id
    ), '[]'::json)
   FROM news_category_assignments nca
   JOIN news_categories c ON c.id = nca.category_id
   WHERE nca.news_id = n.id) AS categories
`;

function buildExcerpt(text, maxLen = 280) {
    if (!text) return '';
    const t = String(text).trim();
    return t.length <= maxLen ? t : `${t.slice(0, maxLen)}…`;
}

async function insertAudit(client, { userId, action, entityType, entityId, payload, req }) {
    try {
        await client.query(
            `INSERT INTO audit_log (user_id, action, entity_type, entity_id, payload, ip_address, user_agent)
             VALUES ($1, $2, $3, $4, $5::jsonb, CAST(NULLIF($6, '') AS INET), $7)`,
            [
                userId || null,
                action,
                entityType,
                entityId ?? null,
                payload ? JSON.stringify(payload) : null,
                req?.ip || req?.connection?.remoteAddress || '',
                req?.get?.('user-agent') || null,
            ]
        );
    } catch (e) {
        console.warn('audit_log insert skipped:', e.message);
    }
}

async function assignDefaultNewsCategory(client, newsId) {
    const cat = await client.query(`SELECT id FROM news_categories WHERE slug = 'general' LIMIT 1`);
    if (cat.rows[0]) {
        await client.query(
            `INSERT INTO news_category_assignments (news_id, category_id) VALUES ($1, $2)
             ON CONFLICT (news_id, category_id) DO NOTHING`,
            [newsId, cat.rows[0].id]
        );
    }
}

const getPublishedNews = async (req, res) => {
    try {
        const result = await pool.query(
            `
            SELECT n.*, ${NEWS_RELATIONS_SQL}
            FROM news n
            WHERE n.status = 'published'
            ORDER BY n.created_at DESC
        `
        );
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка при получении новостей' });
    }
};

const getNewsById = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `
            SELECT n.*, ${NEWS_RELATIONS_SQL}
            FROM news n
            WHERE n.id = $1 AND n.status = 'published'
        `,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Новость не найдена' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка при получении новости' });
    }
};

const getNewsByIdAdmin = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `
            SELECT n.*, ${NEWS_RELATIONS_SQL}
            FROM news n
            WHERE n.id = $1
        `,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Новость не найдена' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка при получении новости' });
    }
};

const getAllNews = async (req, res) => {
    try {
        const result = await pool.query(
            `
            SELECT n.*, ${NEWS_RELATIONS_SQL}
            FROM news n
            ORDER BY n.created_at DESC
        `
        );

        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка при получении новостей' });
    }
};

const createNews = async (req, res) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const { title, content, status, coverIndex } = req.body;
        const userId = req.userId;
        const excerpt = buildExcerpt(content);
        const st = status || 'draft';
        const publishedAt = st === 'published' ? new Date() : null;

        const newsResult = await client.query(
            `INSERT INTO news (title, content, status, author_id, excerpt, published_at)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [title, content, st, userId || null, excerpt, publishedAt]
        );

        const news = newsResult.rows[0];
        const newsId = news.id;

        await client.query(`UPDATE news SET slug = $1 WHERE id = $2`, [`news-${newsId}`, newsId]);
        await assignDefaultNewsCategory(client, newsId);

        const photoIds = [];

        if (req.files) {
            if (req.files.photos) {
                for (const file of req.files.photos) {
                    const result = await client.query(
                        `INSERT INTO files (news_id, filename, filepath, mimetype, file_type, is_cover, uploaded_by)
                         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
                        [
                            newsId,
                            file.filename,
                            relativeUploadPath(file),
                            file.mimetype,
                            'photo',
                            false,
                            userId || null,
                        ]
                    );
                    photoIds.push(result.rows[0].id);
                }
            }
            if (req.files.documents) {
                for (const file of req.files.documents) {
                    await client.query(
                        `INSERT INTO files (news_id, filename, filepath, mimetype, file_type, uploaded_by)
                         VALUES ($1, $2, $3, $4, $5, $6)`,
                        [
                            newsId,
                            file.filename,
                            relativeUploadPath(file),
                            file.mimetype,
                            'document',
                            userId || null,
                        ]
                    );
                }
            }
        }

        if (coverIndex !== undefined && photoIds[coverIndex]) {
            await client.query(`UPDATE files SET is_cover = true WHERE id = $1`, [photoIds[coverIndex]]);
        }

        await insertAudit(client, {
            userId,
            action: 'create',
            entityType: 'news',
            entityId: newsId,
            payload: { title, status: st },
            req,
        });

        await client.query('COMMIT');

        const result = await pool.query(
            `
            SELECT n.*, ${NEWS_RELATIONS_SQL}
            FROM news n
            WHERE n.id = $1
        `,
            [newsId]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error(error);
        res.status(500).json({ message: 'Ошибка при создании новости' });
    } finally {
        client.release();
    }
};

const updateNews = async (req, res) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const { id } = req.params;
        const { title, content, status, coverIndex } = req.body;
        const userId = req.userId;
        const excerpt = buildExcerpt(content);

        let st = status;
        if (st !== 'draft' && st !== 'published') {
            const cur = await client.query(`SELECT status FROM news WHERE id = $1`, [id]);
            if (cur.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({ message: 'Новость не найдена' });
            }
            st = cur.rows[0].status;
        }

        const upd = await client.query(
            `UPDATE news
             SET title = $1,
                 content = $2,
                 status = $3,
                 excerpt = $4,
                 updated_at = CURRENT_TIMESTAMP,
                 published_at = CASE
                     WHEN $3 = 'published' THEN COALESCE(published_at, CURRENT_TIMESTAMP)
                     ELSE published_at
                 END
             WHERE id = $5`,
            [title, content, st, excerpt, id]
        );

        if (upd.rowCount === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'Новость не найдена' });
        }

        await client.query(`UPDATE files SET is_cover = false WHERE news_id = $1`, [id]);

        const photoIds = [];

        if (req.files) {
            if (req.files.photos) {
                for (const file of req.files.photos) {
                    const result = await client.query(
                        `INSERT INTO files (news_id, filename, filepath, mimetype, file_type, is_cover, uploaded_by)
                         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
                        [
                            id,
                            file.filename,
                            relativeUploadPath(file),
                            file.mimetype,
                            'photo',
                            false,
                            userId || null,
                        ]
                    );
                    photoIds.push(result.rows[0].id);
                }
            }
            if (req.files.documents) {
                for (const file of req.files.documents) {
                    await client.query(
                        `INSERT INTO files (news_id, filename, filepath, mimetype, file_type, uploaded_by)
                         VALUES ($1, $2, $3, $4, $5, $6)`,
                        [id, file.filename, relativeUploadPath(file), file.mimetype, 'document', userId || null]
                    );
                }
            }
        }

        if (coverIndex !== undefined && photoIds[coverIndex]) {
            await client.query(`UPDATE files SET is_cover = true WHERE id = $1`, [photoIds[coverIndex]]);
        }

        await insertAudit(client, {
            userId,
            action: 'update',
            entityType: 'news',
            entityId: Number(id),
            payload: { title, status: st },
            req,
        });

        await client.query('COMMIT');

        const result = await pool.query(
            `
            SELECT n.*, ${NEWS_RELATIONS_SQL}
            FROM news n
            WHERE n.id = $1
        `,
            [id]
        );

        res.json(result.rows[0]);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error(error);
        res.status(500).json({ message: 'Ошибка при обновлении новости' });
    } finally {
        client.release();
    }
};

const deleteNews = async (req, res) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const { id } = req.params;
        const userId = req.userId;

        const meta = await client.query(`SELECT title, slug FROM news WHERE id = $1`, [id]);
        if (meta.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'Новость не найдена' });
        }

        const filesResult = await client.query(`SELECT filepath FROM files WHERE news_id = $1`, [id]);

        for (const file of filesResult.rows) {
            try {
                await fs.unlink(absoluteUploadPath(file.filepath));
            } catch (err) {
                console.error('Ошибка при удалении файла:', err);
            }
        }

        await insertAudit(client, {
            userId,
            action: 'delete',
            entityType: 'news',
            entityId: Number(id),
            payload: meta.rows[0],
            req,
        });

        await client.query(`DELETE FROM news WHERE id = $1`, [id]);

        await client.query('COMMIT');

        res.json({ message: 'Новость успешно удалена' });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error(error);
        res.status(500).json({ message: 'Ошибка при удалении новости' });
    } finally {
        client.release();
    }
};

const deleteFile = async (req, res) => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const { id } = req.params;
        const userId = req.userId;

        const fileResult = await client.query(
            `SELECT id, filepath, news_id FROM files WHERE id = $1`,
            [id]
        );

        if (fileResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'Файл не найден' });
        }

        const row = fileResult.rows[0];

        try {
            await fs.unlink(absoluteUploadPath(row.filepath));
        } catch (err) {
            console.error('Ошибка при удалении файла:', err);
        }

        await insertAudit(client, {
            userId,
            action: 'delete',
            entityType: 'file',
            entityId: Number(id),
            payload: { filepath: row.filepath, news_id: row.news_id },
            req,
        });

        await client.query(`DELETE FROM files WHERE id = $1`, [id]);

        await client.query('COMMIT');

        res.json({ message: 'Файл успешно удален' });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error(error);
        res.status(500).json({ message: 'Ошибка при удалении файла' });
    } finally {
        client.release();
    }
};

module.exports = {
    getPublishedNews,
    getNewsById,
    getNewsByIdAdmin,
    getAllNews,
    createNews,
    updateNews,
    deleteNews,
    deleteFile,
};
