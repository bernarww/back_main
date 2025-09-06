const rateLimit = require('express-rate-limit');

const adminLoginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 минут
    max: 5, // максимум 5 попыток
    message: {
        success: false,
        data: {
            message: 'Too many login attempts. Please try again in 15 minutes.'
        }
    },
    standardHeaders: true,
    legacyHeaders: false,
});

module.exports = {
    adminLoginLimiter
}; 