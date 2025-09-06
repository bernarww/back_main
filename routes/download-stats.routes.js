const express = require('express');
const { createDownloadStat, getDownloadStats } = require('../controllers/download-stats.controller');
const { authenticateAdmin } = require('../middlewares/admin.middleware');

const router = express.Router();

router.post('/install', createDownloadStat);
router.get('/stats', authenticateAdmin, getDownloadStats);

module.exports = router;