const express = require('express');
const { authenticateToken } = require('../middlewares/auth.middleware');
const { oauthAuthLimiter, oauthCallbackLimiter } = require('../middlewares/auth.limiter');
const {
    githubAuth,
    githubCallback,
    googleAuth,
    googleCallback,
    getProfile,
    logout,
    refreshSession,
    handleOAuthCallback,
    getToken
} = require('../controllers/auth.controller');

const router = express.Router();

// OAuth endpoints с rate limiting
router.get('/github', oauthAuthLimiter, githubAuth);
router.get('/github/callback', oauthCallbackLimiter, githubCallback);

router.get('/google', oauthAuthLimiter, googleAuth);
router.get('/google/callback', oauthCallbackLimiter, googleCallback);

// OAuth callback endpoint с rate limiting
router.post('/callback', oauthCallbackLimiter, handleOAuthCallback);

// Остальные endpoints
router.post('/logout', logout);
router.post('/refresh', authenticateToken, refreshSession);
router.get('/profile', authenticateToken, getProfile);
router.get('/token', authenticateToken, getToken);  // Новый endpoint для PWA

module.exports = router; 