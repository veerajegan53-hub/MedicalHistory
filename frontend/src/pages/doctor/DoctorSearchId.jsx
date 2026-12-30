import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../../api/client.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Alert from '../../components/Alert.jsx';

export default function DoctorSearchId() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [patientId, setPatientId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const trimmed = patientId.trim();
    if (!trimmed) {
      setError(t('required'));
      return;
    }
    setLoading(true);
    try {
      const res = await client.post('/doctors/patients/search', { patientId: trimmed });
      navigate(`/doctor/patients/${res.data.patientId}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not find a patient with this ID.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>{t('searchPatientId')}</h2>
      <Alert type="error" message={error} />
      <form onSubmit={handleSubmit}>
        <div>
          <label>{t('enterPatientId')}</label>
          <input
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            placeholder={t('patientIdPlaceholder')}
            autoFocus
          />
        </div>
        <button className="primary" type="submit" disabled={loading}>
          {loading ? t('loading') : t('search')}
        </button>
      </form>
      <p className="disclaimer" style={{ marginTop: 14 }}>
        Ask the patient for their exact Patient ID, shown on their dashboard and My QR Code page.
      </p>
    </div>
  );
}
