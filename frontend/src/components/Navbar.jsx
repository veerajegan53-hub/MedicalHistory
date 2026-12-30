import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Navbar() {
  const { auth, logout } = useAuth();
  const { language, changeLanguage, t } = useLanguage();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="navbar">
      <Link to="/" className="brand">🥭 {t('appName')}</Link>
      <nav>
        {!auth && (
          <>
            <Link to="/login">{t('login')}</Link>
            <Link to="/register">{t('register')}</Link>
          </>
        )}
        {auth && auth.role === 'patient' && (
          <Link to="/patient/dashboard">{t('patientPortal')}</Link>
        )}
        {auth && auth.role === 'doctor' && (
          <Link to="/doctor/dashboard">{t('doctorPortal')}</Link>
        )}
        {auth && <button onClick={handleLogout}>{t('logout')}</button>}
      </nav>
      <div className="lang-toggle">
        <button className={language === 'en' ? 'active' : ''} onClick={() => changeLanguage('en')}>English</button>
        <button className={language === 'ta' ? 'active' : ''} onClick={() => changeLanguage('ta')}>தமிழ்</button>
      </div>
    </div>
  );
}
