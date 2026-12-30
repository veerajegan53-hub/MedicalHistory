import React, { useEffect, useState } from 'react';
import client from '../../api/client.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Alert from '../../components/Alert.jsx';
import { downloadDocument } from '../../utils/downloadFile.js';

export default function PatientReports() {
  const { t } = useLanguage();
  const [documents, setDocuments] = useState([]);
  const [file, setFile] = useState(null);
  const [documentType, setDocumentType] = useState('lab_report');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [uploading, setUploading] = useState(false);

  const loadDocuments = () => {
    client.get('/patients/me/documents').then((res) => setDocuments(res.data));
  };

  useEffect(loadDocuments, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    setError(''); setMessage('');
    if (!file) { setError(t('required')); return; }
    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentType', documentType);
    setUploading(true);
    try {
      await client.post('/patients/me/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMessage(t('upload') + ' ✓');
      setFile(null);
      loadDocuments();
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <div className="card">
        <h2>{t('uploadReport')}</h2>
        <Alert type="error" message={error} />
        <Alert type="success" message={message} />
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
          <div>
            <label>{t('chooseFile')}</label>
            <input type="file" onChange={(e) => setFile(e.target.files[0])} />
          </div>
          <button className="primary" type="submit" disabled={uploading}>
            {uploading ? t('loading') : t('upload')}
          </button>
        </form>
      </div>

      <div className="card">
        <h3>{t('myDocuments')}</h3>
        {documents.length === 0 && <p>{t('noReports')}</p>}
        {documents.map((doc) => (
          <div key={doc.document_id} style={{ borderBottom: '1px solid #eee', padding: '8px 0' }}>
            <span className={`badge ${doc.uploaded_by_role}`}>
              {doc.uploaded_by_role === 'doctor' ? t('doctorAdded') : t('patientAdded')}
            </span>
            <p>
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
          </div>
        ))}
      </div>
    </div>
  );
}
