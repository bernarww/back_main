# Express.js Backend Contact Form API Documentation

## Overview
This document provides complete specifications for implementing the `/api/contact` endpoint using Express.js that handles secure contact form submissions with Turnstile captcha verification and Telegram notifications.

## Required Dependencies

### Environment Variables
```env
# Telegram Bot Configuration
TELEGRAM_BOT_TOKEN=your_bot_token_here
TELEGRAM_CHAT_ID=your_chat_id_here

# Cloudflare Turnstile
TURNSTILE_SECRET_KEY=your_turnstile_secret_key_here

# Server Configuration
PORT=3000
NODE_ENV=production
FRONTEND_URL=http://localhost:5174
```

### Required Packages
```bash
npm install express cors helmet express-rate-limit express-validator axios dotenv
```

## API Endpoint Specification

### POST /api/contact

**Content-Type:** `application/json`

**Required Headers:**
- `Content-Type`: application/json
- `Origin`: Frontend URL (for CORS)

**Request Body:**
```json
{
  "first_name": "John",
  "last_name": "Doe",
  "email": "john.doe@example.com",
  "company": "Acme Corp",
  "interested_plan": "pro",
  "message": "I'm interested in your monitoring solution",
  "turnstile_token": "0.abc123def456..."
}
```

**Field Specifications:**

| Field | Type | Required | Max Length | Validation Rules |
|-------|------|----------|------------|------------------|
| `first_name` | string | Yes | 50 | Letters, spaces, hyphens only |
| `last_name` | string | Yes | 50 | Letters, spaces, hyphens only |
| `email` | string | Yes | 100 | Valid email format |
| `company` | string | No | 100 | Alphanumeric, spaces, basic punctuation |
| `interested_plan` | string | Yes | 20 | Must be: 'starter', 'pro', or 'enterprise' |
| `message` | string | No | 1000 | Any printable characters |
| `turnstile_token` | string | Yes | 2048 | Turnstile verification token |

## Security Implementation

### 1. CORS Protection
```javascript
// Express.js CORS Configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5174',
  methods: ['POST'],
  allowedHeaders: ['Content-Type'],
  credentials: true
}));
```

### 2. Rate Limiting
```javascript
// Express.js Rate Limiting
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window per IP
  message: {
    success: false,
    message: 'Too many requests. Please try again later.'
  }
});
```
- **Limit:** 5 requests per 15 minutes per IP
- **Response:** JSON error message
- **Headers:** Standard rate limit headers included

### 3. Input Validation
```javascript
// Express-validator rules
const validateContactForm = [
  body('first_name').trim().isLength({ min: 1, max: 50 }).matches(/^[a-zA-Z\s\-]+$/).escape(),
  body('last_name').trim().isLength({ min: 1, max: 50 }).matches(/^[a-zA-Z\s\-]+$/).escape(),
  body('email').trim().isEmail().normalizeEmail().isLength({ max: 100 }),
  body('company').optional().trim().isLength({ max: 100 }).escape(),
  body('interested_plan').isIn(['starter', 'pro', 'enterprise']),
  body('message').optional().trim().isLength({ max: 1000 }).escape(),
  body('turnstile_token').notEmpty().isLength({ max: 2048 })
];
```

### 4. Turnstile Verification

**Verification Endpoint:** `https://challenges.cloudflare.com/turnstile/v0/siteverify`

```javascript
// Express.js Implementation Example
async function verifyTurnstile(token, userIP) {
    const secretKey = process.env.TURNSTILE_SECRET_KEY;
    
    try {
        const response = await axios.post('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            secret: secretKey,
            response: token,
            remoteip: userIP
        }, {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            transformRequest: [(data) => {
                return Object.keys(data)
                    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(data[key])}`)
                    .join('&');
            }]
        });
        
        return response.data.success || false;
    } catch (error) {
        console.error('Turnstile verification failed:', error);
        return false;
    }
}
```

```javascript
// Node.js Implementation Example
const verifyTurnstile = async (token, userIP) => {
    const secretKey = process.env.TURNSTILE_SECRET_KEY;
    
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
            secret: secretKey,
            response: token,
            remoteip: userIP
        })
    });
    
    const result = await response.json();
    return result.success || false;
};
```

## Telegram Integration

### Message Format
```markdown
🚀 *New Contact Form Submission*

👤 *Name:* John Doe
📧 *Email:* john.doe@example.com
🏢 *Company:* Acme Corp
💼 *Interested Plan:* Pro
💬 *Message:* I'm interested in your monitoring solution

🔒 *Verified with Turnstile*
🌐 *IP:* 192.168.1.1
⏰ *Time:* 2024-01-15 14:30:25 UTC
```

### Telegram API Implementation

```javascript
// Express.js Implementation
async function sendTelegramMessage(formData, userIP) {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    
    const message = `🚀 *New Contact Form Submission*\n\n` +
                   `👤 *Name:* ${formData.first_name} ${formData.last_name}\n` +
                   `📧 *Email:* ${formData.email}\n` +
                   `🏢 *Company:* ${formData.company || 'Not specified'}\n` +
                   `💼 *Interested Plan:* ${formData.interested_plan}\n` +
                   `💬 *Message:* ${formData.message || 'No additional message'}\n\n` +
                   `🔒 *Verified with Turnstile*\n` +
                   `🌐 *IP:* ${userIP}\n` +
                   `⏰ *Time:* ${new Date().toISOString()}`;
    
    try {
        const response = await axios.post(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            chat_id: chatId,
            text: message,
            parse_mode: 'Markdown'
        });
        
        return response.status === 200;
    } catch (error) {
        console.error('Telegram message send failed:', error);
        return false;
    }
}
```

```javascript
// Node.js Implementation
const sendTelegramMessage = async (formData, userIP) => {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    
    const message = `🚀 *New Contact Form Submission*\n\n` +
                   `👤 *Name:* ${formData.first_name} ${formData.last_name}\n` +
                   `📧 *Email:* ${formData.email}\n` +
                   `🏢 *Company:* ${formData.company || 'Not specified'}\n` +
                   `💼 *Interested Plan:* ${formData.interested_plan}\n` +
                   `💬 *Message:* ${formData.message || 'No additional message'}\n\n` +
                   `🔒 *Verified with Turnstile*\n` +
                   `🌐 *IP:* ${userIP}\n` +
                   `⏰ *Time:* ${new Date().toISOString()}`;
    
    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            chat_id: chatId,
            text: message,
            parse_mode: 'Markdown'
        })
    });
    
    return response.ok;
};
```

## Complete Implementation Examples

### Laravel Controller

```php
<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;

class ContactController extends Controller
{
    public function store(Request $request)
    {
        // Validate input
        $validator = Validator::make($request->all(), [
            'first_name' => 'required|string|max:50|regex:/^[a-zA-Z\s\-]+$/',
            'last_name' => 'required|string|max:50|regex:/^[a-zA-Z\s\-]+$/',
            'email' => 'required|email|max:100',
            'company' => 'nullable|string|max:100',
            'interested_plan' => 'required|in:starter,pro,enterprise',
            'message' => 'nullable|string|max:1000',
            'turnstile_token' => 'required|string|max:2048'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $data = $validator->validated();
        $userIP = $request->ip();

        // Verify Turnstile
        if (!$this->verifyTurnstile($data['turnstile_token'], $userIP)) {
            return response()->json([
                'message' => 'Security verification failed',
                'errors' => ['turnstile_token' => ['Invalid security token']]
            ], 422);
        }

        // Send to Telegram
        try {
            $sent = $this->sendTelegramMessage($data, $userIP);
            
            if (!$sent) {
                throw new \Exception('Failed to send Telegram message');
            }

            // Log successful submission
            Log::info('Contact form submitted', [
                'email' => $data['email'],
                'plan' => $data['interested_plan'],
                'ip' => $userIP
            ]);

            return response()->json([
                'message' => 'Message sent successfully'
            ]);

        } catch (\Exception $e) {
            Log::error('Contact form submission failed', [
                'error' => $e->getMessage(),
                'email' => $data['email'],
                'ip' => $userIP
            ]);

            return response()->json([
                'message' => 'Failed to send message. Please try again.'
            ], 500);
        }
    }

    private function verifyTurnstile($token, $userIP)
    {
        $secretKey = env('TURNSTILE_SECRET_KEY');
        
        try {
            $response = Http::timeout(10)->post('https://challenges.cloudflare.com/turnstile/v0/siteverify', [
                'secret' => $secretKey,
                'response' => $token,
                'remoteip' => $userIP
            ]);
            
            $result = $response->json();
            return $result['success'] ?? false;
            
        } catch (\Exception $e) {
            Log::error('Turnstile verification failed', ['error' => $e->getMessage()]);
            return false;
        }
    }

    private function sendTelegramMessage($formData, $userIP)
    {
        $botToken = env('TELEGRAM_BOT_TOKEN');
        $chatId = env('TELEGRAM_CHAT_ID');
        
        $message = "🚀 *New Contact Form Submission*\n\n" .
                   "👤 *Name:* {$formData['first_name']} {$formData['last_name']}\n" .
                   "📧 *Email:* {$formData['email']}\n" .
                   "🏢 *Company:* " . ($formData['company'] ?: 'Not specified') . "\n" .
                   "💼 *Interested Plan:* " . ucfirst($formData['interested_plan']) . "\n" .
                   "💬 *Message:* " . ($formData['message'] ?: 'No additional message') . "\n\n" .
                   "🔒 *Verified with Turnstile*\n" .
                   "🌐 *IP:* {$userIP}\n" .
                   "⏰ *Time:* " . now()->utc()->format('Y-m-d H:i:s') . " UTC";
        
        try {
            $response = Http::timeout(10)->post("https://api.telegram.org/bot{$botToken}/sendMessage", [
                'chat_id' => $chatId,
                'text' => $message,
                'parse_mode' => 'Markdown'
            ]);
            
            return $response->successful();
            
        } catch (\Exception $e) {
            Log::error('Telegram message send failed', ['error' => $e->getMessage()]);
            return false;
        }
    }
}
```

### Express.js Implementation

```javascript
const express = require('express');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const fetch = require('node-fetch');
const app = express();

// Rate limiting
const contactLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 5, // 5 requests per minute
    message: { error: 'Too many requests, please try again later.' }
});

// Validation middleware
const validateContact = [
    body('first_name').isLength({ min: 1, max: 50 }).matches(/^[a-zA-Z\s\-]+$/),
    body('last_name').isLength({ min: 1, max: 50 }).matches(/^[a-zA-Z\s\-]+$/),
    body('email').isEmail().isLength({ max: 100 }),
    body('company').optional().isLength({ max: 100 }),
    body('interested_plan').isIn(['starter', 'pro', 'enterprise']),
    body('message').optional().isLength({ max: 1000 }),
    body('turnstile_token').isLength({ min: 1, max: 2048 })
];

app.post('/contact', contactLimiter, validateContact, async (req, res) => {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(422).json({
            message: 'Validation failed',
            errors: errors.mapped()
        });
    }

    const formData = req.body;
    const userIP = req.ip || req.connection.remoteAddress;

    try {
        // Verify Turnstile
        const isValidTurnstile = await verifyTurnstile(formData.turnstile_token, userIP);
        if (!isValidTurnstile) {
            return res.status(422).json({
                message: 'Security verification failed',
                errors: { turnstile_token: ['Invalid security token'] }
            });
        }

        // Send to Telegram
        const sent = await sendTelegramMessage(formData, userIP);
        if (!sent) {
            throw new Error('Failed to send Telegram message');
        }

        console.log('Contact form submitted:', {
            email: formData.email,
            plan: formData.interested_plan,
            ip: userIP
        });

        res.json({ message: 'Message sent successfully' });

    } catch (error) {
        console.error('Contact form submission failed:', error);
        res.status(500).json({
            message: 'Failed to send message. Please try again.'
        });
    }
});

const verifyTurnstile = async (token, userIP) => {
    const secretKey = process.env.TURNSTILE_SECRET_KEY;
    
    try {
        const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                secret: secretKey,
                response: token,
                remoteip: userIP
            })
        });
        
        const result = await response.json();
        return result.success || false;
        
    } catch (error) {
        console.error('Turnstile verification failed:', error);
        return false;
    }
};

const sendTelegramMessage = async (formData, userIP) => {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    
    const message = `🚀 *New Contact Form Submission*\n\n` +
                   `👤 *Name:* ${formData.first_name} ${formData.last_name}\n` +
                   `📧 *Email:* ${formData.email}\n` +
                   `🏢 *Company:* ${formData.company || 'Not specified'}\n` +
                   `💼 *Interested Plan:* ${formData.interested_plan}\n` +
                   `💬 *Message:* ${formData.message || 'No additional message'}\n\n` +
                   `🔒 *Verified with Turnstile*\n` +
                   `🌐 *IP:* ${userIP}\n` +
                   `⏰ *Time:* ${new Date().toISOString()}`;
    
    try {
        const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                chat_id: chatId,
                text: message,
                parse_mode: 'Markdown'
            })
        });
        
        return response.ok;
        
    } catch (error) {
        console.error('Telegram message send failed:', error);
        return false;
    }
};
```

## Response Formats

### Success Response (200)
```json
{
  "success": true,
  "message": "Message sent successfully"
}
```

### Validation Error (400)
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": {
    "email": ["Email is required"],
    "turnstile_token": ["Security verification failed"]
  }
}
```

### Rate Limit Error (429)
```json
{
  "success": false,
  "message": "Too many requests. Please try again later."
}
```

### Server Error (500)
```json
{
  "success": false,
  "message": "Failed to send message. Please try again."
}
```

## Security Checklist

- [ ] CSRF protection enabled
- [ ] Rate limiting implemented (5 req/min)
- [ ] Input validation and sanitization
- [ ] Turnstile verification required
- [ ] Environment variables secured
- [ ] Error logging implemented
- [ ] No sensitive data in responses
- [ ] HTTPS enforced
- [ ] Request timeout limits set
- [ ] SQL injection prevention (if using database)

## Testing

### Test Cases

1. **Valid Submission**
   - All required fields provided
   - Valid Turnstile token
   - Should return 200 success

2. **Missing Required Fields**
   - Missing first_name, last_name, email, etc.
   - Should return 422 validation error

3. **Invalid Email Format**
   - Malformed email address
   - Should return 422 validation error

4. **Invalid Turnstile Token**
   - Empty or invalid token
   - Should return 422 security error

5. **Rate Limiting**
   - Send 6 requests in 1 minute
   - 6th request should return 429 error

6. **Telegram API Failure**
   - Invalid bot token or chat ID
   - Should return 500 server error

### cURL Test Examples

```bash
# Valid submission test
curl -X POST http://localhost/contact \
  -H "Content-Type: application/json" \
  -H "X-CSRF-TOKEN: your-csrf-token" \
  -d '{
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@example.com",
    "company": "Test Corp",
    "interested_plan": "pro",
    "message": "Test message",
    "turnstile_token": "valid-token-here"
  }'

# Missing field test
curl -X POST http://localhost/contact \
  -H "Content-Type: application/json" \
  -H "X-CSRF-TOKEN: your-csrf-token" \
  -d '{
    "first_name": "John",
    "email": "john@example.com"
  }'
```

## Monitoring and Logging

### Required Logs

1. **Successful Submissions**
   ```
   [INFO] Contact form submitted: email=john@example.com, plan=pro, ip=192.168.1.1
   ```

2. **Validation Failures**
   ```
   [WARN] Contact form validation failed: email=invalid-email, errors=["email"]
   ```

3. **Security Failures**
   ```
   [WARN] Turnstile verification failed: ip=192.168.1.1, token=abc123
   ```

4. **System Errors**
   ```
   [ERROR] Telegram API error: status=401, message="Unauthorized"
   ```

### Metrics to Track

- Total form submissions per day
- Success/failure rates
- Most popular plans selected
- Geographic distribution of submissions
- Average response times
- Rate limit violations

## Deployment Notes

1. **Environment Setup**
   - Ensure all environment variables are set
   - Test Telegram bot connectivity
   - Verify Turnstile configuration

2. **Security Headers**
   ```
   X-Content-Type-Options: nosniff
   X-Frame-Options: DENY
   X-XSS-Protection: 1; mode=block
   Strict-Transport-Security: max-age=31536000
   ```

3. **Performance**
   - Set appropriate timeout values
   - Implement request queuing for high traffic
   - Consider caching Turnstile verification results

4. **Monitoring**
   - Set up alerts for high error rates
   - Monitor Telegram API response times
   - Track rate limit violations

This documentation provides everything needed to implement a secure, robust contact form backend that integrates with Turnstile captcha and Telegram notifications.