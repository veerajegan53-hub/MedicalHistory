import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import client from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Alert from '../../components/Alert.jsx';

export default function DoctorLogin() {
  const { t } = useLanguage();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ phoneNumber: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await client.post('/auth/doctor/login', form);
      login(res.data.token, 'doctor', res.data.doctor);
      navigate('/doctor/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || t('loginFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 420 }}>
      <div className="card">
        <h2>{t('doctorPortal')} - {t('login')}</h2>
        <Alert message={error} />
        <form onSubmit={handleSubmit}>
          <div>
            <label>{t('phoneNumber')}</label>
            <input required value={form.phoneNumber}
              onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} />
          </div>
          <div>
            <label>{t('password')}</label>
            <input required type="password" value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <button className="primary" type="submit" disabled={loading}>
            {loading ? t('loading') : t('login')}
          </button>
        </form>
        <p style={{ marginTop: 14 }}>
          <Link to="/doctor/register">{t('register')}</Link>
        </p>
      </div>
    </div>
  );
}
