import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import client from '../../api/client.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Alert from '../../components/Alert.jsx';

const SCANNER_ELEMENT_ID = 'qr-reader';

export default function DoctorScan() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [manualValue, setManualValue] = useState('');
  const [scannerActive, setScannerActive] = useState(false);
  const scannerRef = useRef(null);

  const handleScannedPayload = async (rawText) => {
    setError('');
    let qrValue = rawText;
    try {
      const parsed = JSON.parse(rawText);
      if (parsed.qr) qrValue = parsed.qr;
    } catch {
      // raw text wasn't JSON - use as-is (e.g. manual entry of the identifier)
    }
    try {
      const res = await client.post('/doctors/scan-qr', { qr: qrValue });
      navigate(`/doctor/patients/${res.data.patientId}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not recognize this QR code.');
    }
  };

  useEffect(() => {
    return () => {
      if (scannerRef.current && scannerActive) {
        scannerRef.current.stop().catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startScanner = async () => {
    setError('');
    try {
      const html5QrCode = new Html5Qrcode(SCANNER_ELEMENT_ID);
      scannerRef.current = html5QrCode;
      await html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: 250 },
        async (decodedText) => {
          await html5QrCode.stop();
          setScannerActive(false);
          handleScannedPayload(decodedText);
        },
        () => {} // ignore per-frame scan failures
      );
      setScannerActive(true);
    } catch (err) {
      setError('Could not access camera. You can enter the QR data manually below.');
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualValue.trim()) handleScannedPayload(manualValue.trim());
  };

  return (
    <div className="card">
      <h2>{t('scanPatientQr')}</h2>
      <Alert type="error" message={error} />
      <div id={SCANNER_ELEMENT_ID} style={{ width: '100%', maxWidth: 360, margin: '0 auto' }} />
      {!scannerActive && (
        <button className="primary" onClick={startScanner} style={{ marginTop: 12 }}>
          Start Camera Scan
        </button>
      )}

      <div style={{ marginTop: 24, borderTop: '1px solid #eee', paddingTop: 16 }}>
        <p>No camera available? Enter the QR identifier manually:</p>
        <form onSubmit={handleManualSubmit}>
          <input value={manualValue} onChange={(e) => setManualValue(e.target.value)} placeholder="QR identifier" />
          <button className="secondary" type="submit" style={{ marginTop: 10 }}>{t('submit')}</button>
        </form>
      </div>
    </div>
  );
}
