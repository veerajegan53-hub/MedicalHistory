-- MedMango PostgreSQL Schema
-- Database starts completely empty. No seed/demo data.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =========================
-- PATIENTS
-- =========================
CREATE TABLE IF NOT EXISTS patients (
    patient_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    display_id VARCHAR(20) UNIQUE NOT NULL, -- human readable e.g. MM-2026-000001
    full_name VARCHAR(150) NOT NULL,
    date_of_birth DATE,
    gender VARCHAR(20),
    phone_number VARCHAR(20) UNIQUE NOT NULL,
    address TEXT,
    emergency_contact_name VARCHAR(150),
    emergency_contact_phone VARCHAR(20),
    email VARCHAR(150) UNIQUE,
    password_hash TEXT NOT NULL,
    preferred_language VARCHAR(5) NOT NULL DEFAULT 'en', -- 'en' or 'ta'
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================
-- DOCTORS
-- =========================
CREATE TABLE IF NOT EXISTS doctors (
    doctor_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    display_id VARCHAR(20) UNIQUE NOT NULL, -- e.g. DOC-2026-000001
    full_name VARCHAR(150) NOT NULL,
    phone_number VARCHAR(20) UNIQUE NOT NULL,
    email VARCHAR(150) UNIQUE,
    specialization VARCHAR(150),
    registration_number VARCHAR(100),
    hospital_affiliation VARCHAR(200),
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================
-- MEDICAL HISTORY (patient-entered, editable by patient only)
-- =========================
CREATE TABLE IF NOT EXISTS medical_history (
    history_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
    previous_conditions TEXT,
    allergies TEXT,
    current_medications TEXT,
    previous_treatments TEXT,
    other_notes TEXT,
    created_by VARCHAR(10) NOT NULL DEFAULT 'patient', -- 'patient' only for this table
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================
-- DOCTOR CONSULTATIONS (doctor-added, immutable append log, never overwrites patient data)
-- =========================
CREATE TABLE IF NOT EXISTS doctor_consultations (
    consultation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(doctor_id) ON DELETE CASCADE,
    notes TEXT NOT NULL,
    diagnosis TEXT,
    recommendations TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================
-- MEDICAL DOCUMENTS (uploaded files, patient or doctor)
-- =========================
CREATE TABLE IF NOT EXISTS medical_documents (
    document_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    stored_file_name VARCHAR(255) NOT NULL, -- name on disk
    file_type VARCHAR(50),
    document_type VARCHAR(50), -- lab_report, ecg, scan, prescription, other
    uploaded_by_role VARCHAR(10) NOT NULL CHECK (uploaded_by_role IN ('patient','doctor')),
    uploaded_by_id UUID NOT NULL, -- patient_id or doctor_id depending on role
    extracted_text TEXT, -- populated by Python AI service if applicable
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================
-- QR MAPPING
-- =========================
CREATE TABLE IF NOT EXISTS qr_mapping (
    qr_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
    secure_identifier VARCHAR(255) UNIQUE NOT NULL, -- random opaque token, not medical data
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================
-- ACCESS RECORDS (audit trail of doctor access to patient records)
-- =========================
CREATE TABLE IF NOT EXISTS access_records (
    access_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(doctor_id) ON DELETE CASCADE,
    access_status VARCHAR(20) NOT NULL DEFAULT 'granted', -- granted, denied
    accessed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================
-- AI SUMMARIES
-- =========================
CREATE TABLE IF NOT EXISTS ai_summaries (
    summary_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(patient_id) ON DELETE CASCADE,
    summary_text TEXT NOT NULL,
    language VARCHAR(5) NOT NULL DEFAULT 'en',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================
-- INDEXES
-- =========================
CREATE INDEX IF NOT EXISTS idx_medical_history_patient ON medical_history(patient_id);
CREATE INDEX IF NOT EXISTS idx_consultations_patient ON doctor_consultations(patient_id);
CREATE INDEX IF NOT EXISTS idx_consultations_doctor ON doctor_consultations(doctor_id);
CREATE INDEX IF NOT EXISTS idx_documents_patient ON medical_documents(patient_id);
CREATE INDEX IF NOT EXISTS idx_qr_patient ON qr_mapping(patient_id);
CREATE INDEX IF NOT EXISTS idx_access_patient ON access_records(patient_id);
CREATE INDEX IF NOT EXISTS idx_access_doctor ON access_records(doctor_id);
CREATE INDEX IF NOT EXISTS idx_summaries_patient ON ai_summaries(patient_id);
