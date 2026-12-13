-- Schéma de la base du service métier, exécuté à la création du conteneur PostgreSQL.
-- Après modification : docker compose down -v && docker compose up -d
CREATE TABLE patients (
  id         UUID PRIMARY KEY,
  last_name  VARCHAR(100) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  email      VARCHAR(254) NOT NULL UNIQUE
);

CREATE TABLE doctors (
  id         UUID PRIMARY KEY,
  last_name  VARCHAR(100) NOT NULL,
  first_name VARCHAR(100) NOT NULL,

  -- Schedule version, to deal with concurrency
  version    INT NOT NULL DEFAULT 0
);

CREATE TABLE appointments (
  id         UUID PRIMARY KEY,
  doctor_id  UUID NOT NULL REFERENCES doctors (id),
  patient_id UUID NOT NULL REFERENCES patients (id),
  start_at   TIMESTAMPTZ NOT NULL,
  end_at     TIMESTAMPTZ NOT NULL,
  status     VARCHAR(10) NOT NULL CHECK (status IN ('Booked', 'Cancelled')),
  CHECK (start_at < end_at)
);

-- Load a doctor's schedule
CREATE INDEX appointments_doctor_idx ON appointments (doctor_id);

-- List a patient's appointments, in the order promised by the contract
CREATE INDEX appointments_patient_idx ON appointments (patient_id, start_at, id);

-- Demo data -------------------------------------------------------------------

INSERT INTO doctors (id, last_name, first_name)
VALUES (
  '11111111-1111-4111-8111-111111111111',
  'Martin',
  'Beatritz'
);

INSERT INTO patients (id, last_name, first_name, email)
VALUES (
  '22222222-2222-4222-8222-222222222222',
  'Dupont',
  'Nahia',
  'nahia.dupont@example.com'
);
