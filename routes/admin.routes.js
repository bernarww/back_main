const express = require('express');
const { authenticateAdmin } = require('../middlewares/admin.middleware');
const { adminLoginLimiter } = require('../middlewares/admin.limiter');
const {
    loginAdmin,
    getAdminProfile,
    logoutAdmin,
    refreshAdminSession
} = require('../controllers/admin.controller');

const router = express.Router();

// Публичные роуты
router.post('/login', adminLoginLimiter, loginAdmin);

// Защищенные роуты
router.get('/profile', authenticateAdmin, getAdminProfile);
router.post('/logout', authenticateAdmin, logoutAdmin);
router.post('/refresh', authenticateAdmin, refreshAdminSession);

module.exports = router; 