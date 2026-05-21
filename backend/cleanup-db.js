/**
 * Служебная очистка данных (не структуры схемы).
 *
 * 1) Удаляет строки в `files` без существующей новости.
 * 2) Удаляет файлы на диске в uploads/*, которых нет в таблице `files`.
 *
 * Чтобы убрать из БД все таблицы/представления вне сайта, выполните:
 *   npm run db:migrate-site-only
 *
 * Опционально — только пользователи, кроме admin:
 *   node cleanup-db.js --remove-non-admin-users
 *
 * Запуск: npm run db:cleanup
 */
const path = require('path');
const fsp = require('fs').promises;
const pool = require('./config/database');

const APP_TABLES = new Set([
    'users',
    'news',
    'files',
    'roles',
    'user_roles',
    'news_categories',
    'news_category_assignments',
    'staff_members',
    'audit_log',
]);

async function listExtraPublicTables() {
    const { rows } = await pool.query(`
        SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename
    `);
    return rows.map((r) => r.tablename).filter((t) => !APP_TABLES.has(t));
}

async function deleteOrphanFileRows(client) {
    const res = await client.query(`
        DELETE FROM files f
        WHERE NOT EXISTS (SELECT 1 FROM news n WHERE n.id = f.news_id)
    `);
    return res.rowCount;
}

async function deleteOrphanDiskFiles() {
    const { rows } = await pool.query(`SELECT filepath FROM files`);
    const inDb = new Set(rows.map((r) => r.filepath.replace(/\\/g, '/')));

    let removed = 0;
    for (const sub of ['uploads/photos', 'uploads/documents']) {
        const dir = path.join(__dirname, sub);
        let names;
        try {
            names = await fsp.readdir(dir);
        } catch {
            continue;
        }
        for (const name of names) {
            const rel = path.posix.join(sub.replace(/\\/g, '/'), name);
            if (!inDb.has(rel)) {
                await fsp.unlink(path.join(dir, name)).catch(() => {});
                removed += 1;
                console.log('  файл (нет в БД):', rel);
            }
        }
    }
    return removed;
}

async function removeNonAdminUsers(client) {
    const res = await client.query(`
        DELETE FROM users
        WHERE LOWER(username) <> LOWER('admin')
    `);
    return res.rowCount;
}

async function main() {
    const removeUsers = process.argv.includes('--remove-non-admin-users');

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const orphanRows = await deleteOrphanFileRows(client);
        console.log('Удалено «сиротских» строк в files:', orphanRows);

        if (removeUsers) {
            const u = await removeNonAdminUsers(client);
            console.log('Удалено пользователей (не admin):', u);
        }

        await client.query('COMMIT');
    } catch (e) {
        await client.query('ROLLBACK');
        console.error(e);
        process.exitCode = 1;
        return;
    } finally {
        client.release();
    }

    const diskRemoved = await deleteOrphanDiskFiles();
    console.log('Удалено лишних файлов на диске:', diskRemoved);

    const extras = await listExtraPublicTables();
    if (extras.length) {
        console.log('В public остались лишние таблицы — выполните: npm run db:migrate-site-only');
        console.log('  →', extras.join(', '));
    }

    console.log('Готово.');
}

main().finally(() => pool.end());
