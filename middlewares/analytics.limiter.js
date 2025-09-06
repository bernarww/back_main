const rateLimit = require('express-rate-limit');

const analyticsLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 минута
    max: 10, // максимум 10 запросов в минуту (ужесточаем)
    message: { 
        success: false, 
        data: {
            message: 'You have exceeded the rate limit for analytics',
            limit: 10,
            window: '1 minute'
        }
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: false,
    skipFailedRequests: false
});

module.exports = analyticsLimiter; 