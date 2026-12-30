import React, { useEffect, useState } from 'react';
import client from '../../api/client.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Alert from '../../components/Alert.jsx';

export default function PatientQr() {
  const { t } = useLanguage();
  const [qrImage, setQrImage] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    client.get('/patients/me/qr')
      .then((res) => setQrImage(res.data.qrImage))
      .catch((err) => setError(err.response?.data?.error || 'Could not load QR code.'));
  }, []);

  const handlePrint = () => window.print();

  return (
    <div className="card qr-box">
      <h2>{t('myQrCode')}</h2>
      <Alert type="error" message={error} />
      {qrImage && (
        <>
          <img src={qrImage} alt="Patient QR Code" />
          <p>Show this QR code to your doctor for secure access to your records.</p>
          <button className="secondary" onClick={handlePrint}>Print / Download</button>
        </>
      )}
      {!qrImage && !error && <p>{t('loading')}</p>}
    </div>
  );
}
