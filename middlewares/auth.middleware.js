const { verifyToken } = require('../utils/jwt');
const User = require('../models/user.model');
const mongoose = require('mongoose');

const authenticateToken = async (req, res, next) => {
    try {
        if (req.method === 'OPTIONS') {
            return next();
        }
        
        let token = req.cookies.auth_token;

        // Если нет cookie, проверяем Authorization header (для PWA и мобильных приложений)
        if (!token) {
            const authHeader = req.headers.authorization;
            if (authHeader && authHeader.startsWith('Bearer ')) {
                token = authHeader.substring(7);
            }
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                data: {
                    message: 'Access token required'
                }
            });
        }

        const decoded = verifyToken(token);
        
        // Проверяем валидность ObjectId
        if (!mongoose.Types.ObjectId.isValid(decoded.userId)) {
            return res.status(401).json({
                success: false,
                data: {
                    message: 'Invalid user ID format'
                }
            });
        }
        
        const user = await User.findById(decoded.userId);

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                data: {
                    message: 'Invalid or inactive user'
                }
            });
        }

        req.user = user;
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            data: {
                message: 'Invalid token'
            }
        });
    }
};

module.exports = {
    authenticateToken
}; 