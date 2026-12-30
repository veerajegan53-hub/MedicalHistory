const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { downloadDocument } = require('../controllers/patientController');

router.get('/:documentId/download', authenticate, downloadDocument);

module.exports = router;
