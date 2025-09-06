const express = require('express');
const analyticsLimiter = require('../middlewares/analytics.limiter');
const { authenticateToken } = require('../middlewares/auth.middleware');
const { 
    createAlertAnalytics, 
    createServiceAnalytics,
    getAlertAnalytics,
    getServiceAnalytics,
    getUnifiedAnalytics
} = require('../controllers/analytics.controller');

const router = express.Router();

// Создание аналитики (требует rate limiting)
router.post('/alerts', analyticsLimiter, createAlertAnalytics);
router.post('/events', analyticsLimiter, createServiceAnalytics);

// Получение аналитики (требует авторизации) - изменяем URL для обхода адблока
router.get('/notifications', authenticateToken, getAlertAnalytics);      // Вместо /alerts
router.get('/activity', authenticateToken, getServiceAnalytics);        // Вместо /events

// Объединенная аналитика (алерты + события) для фронтенда
router.get('/analytics', authenticateToken, getUnifiedAnalytics);

module.exports = router; 