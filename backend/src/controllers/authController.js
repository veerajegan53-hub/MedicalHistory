const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { generateDisplayId, generateSecureQrIdentifier } = require('../utils/idGenerator');

const SALT_ROUNDS = 10;

function signToken(id, role) {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

// ---------- PATIENT ----------

async function registerPatient(req, res, next) {
  const {
    fullName, dateOfBirth, gender, phoneNumber,
    address, emergencyContactName, emergencyContactPhone,
    email, password, preferredLanguage,
  } = req.body;

  if (!fullName || !phoneNumber || !password) {
    return res.status(400).json({ error: 'Full name, phone number and password are required.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // enforce one patient = one record, keyed by phone number
    const existing = await client.query(
      'SELECT patient_id FROM patients WHERE phone_number = $1',
      [phoneNumber]
    );
    if (existing.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'A patient with this phone number is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const displayId = generateDisplayId('MM');

    const insertPatient = await client.query(
      `INSERT INTO patients
        (display_id, full_name, date_of_birth, gender, phone_number, address,
         emergency_contact_name, emergency_contact_phone, email, password_hash, preferred_language)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING patient_id, display_id`,
      [displayId, fullName, dateOfBirth || null, gender || null, phoneNumber, address || null,
       emergencyContactName || null, emergencyContactPhone || null, email || null,
       passwordHash, preferredLanguage || 'en']
    );

    const { patient_id, display_id } = insertPatient.rows[0];

    // generate one unique QR mapping for this patient
    const secureIdentifier = generateSecureQrIdentifier();
    await client.query(
      'INSERT INTO qr_mapping (patient_id, secure_identifier) VALUES ($1, $2)',
      [patient_id, secureIdentifier]
    );

    await client.query('COMMIT');

    const token = signToken(patient_id, 'patient');
    res.status(201).json({
      token,
      patient: { patientId: patient_id, displayId: display_id, fullName },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function loginPatient(req, res, next) {
  const { phoneNumber, password } = req.body;
  if (!phoneNumber || !password) {
    return res.status(400).json({ error: 'Phone number and password are required.' });
  }
  try {
    const result = await pool.query(
      'SELECT patient_id, display_id, full_name, password_hash, preferred_language FROM patients WHERE phone_number = $1',
      [phoneNumber]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid phone number or password.' });
    }
    const patient = result.rows[0];
    const match = await bcrypt.compare(password, patient.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid phone number or password.' });
    }
    const token = signToken(patient.patient_id, 'patient');
    res.json({
      token,
      patient: {
        patientId: patient.patient_id,
        displayId: patient.display_id,
        fullName: patient.full_name,
        preferredLanguage: patient.preferred_language,
      },
    });
  } catch (err) {
    next(err);
  }
}

// ---------- DOCTOR ----------

async function registerDoctor(req, res, next) {
  const {
    fullName, phoneNumber, email, specialization,
    registrationNumber, hospitalAffiliation, password,
  } = req.body;

  if (!fullName || !phoneNumber || !password) {
    return res.status(400).json({ error: 'Full name, phone number and password are required.' });
  }

  try {
    const existing = await pool.query(
      'SELECT doctor_id FROM doctors WHERE phone_number = $1',
      [phoneNumber]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'A doctor with this phone number is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const displayId = generateDisplayId('DOC');

    const result = await pool.query(
      `INSERT INTO doctors
        (display_id, full_name, phone_number, email, specialization, registration_number, hospital_affiliation, password_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING doctor_id, display_id`,
      [displayId, fullName, phoneNumber, email || null, specialization || null,
       registrationNumber || null, hospitalAffiliation || null, passwordHash]
    );

    const { doctor_id, display_id } = result.rows[0];
    const token = signToken(doctor_id, 'doctor');
    res.status(201).json({ token, doctor: { doctorId: doctor_id, displayId: display_id, fullName } });
  } catch (err) {
    next(err);
  }
}

async function loginDoctor(req, res, next) {
  const { phoneNumber, password } = req.body;
  if (!phoneNumber || !password) {
    return res.status(400).json({ error: 'Phone number and password are required.' });
  }
  try {
    const result = await pool.query(
      'SELECT doctor_id, display_id, full_name, password_hash FROM doctors WHERE phone_number = $1',
      [phoneNumber]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid phone number or password.' });
    }
    const doctor = result.rows[0];
    const match = await bcrypt.compare(password, doctor.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid phone number or password.' });
    }
    const token = signToken(doctor.doctor_id, 'doctor');
    res.json({
      token,
      doctor: { doctorId: doctor.doctor_id, displayId: doctor.display_id, fullName: doctor.full_name },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { registerPatient, loginPatient, registerDoctor, loginDoctor };
