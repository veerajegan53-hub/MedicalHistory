const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');
const ctrl = require('../controllers/doctorController');

router.use(authenticate, requireRole('doctor'));

router.get('/me', ctrl.getProfile);
router.post('/scan-qr', ctrl.scanQr);
router.post('/patients/search', ctrl.searchPatientById);
router.get('/patients/:patientId', ctrl.getPatientRecord);
router.post('/patients/:patientId/consultations', ctrl.addConsultation);
router.post('/patients/:patientId/documents', upload.single('file'), ctrl.uploadDocumentForPatient);
router.get('/access-history', ctrl.getAccessHistory);

module.exports = router;
