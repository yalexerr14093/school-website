const jwt = require('jsonwebtoken');
require('dotenv').config();

const generateToken = (userId) => {
    return jwt.sign(
        { id: userId }, 
        process.env.JWT_SECRET, 
        { expiresIn: '15m' } // Короткий срок для основного токена
    );
};

/**
 * Refresh всегда выдаётся, иначе access (15m) истекает и клиент не может обновить сессию.
 * «Запомнить меня» — только более долгий срок refresh.
 */
const generateRefreshToken = (userId, rememberMe) => {
    const expiresIn = rememberMe ? '7d' : '24h';
    return jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET, { expiresIn });
};

const verifyToken = (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ message: 'Токен не предоставлен' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.id;
        next();
    } catch (error) {
        return res.status(401).json({ message: 'Недействительный токен' });
    }
};

const verifyRefreshToken = (token) => {
    try {
        return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    } catch (error) {
        return null;
    }
};

module.exports = {
    generateToken,
    generateRefreshToken,
    verifyToken,
    verifyRefreshToken
};