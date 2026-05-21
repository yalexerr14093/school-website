const pool = require('../config/database');

const listPublic = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id,
                   full_name,
                   position_title,
                   subject,
                   experience_text,
                   education,
                   photo_filepath,
                   sort_order
            FROM staff_members
            WHERE is_published = true
            ORDER BY sort_order ASC, id ASC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Не удалось загрузить педагогический состав' });
    }
};

module.exports = {
    listPublic,
};
