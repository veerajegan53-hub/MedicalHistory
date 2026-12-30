import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import client from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Alert from '../../components/Alert.jsx';

const initialForm = {
  fullName: '', dateOfBirth: '', gender: '', phoneNumber: '',
  address: '', emergencyContactName: '', emergencyContactPhone: '',
  email: '', password: '', preferredLanguage: 'en',
};

export default function PatientRegister() {
  const { t, language } = useLanguage();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ ...initialForm, preferredLanguage: language });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await client.post('/auth/patient/register', form);
      login(res.data.token, 'patient', res.data.patient);
      navigate('/patient/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 520 }}>
      <div className="card">
        <h2>{t('patientPortal')} - {t('register')}</h2>
        <Alert message={error} />
        <form onSubmit={handleSubmit}>
          <div><label>{t('fullName')}</label><input required value={form.fullName} onChange={update('fullName')} /></div>
          <div><label>{t('phoneNumber')}</label><input required value={form.phoneNumber} onChange={update('phoneNumber')} /></div>
          <div><label>{t('password')}</label><input required type="password" value={form.password} onChange={update('password')} /></div>
          <div><label>{t('dateOfBirth')}</label><input type="date" value={form.dateOfBirth} onChange={update('dateOfBirth')} /></div>
          <div>
            <label>{t('gender')}</label>
            <select value={form.gender} onChange={update('gender')}>
              <option value="">--</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div><label>{t('address')}</label><input value={form.address} onChange={update('address')} /></div>
          <div><label>{t('emergencyContactName')}</label><input value={form.emergencyContactName} onChange={update('emergencyContactName')} /></div>
          <div><label>{t('emergencyContactPhone')}</label><input value={form.emergencyContactPhone} onChange={update('emergencyContactPhone')} /></div>
          <div><label>{t('email')}</label><input type="email" value={form.email} onChange={update('email')} /></div>
          <div>
            <label>{t('languageSettings')}</label>
            <select value={form.preferredLanguage} onChange={update('preferredLanguage')}>
              <option value="en">English</option>
              <option value="ta">தமிழ்</option>
            </select>
          </div>
          <button className="primary" type="submit" disabled={loading}>
            {loading ? t('loading') : t('submit')}
          </button>
        </form>
        <p style={{ marginTop: 14 }}>
          <Link to="/login">{t('login')}</Link>
        </p>
      </div>
    </div>
  );
}
