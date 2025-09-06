const express = require('express');
const { authenticateAdmin } = require('../middlewares/admin.middleware');
const { createVersion, checkUpdates, getAllVersions } = require('../controllers/versions.controller');

const router = express.Router();

router.get('/all', authenticateAdmin, getAllVersions);
router.post('/new', authenticateAdmin, createVersion);
router.get('/check', checkUpdates);

module.exports = router; 