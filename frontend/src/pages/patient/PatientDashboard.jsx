import React, { useEffect, useState } from 'react';
import client from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';

export default function PatientDashboard() {
  const { auth } = useAuth();
  const { t } = useLanguage();
  const [profile, setProfile] = useState(null);
  const [consultations, setConsultations] = useState([]);

  useEffect(() => {
    client.get('/patients/me').then((res) => setProfile(res.data)).catch(() => {});
    client.get('/patients/me/consultations').then((res) => setConsultations(res.data)).catch(() => {});
  }, []);

  return (
    <div>
      <div className="card">
        <h2>{t('welcome')}, {profile?.full_name || auth?.profile?.fullName}</h2>
        <p>{t('patientPortal')} ID: <strong>{profile?.display_id || auth?.profile?.displayId}</strong></p>
      </div>
      <div className="card">
        <h3>{t('doctorAdded')} - {t('addConsultation')}</h3>
        {consultations.length === 0 && <p>{t('noHistory')}</p>}
        {consultations.map((c) => (
          <div key={c.consultation_id} style={{ borderBottom: '1px solid #eee', padding: '8px 0' }}>
            <span className="badge doctor">{t('doctorAdded')}</span>
            <p><strong>{c.doctor_name}</strong> - {new Date(c.created_at).toLocaleDateString()}</p>
            <p>{c.notes}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
