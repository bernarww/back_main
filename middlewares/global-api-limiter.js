const rateLimit = require('express-rate-limit');

// Глобальный rate limiter для всех API endpoints
const globalApiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 минут
    max: 100, // максимум 100 запросов в 15 минут с одного IP
    message: { 
        success: false, 
        data: {
            message: 'Too many API requests, please try again later',
            limit: 100,
            window: '15 minutes'
        }
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: false,
    skipFailedRequests: false,
    // Исключаем фронтенд endpoints из глобального лимита
    skip: (req) => {
        // ВАЖНО: middleware применяется к /api/, поэтому req.path не содержит /api/
        
        // Пропускаем авторизацию и профиль (фронтенд)
        if (req.path.startsWith('/auth/')) {
            return true;
        }
        // Пропускаем получение данных (фронтенд читает) - ЭТО КЛЮЧЕВОЕ ИСПРАВЛЕНИЕ!
        if (req.method === 'GET' && req.path.startsWith('/data/')) {
            return true;
        }
        // Пропускаем получение серверов (фронтенд читает)
        if (req.method === 'GET' && req.path.startsWith('/servers/')) {
            return true;
        }
        // Пропускаем получение версий
        if (req.method === 'GET' && req.path.startsWith('/versions/')) {
            return true;
        }
        // Пропускаем получение статистики скачиваний (админ)
        if (req.method === 'GET' && req.path.startsWith('/downloads/')) {
            return true;
        }
        return false;
    },
    // Логирование превышения лимита
    handler: (req, res) => {
        console.log('🚫 Global API rate limit exceeded for IP:', req.ip);
        console.log('📊 Request details:', {
            ip: req.ip,
            method: req.method,
            path: req.path,
            userAgent: req.headers['user-agent']
        });
        res.status(429).json({
            success: false,
            data: {
                message: 'Too many API requests, please try again later',
                limit: 100,
                window: '15 minutes'
            }
        });
    }
});

module.exports = globalApiLimiter;
