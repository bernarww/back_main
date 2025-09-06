const axios = require('axios');
const { contactSchema } = require('../schemas/contact.schema');

/**
 * Верификация Turnstile токена через Cloudflare API
 */
async function verifyTurnstile(token, remoteip) {
    try {
        const response = await axios.post('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            secret: process.env.TURNSTILE_SECRET_KEY,
            response: token,
            remoteip: remoteip
        }, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            transformRequest: [(data) => {
                return Object.keys(data)
                    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(data[key])}`)
                    .join('&');
            }],
            timeout: 10000 // 10 секунд timeout
        });
        
        return response.data.success || false;
    } catch (error) {
        console.error('❌ Turnstile verification error:', error.message);
        return false;
    }
}

/**
 * Отправка сообщения в Telegram
 */
async function sendToTelegram(data, userIP) {
    try {
        let message = "🔔 New Contact Form Submission\n\n";
        message += `👤 Name: ${data.first_name} ${data.last_name}\n`;
        message += `📧 Email: ${data.email}\n`;
        
        if (data.company) {
            message += `🏢 Company: ${data.company}\n`;
        }
        
        message += `📋 Interested Plan: ${data.interested_plan}\n`;
        message += `💬 Message: ${data.message}\n\n`;
        message += `🔒 Verified with Turnstile\n`;
        message += `🌐 IP: ${userIP}\n`;
        message += `⏰ Time: ${new Date().toISOString()}`;

        const response = await axios.post(
            `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
            {
                chat_id: process.env.TELEGRAM_CHAT_ID,
                text: message,
                parse_mode: 'HTML'
            },
            {
                timeout: 10000 // 10 секунд timeout
            }
        );

        return response.status === 200;
    } catch (error) {
        console.error('❌ Telegram send error:', error.message);
        return false;
    }
}

/**
 * Обработка contact form submission
 */
const submitContactForm = async (req, res) => {
    try {
        // Валидация данных с помощью Yup
        const validatedData = await contactSchema.validate(req.body, { 
            abortEarly: false, // Собрать все ошибки
            stripUnknown: true // Удалить неизвестные поля
        });

        const { first_name, last_name, email, company, interested_plan, message, turnstile_token } = validatedData;
        const userIP = req.ip || req.connection.remoteAddress || 'unknown';

        // Проверка Turnstile
        const isValidTurnstile = await verifyTurnstile(turnstile_token, userIP);
        if (!isValidTurnstile) {
            return res.status(400).json({
                success: false,
                message: 'Security verification failed',
                errors: {
                    turnstile_token: 'Security verification failed. Please try again.'
                }
            });
        }

        // Отправка в Telegram
        const telegramSent = await sendToTelegram({
            first_name,
            last_name,
            email,
            company,
            interested_plan,
            message
        }, userIP);

        if (!telegramSent) {
            console.error('❌ Failed to send message to Telegram');
            return res.status(500).json({
                success: false,
                message: 'Failed to send message. Please try again.'
            });
        }

        // Логирование успешного submission
        console.log('✅ Contact form submitted successfully:', {
            email,
            plan: interested_plan,
            ip: userIP,
            timestamp: new Date().toISOString()
        });

        res.json({
            success: true,
            message: 'Message sent successfully'
        });

    } catch (error) {
        // Обработка ошибок валидации Yup
        if (error.name === 'ValidationError') {
            const errors = {};
            error.inner.forEach(err => {
                errors[err.path] = err.message;
            });

            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors
            });
        }

        // Обработка других ошибок
        console.error('❌ Contact form error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};

module.exports = {
    submitContactForm
};
