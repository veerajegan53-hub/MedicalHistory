import React, { useEffect, useState } from 'react';
import client from '../../api/client.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Alert from '../../components/Alert.jsx';

export default function PatientProfile() {
  const { t } = useLanguage();
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    client.get('/patients/me').then((res) => setForm(res.data));
  }, []);

  if (!form) return <p>{t('loading')}</p>;

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setMessage('');
    try {
      await client.put('/patients/me', {
        fullName: form.full_name,
        dateOfBirth: form.date_of_birth,
        gender: form.gender,
        address: form.address,
        emergencyContactName: form.emergency_contact_name,
        emergencyContactPhone: form.emergency_contact_phone,
        email: form.email,
        preferredLanguage: form.preferred_language,
      });
      setMessage(t('save') + ' ✓');
    } catch (err) {
      setError(err.response?.data?.error || 'Update failed.');
    }
  };

  return (
    <div className="card">
      <h2>{t('myProfile')}</h2>
      <Alert type="error" message={error} />
      <Alert type="success" message={message} />
      <form onSubmit={handleSubmit}>
        <div><label>{t('fullName')}</label><input value={form.full_name || ''} onChange={update('full_name')} /></div>
        <div><label>{t('dateOfBirth')}</label><input type="date" value={form.date_of_birth ? form.date_of_birth.slice(0,10) : ''} onChange={update('date_of_birth')} /></div>
        <div><label>{t('gender')}</label><input value={form.gender || ''} onChange={update('gender')} /></div>
        <div><label>{t('address')}</label><input value={form.address || ''} onChange={update('address')} /></div>
        <div><label>{t('emergencyContactName')}</label><input value={form.emergency_contact_name || ''} onChange={update('emergency_contact_name')} /></div>
        <div><label>{t('emergencyContactPhone')}</label><input value={form.emergency_contact_phone || ''} onChange={update('emergency_contact_phone')} /></div>
        <div><label>{t('email')}</label><input type="email" value={form.email || ''} onChange={update('email')} /></div>
        <button className="primary" type="submit">{t('save')}</button>
      </form>
    </div>
  );
}
