const express = require('express');

const router = express.Router();

const downloadStatsRouter = require('./download-stats.routes');
const versionsRouter = require('./versions.routes');
const authRouter = require('./auth.routes');
const adminRouter = require('./admin.routes');
const serversRouter = require('./servers.routes');
const analyticsRouter = require('./analytics.routes');
const contactRouter = require('./contact.routes');

router.use('/auth', authRouter);
router.use('/admin', adminRouter);
router.use('/downloads', downloadStatsRouter);
router.use('/versions', versionsRouter);
router.use('/servers', serversRouter);
router.use('/data', analyticsRouter);  // Изменяем с /analytics на /data для обхода адблока
router.use('/contact', contactRouter);

module.exports = router;