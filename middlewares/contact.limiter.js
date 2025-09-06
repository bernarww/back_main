const rateLimit = require('express-rate-limit');

/**
 * Rate limiter для contact form
 * Ограничивает до 5 запросов за 15 минут с одного IP
 */
const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 минут
    max: 5, // максимум 5 запросов за window
    message: {
        success: false,
        message: 'Too many contact form submissions. Please try again later.',
        details: 'Rate limit: 5 requests per 15 minutes'
    },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    skipSuccessfulRequests: false, // Не пропускать успешные запросы
    skipFailedRequests: false, // Не пропускать неудачные запросы
    handler: (req, res) => {
        console.log(`🚫 Contact form rate limit exceeded for IP: ${req.ip}`);
        res.status(429).json({
            success: false,
            message: 'Too many contact form submissions. Please try again later.',
            details: 'Rate limit: 5 requests per 15 minutes'
        });
    }
});

module.exports = contactLimiter;
