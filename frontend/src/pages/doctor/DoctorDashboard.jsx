import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../../api/client.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

export default function DoctorDashboard() {
  const { t } = useLanguage();
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    client.get('/doctors/me').then((res) => setProfile(res.data)).catch(() => {});
  }, []);

  return (
    <div>
      <div className="card">
        <h2>{t('welcome')}, Dr. {profile?.full_name}</h2>
        <p>Doctor ID: <strong>{profile?.display_id}</strong></p>
        {profile?.specialization && <p>{profile.specialization}</p>}
        {profile?.hospital_affiliation && <p>{profile.hospital_affiliation}</p>}
      </div>
      <div className="card">
        <h3>Access a Patient Record</h3>
        <p>Use either method below — both lead to the same authorized patient record.</p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link to="/doctor/scan" className="secondary" style={{ display: 'inline-block', padding: '10px 18px', borderRadius: 8, border: '1px solid #ff8a3d', textDecoration: 'none', color: '#e8641a' }}>
            {t('scanPatientQr')}
          </Link>
          <Link to="/doctor/search-id" className="secondary" style={{ display: 'inline-block', padding: '10px 18px', borderRadius: 8, border: '1px solid #ff8a3d', textDecoration: 'none', color: '#e8641a' }}>
            {t('searchPatientId')}
          </Link>
        </div>
      </div>
    </div>
  );
}
