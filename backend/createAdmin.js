const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME
});

async function createAdmin() {
    try {
        const username = 'admin';
        const password = 'admin123';
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(password, salt);
        
        // Удалим старого admin, если есть
        await pool.query('DELETE FROM users WHERE username = $1', [username]);
        
        // Вставим нового
        const ins = await pool.query(
            'INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id',
            [username, hash]
        );
        const userId = ins.rows[0].id;
        try {
            await pool.query(
                `INSERT INTO user_roles (user_id, role_id)
                 SELECT $1, r.id FROM public.roles r WHERE r.code = 'admin'
                 ON CONFLICT DO NOTHING`,
                [userId]
            );
        } catch (e) {
            console.warn(
                'Роль admin не назначена (нужна миграция: npm run db:migrate-professional):',
                e.message
            );
        }

        console.log('Admin created successfully with hash:', hash);
    } catch (err) {
        console.error(err);
    } finally {
        await pool.end();
    }
}

createAdmin();