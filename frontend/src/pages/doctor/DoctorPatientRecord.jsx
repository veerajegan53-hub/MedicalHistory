import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import client from '../../api/client.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Alert from '../../components/Alert.jsx';
import { downloadDocument } from '../../utils/downloadFile.js';

export default function DoctorPatientRecord() {
  const { patientId } = useParams();
  const { t } = useLanguage();
  const [record, setRecord] = useState(null);
  const [error, setError] = useState('');

  const [consultForm, setConsultForm] = useState({ notes: '', diagnosis: '', recommendations: '' });
  const [consultMessage, setConsultMessage] = useState('');

  const [file, setFile] = useState(null);
  const [documentType, setDocumentType] = useState('lab_report');
  const [uploadMessage, setUploadMessage] = useState('');

  const loadRecord = () => {
    client.get(`/doctors/patients/${patientId}`)
      .then((res) => setRecord(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Could not load patient record.'));
  };

  useEffect(loadRecord, [patientId]);

  const handleAddConsultation = async (e) => {
    e.preventDefault();
    setConsultMessage(''); setError('');
    try {
      await client.post(`/doctors/patients/${patientId}/consultations`, consultForm);
      setConsultMessage(t('save') + ' ✓');
      setConsultForm({ notes: '', diagnosis: '', recommendations: '' });
      loadRecord();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save consultation.');
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setUploadMessage(''); setError('');
    if (!file) { setError(t('required')); return; }
    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentType', documentType);
    try {
      await client.post(`/doctors/patients/${patientId}/documents`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUploadMessage(t('upload') + ' ✓');
      setFile(null);
      loadRecord();
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed.');
    }
  };

  if (error && !record) return <div className="card"><Alert type="error" message={error} /></div>;
  if (!record) return <p>{t('loading')}</p>;

  const { patient, medicalHistory, documents, consultations, latestSummary } = record;

  return (
    <div>
      <div className="card">
        <h2>{patient.full_name}</h2>
        <p>ID: <strong>{patient.display_id}</strong> | {patient.gender} | DOB: {patient.date_of_birth ? patient.date_of_birth.slice(0, 10) : '-'}</p>
        <p>{patient.phone_number}</p>
      </div>

      <div className="card">
        <h3>{t('medicalHistory')} <span className="badge patient">{t('patientAdded')}</span></h3>
        {medicalHistory.length === 0 && <p>{t('noHistory')}</p>}
        {medicalHistory.map((h) => (
          <ul key={h.history_id}>
            {h.previous_conditions && <li><strong>{t('previousConditions')}:</strong> {h.previous_conditions}</li>}
            {h.allergies && <li><strong>{t('allergies')}:</strong> {h.allergies}</li>}
            {h.current_medications && <li><strong>{t('currentMedications')}:</strong> {h.current_medications}</li>}
            {h.previous_treatments && <li><strong>{t('previousTreatments')}:</strong> {h.previous_treatments}</li>}
          </ul>
        ))}
      </div>

      <div className="card">
        <h3>{t('patientDocuments')}</h3>
        {documents.length === 0 && <p>{t('noReports')}</p>}
        {documents.map((doc) => (
          <p key={doc.document_id}>
            <span className={`badge ${doc.uploaded_by_role}`}>
              {doc.uploaded_by_role === 'doctor' ? t('doctorAdded') : t('patientAdded')}
            </span>{' '}
            <strong>{doc.file_name}</strong> ({doc.document_type}) — {t('uploadDate')}: {new Date(doc.created_at).toLocaleDateString()}
            {' '}
            <button
              type="button"
              className="secondary"
              style={{ padding: '2px 10px', fontSize: '0.85rem' }}
              onClick={() => downloadDocument(doc.document_id, doc.file_name).catch(() => setError('Could not download this file.'))}
            >
              {t('download')}
            </button>
          </p>
        ))}

        <h4>{t('uploadReport')}</h4>
        <Alert type="success" message={uploadMessage} />
        <form onSubmit={handleUpload}>
          <div>
            <label>{t('documentType')}</label>
            <select value={documentType} onChange={(e) => setDocumentType(e.target.value)}>
              <option value="lab_report">Lab Report</option>
              <option value="ecg">ECG Report</option>
              <option value="scan">Scan Report</option>
              <option value="prescription">Prescription</option>
              <option value="other">Other</option>
            </select>
          </div>
          <input type="file" onChange={(e) => setFile(e.target.files[0])} />
          <button className="primary" type="submit">{t('upload')}</button>
        </form>
      </div>

      <div className="card">
        <h3>{t('aiSummary')}</h3>
        {latestSummary ? (
          <>
            <p style={{ whiteSpace: 'pre-wrap' }}>{latestSummary.summary_text}</p>
            <p className="disclaimer">{t('aiDisclaimer')}</p>
          </>
        ) : <p>{t('noSummary')}</p>}
      </div>

      <div className="card">
        <h3>{t('addConsultation')} <span className="badge doctor">{t('doctorAdded')}</span></h3>
        <Alert type="success" message={consultMessage} />
        <form onSubmit={handleAddConsultation}>
          <div><label>{t('notes')}</label><textarea required rows="3" value={consultForm.notes} onChange={(e) => setConsultForm({ ...consultForm, notes: e.target.value })} /></div>
          <div><label>{t('diagnosis')}</label><input value={consultForm.diagnosis} onChange={(e) => setConsultForm({ ...consultForm, diagnosis: e.target.value })} /></div>
          <div><label>{t('recommendations')}</label><textarea rows="2" value={consultForm.recommendations} onChange={(e) => setConsultForm({ ...consultForm, recommendations: e.target.value })} /></div>
          <button className="primary" type="submit">{t('save')}</button>
        </form>

        <h4 style={{ marginTop: 20 }}>Previous Consultations</h4>
        {consultations.length === 0 && <p>-</p>}
        {consultations.map((c) => (
          <div key={c.consultation_id} style={{ borderBottom: '1px solid #eee', padding: '8px 0' }}>
            <p><strong>{c.doctor_name}</strong> - {new Date(c.created_at).toLocaleDateString()}</p>
            <p>{c.notes}</p>
            {c.diagnosis && <p><em>{t('diagnosis')}:</em> {c.diagnosis}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
