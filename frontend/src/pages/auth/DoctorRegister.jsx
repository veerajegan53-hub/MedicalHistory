import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import client from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Alert from '../../components/Alert.jsx';

const initialForm = {
  fullName: '', phoneNumber: '', email: '', specialization: '',
  registrationNumber: '', hospitalAffiliation: '', password: '',
};

export default function DoctorRegister() {
  const { t } = useLanguage();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await client.post('/auth/doctor/register', form);
      login(res.data.token, 'doctor', res.data.doctor);
      navigate('/doctor/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 520 }}>
      <div className="card">
        <h2>{t('doctorPortal')} - {t('register')}</h2>
        <Alert message={error} />
        <form onSubmit={handleSubmit}>
          <div><label>{t('fullName')}</label><input required value={form.fullName} onChange={update('fullName')} /></div>
          <div><label>{t('phoneNumber')}</label><input required value={form.phoneNumber} onChange={update('phoneNumber')} /></div>
          <div><label>{t('password')}</label><input required type="password" value={form.password} onChange={update('password')} /></div>
          <div><label>{t('email')}</label><input type="email" value={form.email} onChange={update('email')} /></div>
          <div><label>Specialization</label><input value={form.specialization} onChange={update('specialization')} /></div>
          <div><label>Registration Number</label><input value={form.registrationNumber} onChange={update('registrationNumber')} /></div>
          <div><label>Hospital Affiliation</label><input value={form.hospitalAffiliation} onChange={update('hospitalAffiliation')} /></div>
          <button className="primary" type="submit" disabled={loading}>
            {loading ? t('loading') : t('submit')}
          </button>
        </form>
        <p style={{ marginTop: 14 }}>
          <Link to="/doctor/login">{t('login')}</Link>
        </p>
      </div>
    </div>
  );
}
