-- =============================================================================
-- Fresh Wash (@Hindustan) — Hostel Laundry Tracker
-- 01_schema.sql : Supabase / PostgreSQL Schema
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom status enum matching the application workflow
DO $$ BEGIN
  CREATE TYPE laundry_status AS ENUM (
    'Dirty',
    'Washing',
    'Drying',
    'Ironing',
    'Ready to Deliver',
    'Collected'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 1. Students table
CREATE TABLE IF NOT EXISTS public.students (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id    UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  student_key     TEXT UNIQUE NOT NULL,           -- e.g. 'hindustan_a__101'
  hostel_name     TEXT NOT NULL,
  full_name       TEXT NOT NULL,
  room_number     TEXT NOT NULL CHECK (room_number ~ '^\d+$'),
  password_hint   TEXT NOT NULL,                  -- uppercase default: HOSTELNAME + ROOM
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Laundry Staff table
CREATE TABLE IF NOT EXISTS public.staff (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id    UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  staff_key       TEXT UNIQUE NOT NULL,           -- e.g. 'staff_9876543210'
  full_name       TEXT NOT NULL,
  mobile_number   TEXT UNIQUE NOT NULL CHECK (mobile_number ~ '^\d{10}$'),
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Administration table
CREATE TABLE IF NOT EXISTS public.admins (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id    UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  admin_key       TEXT UNIQUE NOT NULL,           -- e.g. 'admin_9998887776'
  full_name       TEXT NOT NULL,
  mobile_number   TEXT UNIQUE NOT NULL CHECK (mobile_number ~ '^\d{10}$'),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Laundry Records table
CREATE TABLE IF NOT EXISTS public.laundry_records (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  record_code         TEXT UNIQUE NOT NULL,       -- e.g. 'FW-2026-0001'
  student_id          UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  student_name        TEXT NOT NULL,
  hostel_name         TEXT NOT NULL,
  room_number         TEXT NOT NULL,
  qty_shirts          INTEGER NOT NULL DEFAULT 0 CHECK (qty_shirts >= 0),
  qty_pants           INTEGER NOT NULL DEFAULT 0 CHECK (qty_pants >= 0),
  qty_tshirts         INTEGER NOT NULL DEFAULT 0 CHECK (qty_tshirts >= 0),
  qty_shorts          INTEGER NOT NULL DEFAULT 0 CHECK (qty_shorts >= 0),
  qty_other           INTEGER NOT NULL DEFAULT 0 CHECK (qty_other >= 0),
  total_clothes       INTEGER GENERATED ALWAYS AS (qty_shirts + qty_pants + qty_tshirts + qty_shorts + qty_other) STORED,
  status              laundry_status NOT NULL DEFAULT 'Dirty',
  collected           BOOLEAN NOT NULL DEFAULT FALSE,
  assigned_staff_id   UUID REFERENCES public.staff(id) ON DELETE SET NULL,
  assigned_staff_name TEXT,
  staff_mobile        TEXT,
  staff_note          TEXT,
  photo_url           TEXT,
  submitted_date      DATE NOT NULL DEFAULT CURRENT_DATE,
  collected_at        TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Status Audit Log table
CREATE TABLE IF NOT EXISTS public.laundry_status_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id       UUID NOT NULL REFERENCES public.laundry_records(id) ON DELETE CASCADE,
  previous_status laundry_status,
  new_status      laundry_status NOT NULL,
  changed_by_role TEXT NOT NULL CHECK (changed_by_role IN ('student', 'staff', 'admin')),
  changed_by_name TEXT,
  note            TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast dashboard & search queries
CREATE INDEX IF NOT EXISTS idx_laundry_student_id ON public.laundry_records(student_id);
CREATE INDEX IF NOT EXISTS idx_laundry_status ON public.laundry_records(status);
CREATE INDEX IF NOT EXISTS idx_laundry_room ON public.laundry_records(room_number);
CREATE INDEX IF NOT EXISTS idx_laundry_submitted_date ON public.laundry_records(submitted_date DESC);

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_students_updated_at ON public.students;
CREATE TRIGGER trg_students_updated_at BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_staff_updated_at ON public.staff;
CREATE TRIGGER trg_staff_updated_at BEFORE UPDATE ON public.staff
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_admins_updated_at ON public.admins;
CREATE TRIGGER trg_admins_updated_at BEFORE UPDATE ON public.admins
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_laundry_records_updated_at ON public.laundry_records;
CREATE TRIGGER trg_laundry_records_updated_at BEFORE UPDATE ON public.laundry_records
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
