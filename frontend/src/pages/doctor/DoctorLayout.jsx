import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext.jsx';

export default function DoctorLayout() {
  const { t } = useLanguage();
  const tabs = [
    { to: '/doctor/dashboard', label: t('dashboard') },
    { to: '/doctor/scan', label: t('scanPatientQr') },
    { to: '/doctor/search-id', label: t('searchPatientId') },
    { to: '/doctor/access-history', label: t('accessHistory') },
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
