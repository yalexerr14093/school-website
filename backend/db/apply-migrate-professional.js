/**
 * Применяет migrations/003_professional_schema.sql
 */
const fs = require('fs');
const path = require('path');
const pool = require('../config/database');

async function main() {
    const sqlPath = path.join(__dirname, 'migrations', '003_professional_schema.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    await pool.query(sql);
    console.log('Миграция 003_professional_schema.sql применена.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exitCode = 1;
    })
    .finally(() => pool.end());
