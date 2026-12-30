const pool = require('../config/db');

async function getProfile(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT doctor_id, display_id, full_name, phone_number, email, specialization,
              registration_number, hospital_affiliation
       FROM doctors WHERE doctor_id = $1`,
      [req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Doctor not found.' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
}

/**
 * QR Scan flow:
 * QR Scan -> secure identifier -> look up patient_id in qr_mapping ->
 * record an access_records entry -> return patient's actual record.
 * Never returns another patient's data; invalid/unknown identifiers are rejected.
 */
async function scanQr(req, res, next) {
  const { qr } = req.body;
  if (!qr) return res.status(400).json({ error: 'QR data is required.' });

  try {
    const mapping = await pool.query(
      'SELECT patient_id FROM qr_mapping WHERE secure_identifier = $1',
      [qr]
    );
    if (mapping.rows.length === 0) {
      return res.status(404).json({ error: 'This QR code is not recognized.' });
    }
    const patientId = mapping.rows[0].patient_id;

    await pool.query(
      `INSERT INTO access_records (patient_id, doctor_id, access_status) VALUES ($1, $2, 'granted')`,
      [patientId, req.user.id]
    );

    res.json({ patientId });
  } catch (err) { next(err); }
}

/**
 * Patient ID Search flow (independent of, and equivalent to, the QR scan flow):
 * doctor enters the patient's exact display Patient ID -> look up patient_id ->
 * record an access_records entry -> return the same canonical patientId shape
 * that scanQr returns, so the frontend can route to the same record view.
 * Never returns another patient's data; unknown/mistyped IDs are rejected.
 */
async function searchPatientById(req, res, next) {
  const raw = (req.body && req.body.patientId) || '';
  const displayId = raw.trim();
  if (!displayId) return res.status(400).json({ error: 'Patient ID is required.' });

  try {
    const patient = await pool.query(
      'SELECT patient_id, display_id FROM patients WHERE UPPER(display_id) = UPPER($1)',
      [displayId]
    );
    if (patient.rows.length === 0) {
      return res.status(404).json({ error: 'No patient found with this Patient ID. Please check it and try again.' });
    }
    const { patient_id: patientId, display_id: resolvedDisplayId } = patient.rows[0];

    await pool.query(
      `INSERT INTO access_records (patient_id, doctor_id, access_status) VALUES ($1, $2, 'granted')`,
      [patientId, req.user.id]
    );

    res.json({ patientId, displayId: resolvedDisplayId });
  } catch (err) { next(err); }
}

async function assertAuthorized(patientId, doctorId) {
  const access = await pool.query(
    `SELECT 1 FROM access_records WHERE patient_id = $1 AND doctor_id = $2 AND access_status = 'granted'
     ORDER BY accessed_at DESC LIMIT 1`,
    [patientId, doctorId]
  );
  return access.rows.length > 0;
}

async function getPatientRecord(req, res, next) {
  const { patientId } = req.params;
  try {
    const authorized = await assertAuthorized(patientId, req.user.id);
    if (!authorized) {
      return res.status(403).json({ error: "Scan this patient's QR code or search their Patient ID to gain authorized access first." });
    }

    const patientResult = await pool.query(
      `SELECT patient_id, display_id, full_name, date_of_birth, gender, phone_number, email, preferred_language
       FROM patients WHERE patient_id = $1`,
      [patientId]
    );
    if (patientResult.rows.length === 0) return res.status(404).json({ error: 'Patient not found.' });

    const [history, documents, consultations, summaries] = await Promise.all([
      pool.query('SELECT * FROM medical_history WHERE patient_id = $1 ORDER BY updated_at DESC', [patientId]),
      pool.query(
        `SELECT document_id, file_name, file_type, document_type, uploaded_by_role, created_at
         FROM medical_documents WHERE patient_id = $1 ORDER BY created_at DESC`, [patientId]
      ),
      pool.query(
        `SELECT c.consultation_id, c.notes, c.diagnosis, c.recommendations, c.created_at,
                d.full_name AS doctor_name
         FROM doctor_consultations c JOIN doctors d ON d.doctor_id = c.doctor_id
         WHERE c.patient_id = $1 ORDER BY c.created_at DESC`, [patientId]
      ),
      pool.query('SELECT summary_text, language, created_at FROM ai_summaries WHERE patient_id = $1 ORDER BY created_at DESC LIMIT 1', [patientId]),
    ]);

    res.json({
      patient: patientResult.rows[0],
      medicalHistory: history.rows,
      documents: documents.rows,
      consultations: consultations.rows,
      latestSummary: summaries.rows[0] || null,
    });
  } catch (err) { next(err); }
}

/**
 * Doctor adds a consultation. This is an append-only insert - it never
 * updates or deletes the patient's own medical_history or document rows.
 */
async function addConsultation(req, res, next) {
  const { patientId } = req.params;
  const { notes, diagnosis, recommendations } = req.body;
  if (!notes) return res.status(400).json({ error: 'Consultation notes are required.' });

  try {
    const authorized = await assertAuthorized(patientId, req.user.id);
    if (!authorized) {
      return res.status(403).json({ error: "Scan this patient's QR code or search their Patient ID to gain authorized access first." });
    }
    const result = await pool.query(
      `INSERT INTO doctor_consultations (patient_id, doctor_id, notes, diagnosis, recommendations)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [patientId, req.user.id, notes, diagnosis || null, recommendations || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
}

/**
 * Doctor uploads an additional report for the patient. This always creates
 * a NEW medical_documents row (uploaded_by_role = 'doctor'); it never
 * overwrites a patient-uploaded file.
 */
async function uploadDocumentForPatient(req, res, next) {
  const { patientId } = req.params;
  const { documentType } = req.body;
  if (!req.file) return res.status(400).json({ error: 'No file was uploaded.' });

  try {
    const authorized = await assertAuthorized(patientId, req.user.id);
    if (!authorized) {
      return res.status(403).json({ error: "Scan this patient's QR code or search their Patient ID to gain authorized access first." });
    }
    const result = await pool.query(
      `INSERT INTO medical_documents
        (patient_id, file_name, stored_file_name, file_type, document_type, uploaded_by_role, uploaded_by_id)
       VALUES ($1,$2,$3,$4,$5,'doctor',$6) RETURNING *`,
      [patientId, req.file.originalname, req.file.filename, req.file.mimetype, documentType || 'other', req.user.id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { next(err); }
}

async function getAccessHistory(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT a.access_id, a.patient_id, a.access_status, a.accessed_at, p.display_id AS patient_display_id, p.full_name AS patient_name
       FROM access_records a JOIN patients p ON p.patient_id = a.patient_id
       WHERE a.doctor_id = $1 ORDER BY a.accessed_at DESC LIMIT 100`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) { next(err); }
}

module.exports = {
  getProfile, scanQr, searchPatientById, getPatientRecord, addConsultation, uploadDocumentForPatient, getAccessHistory,
};
