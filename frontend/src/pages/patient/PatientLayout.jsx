import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext.jsx';

export default function PatientLayout() {
  const { t } = useLanguage();
  const tabs = [
    { to: '/patient/dashboard', label: t('dashboard') },
    { to: '/patient/profile', label: t('myProfile') },
    { to: '/patient/history', label: t('medicalHistory') },
    { to: '/patient/reports', label: t('medicalReports') },
    { to: '/patient/summary', label: t('aiSummary') },
    { to: '/patient/qr', label: t('myQrCode') },
  ];
  return (
    <div className="container">
      <div className="portal-tabs">
        {tabs.map((tab) => (
          <NavLink key={tab.to} to={tab.to} className={({ isActive }) => (isActive ? 'active' : '')}>
            {tab.label}
          </NavLink>
        ))}
      </div>
      <Outlet />
    </div>
  );
}
