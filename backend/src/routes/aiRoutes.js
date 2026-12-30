const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const { generateSummary } = require('../controllers/aiController');

router.post('/summary', authenticate, requireRole('patient'), generateSummary);

module.exports = router;
