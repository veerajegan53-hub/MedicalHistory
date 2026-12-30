const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');
const ctrl = require('../controllers/patientController');

router.use(authenticate, requireRole('patient'));

router.get('/me', ctrl.getProfile);
router.put('/me', ctrl.updateProfile);

router.get('/me/history', ctrl.getMyHistory);
router.put('/me/history', ctrl.upsertMyHistory);

router.post('/me/documents', upload.single('file'), ctrl.uploadMyDocument);
router.get('/me/documents', ctrl.getMyDocuments);

router.get('/me/consultations', ctrl.getMyConsultations);
router.get('/me/qr', ctrl.getMyQr);
router.get('/me/summaries', ctrl.getMySummaries);

module.exports = router;
