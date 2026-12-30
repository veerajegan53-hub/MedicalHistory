const axios = require('axios');
const pool = require('../config/db');

/**
 * Generates (or regenerates) the AI summary for the authenticated patient.
 * Flow: PostgreSQL (history, documents) -> Node.js -> Python AI service -> Node.js -> PostgreSQL
 * Uses only real stored data - never fabricated/demo content.
 */
async function generateSummary(req, res, next) {
  const patientId = req.user.id;
  const language = (req.body && req.body.language) || 'en';

  try {
    const [patientRes, historyRes, docsRes] = await Promise.all([
      pool.query('SELECT full_name, date_of_birth, gender FROM patients WHERE patient_id = $1', [patientId]),
      pool.query('SELECT * FROM medical_history WHERE patient_id = $1 ORDER BY updated_at DESC', [patientId]),
      pool.query(
        `SELECT document_id, file_name, document_type, extracted_text
         FROM medical_documents WHERE patient_id = $1 ORDER BY created_at DESC`,
        [patientId]
      ),
    ]);

    if (patientRes.rows.length === 0) {
      return res.status(404).json({ error: 'Patient not found.' });
    }

    if (historyRes.rows.length === 0 && docsRes.rows.length === 0) {
      return res.status(400).json({
        error: 'Add some medical history or upload a report first, then generate a summary.',
      });
    }

    const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:6000';
    const aiResponse = await axios.post(`${aiServiceUrl}/summarize`, {
      language,
      patient: patientRes.rows[0],
      medicalHistory: historyRes.rows,
      documents: docsRes.rows,
    }, { timeout: 30000 });

    const summaryText = aiResponse.data.summary;
    if (!summaryText) {
      return res.status(502).json({ error: 'The AI service did not return a summary. Please try again.' });
    }

    const saved = await pool.query(
      `INSERT INTO ai_summaries (patient_id, summary_text, language) VALUES ($1,$2,$3) RETURNING *`,
      [patientId, summaryText, language]
    );

    res.status(201).json(saved.rows[0]);
  } catch (err) {
    if (err.code === 'ECONNREFUSED' || err.code === 'ECONNABORTED') {
      return res.status(503).json({ error: 'The AI service is currently unavailable. Please try again shortly.' });
    }
    next(err);
  }
}

module.exports = { generateSummary };
