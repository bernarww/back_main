const rateLimit = require('express-rate-limit');

// Rate limiter для OAuth авторизации
const oauthAuthLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 минут
    max: 10, // максимум 10 попыток
    message: {
        success: false,
        data: {
            message: 'Too many OAuth attempts. Please try again in 15 minutes.'
        }
    },
    standardHeaders: true,
    legacyHeaders: false,
    // Пропускаем успешные запросы
    skipSuccessfulRequests: true,
    // Логирование превышения лимита
    handler: (req, res) => {
        console.log('🚫 OAuth rate limit exceeded for IP:', req.ip);
        console.log('📊 Request details:', {
            ip: req.ip,
            method: req.method,
            path: req.path,
            userAgent: req.headers['user-agent']
        });
        res.status(429).json({
            success: false,
            data: {
                message: 'Too many OAuth attempts. Please try again in 15 minutes.'
            }
        });
    }
});

// Rate limiter для OAuth callback
const oauthCallbackLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 минут
    max: 20, // максимум 20 попыток
    message: {
        success: false,
        data: {
            message: 'Too many OAuth callback attempts. Please try again in 15 minutes.'
        }
    },
    standardHeaders: true,
    legacyHeaders: false,
    // Пропускаем успешные запросы
    skipSuccessfulRequests: true,
    // Логирование превышения лимита
    handler: (req, res) => {
        console.log('🚫 OAuth callback rate limit exceeded for IP:', req.ip);
        console.log('📊 Request details:', {
            ip: req.ip,
            method: req.method,
            path: req.path,
            userAgent: req.headers['user-agent']
        });
        res.status(429).json({
            success: false,
            data: {
                message: 'Too many OAuth callback attempts. Please try again in 15 minutes.'
            }
        });
    }
});

module.exports = {
    oauthAuthLimiter,
    oauthCallbackLimiter
};
