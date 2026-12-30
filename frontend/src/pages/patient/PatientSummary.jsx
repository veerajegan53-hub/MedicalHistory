import React, { useEffect, useState } from 'react';
import client from '../../api/client.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Alert from '../../components/Alert.jsx';

export default function PatientSummary() {
  const { t, language } = useLanguage();
  const [summaries, setSummaries] = useState([]);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);

  const loadSummaries = () => {
    client.get('/patients/me/summaries').then((res) => setSummaries(res.data));
  };

  useEffect(loadSummaries, []);

  const handleGenerate = async () => {
    setError('');
    setGenerating(true);
    try {
      await client.post('/ai/summary', { language });
      loadSummaries();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not generate summary.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div>
      <div className="card">
        <h2>{t('aiSummary')}</h2>
        <Alert type="error" message={error} />
        <button className="primary" onClick={handleGenerate} disabled={generating}>
          {generating ? t('loading') : t('generateSummary')}
        </button>
        <p className="disclaimer">{t('aiDisclaimer')}</p>
      </div>

      {summaries.length === 0 && (
        <div className="card"><p>{t('noSummary')}</p></div>
      )}

      {summaries.map((s) => (
        <div key={s.summary_id} className="card">
          <p style={{ whiteSpace: 'pre-wrap' }}>{s.summary_text}</p>
          <small>{new Date(s.created_at).toLocaleString()} ({s.language})</small>
        </div>
      ))}
    </div>
  );
}
