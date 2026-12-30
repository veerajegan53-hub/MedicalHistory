import React, { useEffect, useState } from 'react';
import client from '../../api/client.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Alert from '../../components/Alert.jsx';

const empty = {
  previousConditions: '', allergies: '', currentMedications: '',
  previousTreatments: '', otherNotes: '',
};

export default function PatientHistory() {
  const { t } = useLanguage();
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    client.get('/patients/me/history').then((res) => {
      if (res.data.length > 0) {
        const h = res.data[0];
        setForm({
          previousConditions: h.previous_conditions || '',
          allergies: h.allergies || '',
          currentMedications: h.current_medications || '',
          previousTreatments: h.previous_treatments || '',
          otherNotes: h.other_notes || '',
        });
      }
    });
  }, []);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setMessage('');
    try {
      await client.put('/patients/me/history', form);
      setMessage(t('save') + ' ✓');
    } catch (err) {
      setError(err.response?.data?.error || 'Save failed.');
    }
  };

  return (
    <div className="card">
      <h2>{t('medicalHistory')}</h2>
      <span className="badge patient">{t('patientAdded')}</span>
      <Alert type="error" message={error} />
      <Alert type="success" message={message} />
      <form onSubmit={handleSubmit} style={{ marginTop: 14 }}>
        <div><label>{t('previousConditions')}</label><textarea rows="2" value={form.previousConditions} onChange={update('previousConditions')} /></div>
        <div><label>{t('allergies')}</label><textarea rows="2" value={form.allergies} onChange={update('allergies')} /></div>
        <div><label>{t('currentMedications')}</label><textarea rows="2" value={form.currentMedications} onChange={update('currentMedications')} /></div>
        <div><label>{t('previousTreatments')}</label><textarea rows="2" value={form.previousTreatments} onChange={update('previousTreatments')} /></div>
        <div><label>{t('otherNotes')}</label><textarea rows="2" value={form.otherNotes} onChange={update('otherNotes')} /></div>
        <button className="primary" type="submit">{t('save')}</button>
      </form>
    </div>
  );
}
