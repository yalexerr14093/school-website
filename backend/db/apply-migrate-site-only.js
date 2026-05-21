/**
 * Выполняет db/migrate-site-only.sql — в public остаются только users, news, files.
 */
const fs = require('fs');
const path = require('path');
const pool = require('../config/database');

async function main() {
    const sqlPath = path.join(__dirname, 'migrate-site-only.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    await pool.query(sql);
    console.log('Миграция migrate-site-only.sql выполнена.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exitCode = 1;
    })
    .finally(() => pool.end());
