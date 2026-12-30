import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Home() {
  const { t } = useLanguage();
  return (
    <div className="container">
      <div className="card" style={{ textAlign: 'center' }}>
        <h1>🥭 {t('appName')}</h1>
        <p>{t('tagline')}</p>
        <div className="grid" style={{ marginTop: 20 }}>
          <Link to="/login" className="card">
            <h3>{t('patientPortal')}</h3>
            <p>{t('login')} / {t('register')}</p>
          </Link>
          <Link to="/doctor/login" className="card">
            <h3>{t('doctorPortal')}</h3>
            <p>{t('login')} / {t('register')}</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
