const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const axios = require('axios');
require('dotenv').config();

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5174',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));

// Rate limiting
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window
  message: {
    success: false,
    message: 'Too many contact form submissions. Please try again later.'
  }
});

// Validation middleware
const validateContactForm = [
  body('first_name')
    .trim()
    .isLength({ min: 1, max: 255 })
    .withMessage('First name is required and must be less than 255 characters')
    .escape(),
  body('last_name')
    .trim()
    .isLength({ min: 1, max: 255 })
    .withMessage('Last name is required and must be less than 255 characters')
    .escape(),
  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('company')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('Company name must be less than 255 characters')
    .escape(),
  body('interested_plan')
    .isIn(['Free', 'Starter', 'Professional', 'Enterprise'])
    .withMessage('Invalid plan selection'),
  body('message')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Message is required and must be less than 2000 characters')
    .escape(),
  body('turnstile_token')
    .notEmpty()
    .withMessage('Security verification is required')
];

// Turnstile verification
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
      }]
    });
    
    return response.data.success || false;
  } catch (error) {
    console.error('Turnstile verification error:', error);
    return false;
  }
}

// Telegram integration
async function sendToTelegram(data) {
  try {
    let message = "🔔 New Contact Form Submission\n\n";
    message += `👤 Name: ${data.first_name} ${data.last_name}\n`;
    message += `📧 Email: ${data.email}\n`;
    
    if (data.company) {
      message += `🏢 Company: ${data.company}\n`;
    }
    
    message += `📋 Interested Plan: ${data.interested_plan}\n`;
    message += `💬 Message: ${data.message}\n`;
    message += "✅ Verified with Turnstile";

    const response = await axios.post(
      `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        chat_id: process.env.TELEGRAM_CHAT_ID,
        text: message,
        parse_mode: 'HTML'
      }
    );

    return response.status === 200;
  } catch (error) {
    console.error('Telegram send error:', error);
    return false;
  }
}

// Contact form endpoint
app.post('/api/contact', contactLimiter, validateContactForm, async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.mapped()
      });
    }

    const { first_name, last_name, email, company, interested_plan, message, turnstile_token } = req.body;

    // Verify Turnstile
    const isValidTurnstile = await verifyTurnstile(turnstile_token, req.ip);
    if (!isValidTurnstile) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: {
          turnstile_token: ['Security verification failed']
        }
      });
    }

    // Send to Telegram
    const telegramSent = await sendToTelegram({
      first_name,
      last_name,
      email,
      company,
      interested_plan,
      message
    });

    if (!telegramSent) {
      return res.status(500).json({
        success: false,
        message: 'Failed to send message. Please try again.'
      });
    }

    res.json({
      success: true,
      message: 'Message sent successfully'
    });

  } catch (error) {
    console.error('Contact form error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Contact endpoint: http://localhost:${PORT}/api/contact`);
});

module.exports = app;