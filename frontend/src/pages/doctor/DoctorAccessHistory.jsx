import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../../api/client.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

export default function DoctorAccessHistory() {
  const { t } = useLanguage();
  const [records, setRecords] = useState([]);

  useEffect(() => {
    client.get('/doctors/access-history').then((res) => setRecords(res.data));
  }, []);

  return (
    <div className="card">
      <h2>{t('accessHistory')}</h2>
      {records.length === 0 && <p>-</p>}
      {records.map((r) => (
        <div key={r.access_id} style={{ borderBottom: '1px solid #eee', padding: '8px 0' }}>
          <p>
            <Link to={`/doctor/patients/${r.patient_id || ''}`}>{r.patient_name}</Link>
            {' '}({r.patient_display_id}) - {new Date(r.accessed_at).toLocaleString()}
          </p>
        </div>
      ))}
    </div>
  );
}
