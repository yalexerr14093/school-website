const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const { generateToken, generateRefreshToken } = require('../middleware/auth');

const login = async (req, res) => {
    try {
        const { username, password, rememberMe } = req.body;

        const result = await pool.query(
            `
            SELECT u.id,
                   u.username,
                   u.password_hash,
                   u.email,
                   u.full_name,
                   u.is_active,
                   COALESCE(
                       json_agg(
                           json_build_object('id', r.id, 'code', r.code, 'name', r.name)
                           ORDER BY r.id
                       ) FILTER (WHERE r.id IS NOT NULL),
                       '[]'::json
                   ) AS roles
            FROM users u
            LEFT JOIN user_roles ur ON ur.user_id = u.id
            LEFT JOIN roles r ON r.id = ur.role_id
            WHERE u.username = $1
            GROUP BY u.id
            `,
            [username]
        );

        const user = result.rows[0];

        if (!user) {
            return res.status(401).json({ message: 'Неверный логин или пароль' });
        }

        if (user.is_active === false) {
            return res.status(403).json({ message: 'Учётная запись отключена' });
        }

        const validPassword = await bcrypt.compare(password, user.password_hash);
        
        if (!validPassword) {
            return res.status(401).json({ message: 'Неверный логин или пароль' });
        }

        // Генерируем токены (refresh всегда — для бесшовного продления access без «Запомнить меня»)
        const token = generateToken(user.id);
        const refreshToken = generateRefreshToken(user.id, !!rememberMe);

        res.json({
            token,
            refreshToken,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                full_name: user.full_name,
                roles: user.roles,
            },
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
};

const refresh = async (req, res) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            return res.status(401).json({ message: 'Токен не предоставлен' });
        }

        // Верифицируем refresh token
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        
        // Проверяем, что пользователь все еще существует
        const result = await pool.query(
            'SELECT id, username, is_active FROM users WHERE id = $1',
            [decoded.id]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ message: 'Пользователь не найден' });
        }

        if (result.rows[0].is_active === false) {
            return res.status(403).json({ message: 'Учётная запись отключена' });
        }

        // Генерируем новый токен
        const newToken = generateToken(decoded.id);

        res.json({ token: newToken });
    } catch (error) {
        res.status(401).json({ message: 'Недействительный refresh токен' });
    }
};

module.exports = {
    login,
    refresh
};