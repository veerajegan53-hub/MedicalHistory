const pool = require('../config/db');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');

// ---------- PROFILE ----------

async function getProfile(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT patient_id, display_id, full_name, date_of_birth, gender, phone_number,
              address, emergency_contact_name, emergency_contact_phone, email, preferred_language
       FROM patients WHERE patient_id = $1`,
      [req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Patient not found.' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
}

async function updateProfile(req, res, next) {
  const {
    fullName, dateOfBirth, gender, address,
    emergencyContactName, emergencyContactPhone, email, preferredLanguage,
  } = req.body;
  try {
    const result = await pool.query(
      `UPDATE patients SET
         full_name = COALESCE($1, full_name),
         date_of_birth = COALESCE($2, date_of_birth),
         gender = COALESCE($3, gender),
         address = COALESCE($4, address),
         emergency_contact_name = COALESCE($5, emergency_contact_name),
         emergency_contact_phone = COALESCE($6, emergency_contact_phone),
         email = COALESCE($7, email),
         preferred_language = COALESCE($8, preferred_language),
         updated_at = now()
       WHERE patient_id = $9
       RETURNING patient_id, display_id, full_name, preferred_language`,
      [fullName, dateOfBirth, gender, address, emergencyContactName,
       emergencyContactPhone, email, preferredLanguage, req.user.id]
    );
    res.json(result.rows[0]);
  } catch (err) { next(err); }
}

// ---------- MEDICAL HISTORY (patient-owned, editable only by the patient) ----------

async function getMyHistory(req, res, next) {
  try {
    const result = await pool.query(
      'SELECT * FROM medical_history WHERE patient_id = $1 ORDER BY updated_at DESC',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
}

async function upsertMyHistory(req, res, next) {
  const { previousConditions, allergies, currentMedications, previousTreatments, otherNotes } = req.body;
  try {
    const existing = await pool.query(
      'SELECT history_id FROM medical_history WHERE patient_id = $1 LIMIT 1',
      [req.user.id]
    );
    let result;
    if (existing.rows.length > 0) {
      result = await pool.query(
        `UPDATE medical_history SET
           previous_conditions = $1, allergies = $2, current_medications = $3,
           previous_treatments = $4, other_notes = $5, updated_at = now()
         WHERE history_id = $6 RETURNING *`,
        [previousConditions, allergies, currentMedications, previousTreatments, otherNotes, existing.rows[0].history_id]
      );
    } else {
      result = await pool.query(
        `INSERT INTO medical_history
          (patient_id, previous_conditions, allergies, current_medications, previous_treatments, other_notes, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,'patient') RETURNING *`,
        [req.user.id, previousConditions, allergies, currentMedications, previousTreatments, otherNotes]
      );
    }
    res.json(result.rows[0]);
  } catch (err) { next(err); }
}

// ---------- DOCUMENTS ----------

async function uploadMyDocument(req, res, next) {
  if (!req.file) return res.status(400).json({ error: 'No file was uploaded.' });
  const { documentType } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO medical_documents
        (patient_id, file_name, stored_file_name, file_type, document_type, uploaded_by_role, uploaded_by_id)
       VALUES ($1,$2,$3,$4,$5,'patient',$1) RETURNING *`,
      [req.user.id, req.file.originalname, req.file.filename, req.file.mimetype, documentType || 'other']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
}

async function getMyDocuments(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT document_id, file_name, file_type, document_type, uploaded_by_role, created_at
       FROM medical_documents WHERE patient_id = $1 ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
}

async function downloadDocument(req, res, next) {
  // shared by patient (own docs) and doctor (authorized docs) - route-level checks apply
  try {
    const result = await pool.query(
      'SELECT * FROM medical_documents WHERE document_id = $1',
      [req.params.documentId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Document not found.' });
    const doc = result.rows[0];

    if (req.user.role === 'patient' && doc.patient_id !== req.user.id) {
      return res.status(403).json({ error: 'You cannot access another patient\'s document.' });
    }
    if (req.user.role === 'doctor') {
      const access = await pool.query(
        `SELECT 1 FROM access_records WHERE patient_id = $1 AND doctor_id = $2 AND access_status = 'granted'
         ORDER BY accessed_at DESC LIMIT 1`,
        [doc.patient_id, req.user.id]
      );
      if (access.rows.length === 0) {
        return res.status(403).json({ error: 'You do not have authorized access to this patient\'s records.' });
      }
    }

    const filePath = path.join(process.env.UPLOAD_DIR || './uploads', doc.stored_file_name);
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File is no longer available.' });
    res.download(filePath, doc.file_name);
  } catch (err) { next(err); }
}

// ---------- CONSULTATIONS (view only, added by doctors) ----------

async function getMyConsultations(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT c.consultation_id, c.notes, c.diagnosis, c.recommendations, c.created_at,
              d.full_name AS doctor_name, d.display_id AS doctor_display_id
       FROM doctor_consultations c
       JOIN doctors d ON d.doctor_id = c.doctor_id
       WHERE c.patient_id = $1 ORDER BY c.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
}

// ---------- QR ----------

async function getMyQr(req, res, next) {
  try {
    const mapping = await pool.query(
      'SELECT secure_identifier FROM qr_mapping WHERE patient_id = $1 ORDER BY created_at DESC LIMIT 1',
      [req.user.id]
    );
    if (mapping.rows.length === 0) return res.status(404).json({ error: 'No QR code found for this account.' });

    const payload = JSON.stringify({ qr: mapping.rows[0].secure_identifier });
    const qrDataUrl = await QRCode.toDataURL(payload, { errorCorrectionLevel: 'M', width: 320 });
    res.json({ qrImage: qrDataUrl });
  } catch (err) { next(err); }
}

// ---------- AI SUMMARY ----------

async function getMySummaries(req, res, next) {
  try {
    const result = await pool.query(
      'SELECT summary_id, summary_text, language, created_at FROM ai_summaries WHERE patient_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
}

module.exports = {
  getProfile, updateProfile,
  getMyHistory, upsertMyHistory,
  uploadMyDocument, getMyDocuments, downloadDocument,
  getMyConsultations, getMyQr, getMySummaries,
};
