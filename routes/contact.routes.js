const express = require('express');
const { submitContactForm } = require('../controllers/contact.controller');
const contactLimiter = require('../middlewares/contact.limiter');

const router = express.Router();

/**
 * POST /api/contact
 * Contact form submission endpoint
 * 
 * Body:
 * {
 *   "first_name": "John",
 *   "last_name": "Doe", 
 *   "email": "john@example.com",
 *   "company": "Optional Company",
 *   "interested_plan": "Free|Starter|Professional|Enterprise",
 *   "message": "User message",
 *   "turnstile_token": "cloudflare_turnstile_token"
 * }
 */
router.post('/', contactLimiter, submitContactForm);

module.exports = router;
