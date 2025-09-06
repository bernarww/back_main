const express = require('express');
const { authenticateToken } = require('../middlewares/auth.middleware');
const { changeServerOwner, getUserServers, handleServerUninstall, handleServerDelete } = require('../controllers/servers.controller');

const router = express.Router();

// Смена владельца сервера
router.post('/change-owner', changeServerOwner);

// Получение списка серверов пользователя (требует авторизации)
router.get('/list', authenticateToken, getUserServers);

// Удаление сервера от фронтенда (требует авторизации)
router.post('/delete', authenticateToken, handleServerDelete);

// Уведомление об удалении сервера от CLI (не требует авторизации, использует токены в body)
router.post('/uninstall', handleServerUninstall);

module.exports = router; 