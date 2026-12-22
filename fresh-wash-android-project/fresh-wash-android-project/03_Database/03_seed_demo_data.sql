-- =============================================================================
-- Fresh Wash (@Hindustan) — Hostel Laundry Tracker
-- 03_seed_demo_data.sql : Demonstration Seed Data for Supabase
-- =============================================================================

INSERT INTO public.students (student_key, hostel_name, full_name, room_number, password_hint)
VALUES
  ('chozhan__101', 'CHOZHAN', 'Arun Kumar',   '101', 'CHOZHAN101'),
  ('chozhan__104', 'CHOZHAN', 'Priya Dharshini', '104', 'CHOZHAN104'),
  ('hindustanb__205', 'Hindustan B', 'Karthik Raja', '205', 'HINDUSTANB205')
ON CONFLICT (student_key) DO NOTHING;

INSERT INTO public.staff (staff_key, full_name, mobile_number)
VALUES
  ('staff_9876543210', 'Murugan S', '9876543210'),
  ('staff_9876501234', 'Lakshmi R', '9876501234')
ON CONFLICT (staff_key) DO NOTHING;

INSERT INTO public.admins (admin_key, full_name, mobile_number)
VALUES
  ('admin_9998887776', 'Hostel Warden', '9998887776')
ON CONFLICT (admin_key) DO NOTHING;

-- Sample Laundry Records
INSERT INTO public.laundry_records (
  record_code, student_id, student_name, hostel_name, room_number,
  qty_shirts, qty_pants, qty_tshirts, qty_shorts, qty_other,
  status, collected, assigned_staff_id, assigned_staff_name, staff_mobile, staff_note, submitted_date
)
SELECT
  'FW-2026-0001',
  s.id, s.full_name, s.hostel_name, s.room_number,
  3, 2, 2, 1, 0,
  'Washing', FALSE,
  st.id, st.full_name, st.mobile_number,
  'Separated white shirts for gentle wash.',
  CURRENT_DATE
FROM public.students s
JOIN public.staff st ON st.staff_key = 'staff_9876543210'
WHERE s.student_key = 'chozhan__101'
ON CONFLICT (record_code) DO NOTHING;

INSERT INTO public.laundry_records (
  record_code, student_id, student_name, hostel_name, room_number,
  qty_shirts, qty_pants, qty_tshirts, qty_shorts, qty_other,
  status, collected, assigned_staff_id, assigned_staff_name, staff_mobile, staff_note, submitted_date
)
SELECT
  'FW-2026-0002',
  s.id, s.full_name, s.hostel_name, s.room_number,
  2, 1, 3, 0, 1,
  'Ready to Deliver', FALSE,
  st.id, st.full_name, st.mobile_number,
  'Ironed and packed neatly for pickup.',
  CURRENT_DATE - INTERVAL '1 day'
FROM public.students s
JOIN public.staff st ON st.staff_key = 'staff_9876501234'
WHERE s.student_key = 'chozhan__104'
ON CONFLICT (record_code) DO NOTHING;

INSERT INTO public.laundry_records (
  record_code, student_id, student_name, hostel_name, room_number,
  qty_shirts, qty_pants, qty_tshirts, qty_shorts, qty_other,
  status, collected, assigned_staff_id, assigned_staff_name, staff_mobile, staff_note, submitted_date, collected_at
)
SELECT
  'FW-2026-0003',
  s.id, s.full_name, s.hostel_name, s.room_number,
  4, 2, 1, 2, 0,
  'Collected', TRUE,
  st.id, st.full_name, st.mobile_number,
  'Delivered to room 205.',
  CURRENT_DATE - INTERVAL '3 days',
  NOW() - INTERVAL '1 day'
FROM public.students s
JOIN public.staff st ON st.staff_key = 'staff_9876543210'
WHERE s.student_key = 'hindustanb__205'
ON CONFLICT (record_code) DO NOTHING;
