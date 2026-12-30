import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import Home from './pages/Home.jsx';
import PatientLogin from './pages/auth/PatientLogin.jsx';
import PatientRegister from './pages/auth/PatientRegister.jsx';
import DoctorLogin from './pages/auth/DoctorLogin.jsx';
import DoctorRegister from './pages/auth/DoctorRegister.jsx';

import PatientLayout from './pages/patient/PatientLayout.jsx';
import PatientDashboard from './pages/patient/PatientDashboard.jsx';
import PatientProfile from './pages/patient/PatientProfile.jsx';
import PatientHistory from './pages/patient/PatientHistory.jsx';
import PatientReports from './pages/patient/PatientReports.jsx';
import PatientSummary from './pages/patient/PatientSummary.jsx';
import PatientQr from './pages/patient/PatientQr.jsx';

import DoctorLayout from './pages/doctor/DoctorLayout.jsx';
import DoctorDashboard from './pages/doctor/DoctorDashboard.jsx';
import DoctorScan from './pages/doctor/DoctorScan.jsx';
import DoctorSearchId from './pages/doctor/DoctorSearchId.jsx';
import DoctorPatientRecord from './pages/doctor/DoctorPatientRecord.jsx';
import DoctorAccessHistory from './pages/doctor/DoctorAccessHistory.jsx';

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />

        {/* Patient auth */}
        <Route path="/login" element={<PatientLogin />} />
        <Route path="/register" element={<PatientRegister />} />

        {/* Doctor auth */}
        <Route path="/doctor/login" element={<DoctorLogin />} />
        <Route path="/doctor/register" element={<DoctorRegister />} />

        {/* Patient portal (protected) */}
        <Route
          path="/patient"
          element={<ProtectedRoute role="patient"><PatientLayout /></ProtectedRoute>}
        >
          <Route path="dashboard" element={<PatientDashboard />} />
          <Route path="profile" element={<PatientProfile />} />
          <Route path="history" element={<PatientHistory />} />
          <Route path="reports" element={<PatientReports />} />
          <Route path="summary" element={<PatientSummary />} />
          <Route path="qr" element={<PatientQr />} />
        </Route>

        {/* Doctor portal (protected) */}
        <Route
          path="/doctor"
          element={<ProtectedRoute role="doctor"><DoctorLayout /></ProtectedRoute>}
        >
          <Route path="dashboard" element={<DoctorDashboard />} />
          <Route path="scan" element={<DoctorScan />} />
          <Route path="search-id" element={<DoctorSearchId />} />
          <Route path="patients/:patientId" element={<DoctorPatientRecord />} />
          <Route path="access-history" element={<DoctorAccessHistory />} />
        </Route>

        <Route path="*" element={<Home />} />
      </Routes>
    </>
  );
}
