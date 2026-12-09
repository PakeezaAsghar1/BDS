-- ==============================================================================
-- Blood Donor Society (BDS) UET Narowal - Supabase Database Schema
-- Project ID: zrmajldxzdkokgayhsbg
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/zrmajldxzdkokgayhsbg/sql/new
-- ==============================================================================

-- 1A. DONOR USERS TABLE (Donor & Requester Login Accounts)
CREATE TABLE IF NOT EXISTS public.donor_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'donor', -- 'donor' or 'requester'
  campus TEXT DEFAULT 'UET Narowal Campus',
  department TEXT,
  student_batch TEXT,
  blood_group TEXT,
  donor_id TEXT UNIQUE, -- Sequential e.g. BDS-D-0001
  donor_profile_id TEXT,
  verification_status TEXT NOT NULL DEFAULT 'Pending', -- 'Verified', 'Pending', 'Rejected', 'Unverified'
  avatar_url TEXT,
  password_hash TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 1B. TEAM USERS TABLE (BDS Coordinator & Volunteer Portal Accounts)
CREATE TABLE IF NOT EXISTS public.team_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  campus TEXT DEFAULT 'UET Narowal Campus',
  department TEXT,
  student_batch TEXT,
  designation TEXT DEFAULT 'Team Coordinator Applicant',
  special_id TEXT UNIQUE, -- Sequential e.g. BDS-T-0001
  verification_status TEXT NOT NULL DEFAULT 'Pending', -- 'Verified', 'Pending', 'Rejected', 'Unverified'
  verification_notes TEXT,
  verified_by TEXT,
  verified_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'Active', -- 'Active', 'Suspended'
  avatar_url TEXT,
  password_hash TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 1C. ADMIN USERS TABLE (Executive Council Administrator Accounts)
CREATE TABLE IF NOT EXISTS public.admin_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  campus TEXT DEFAULT 'UET Narowal Campus',
  department TEXT DEFAULT 'Executive Council, UET Narowal',
  designation TEXT DEFAULT 'Executive Administrator',
  special_id TEXT UNIQUE, -- Sequential e.g. BDS-A-0001
  added_by TEXT,
  status TEXT NOT NULL DEFAULT 'Active', -- 'Active', 'Suspended'
  avatar_url TEXT,
  password_hash TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. DONORS DIRECTORY & SEARCH TABLE
CREATE TABLE IF NOT EXISTS public.donors (
  id TEXT PRIMARY KEY,
  donor_id TEXT UNIQUE, -- Sequential e.g. BDS-D-0001
  user_id TEXT,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT NOT NULL,
  blood_group TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Narowal',
  campus TEXT NOT NULL DEFAULT 'UET Narowal Campus',
  department TEXT,
  area TEXT,
  age INTEGER DEFAULT 21,
  gender TEXT DEFAULT 'Male',
  last_donation_date TEXT,
  availability_status TEXT NOT NULL DEFAULT 'Available', -- 'Available', 'Unavailable', 'Temporarily Ineligible'
  emergency_available BOOLEAN NOT NULL DEFAULT true,
  verification_status TEXT NOT NULL DEFAULT 'Verified', -- 'Verified', 'Pending', 'Rejected'
  verification_notes TEXT,
  verified_by TEXT,
  verified_at TIMESTAMPTZ,
  donation_count INTEGER NOT NULL DEFAULT 0,
  willing_to_travel_km INTEGER NOT NULL DEFAULT 20,
  notes TEXT,
  student_batch TEXT,
  affiliation TEXT DEFAULT 'Student',
  occupation TEXT,
  has_diseases BOOLEAN DEFAULT false,
  disease_details TEXT,
  has_donated_before BOOLEAN DEFAULT false,
  is_public BOOLEAN NOT NULL DEFAULT true,
  notifications_enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Safe column upgrades when running against an already-created Supabase database
ALTER TABLE public.donors ADD COLUMN IF NOT EXISTS donor_id TEXT;
ALTER TABLE public.donors ADD COLUMN IF NOT EXISTS department TEXT;
ALTER TABLE public.donors ADD COLUMN IF NOT EXISTS verification_notes TEXT;
ALTER TABLE public.donors ADD COLUMN IF NOT EXISTS verified_by TEXT;
ALTER TABLE public.donors ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS idx_donors_donor_id_unique ON public.donors(donor_id);

-- 3. BLOOD REQUESTS & TRACKING TABLE
CREATE TABLE IF NOT EXISTS public.blood_requests (
  id TEXT PRIMARY KEY,
  request_code TEXT UNIQUE NOT NULL,
  requester_id TEXT,
  requester_name TEXT NOT NULL,
  requester_phone TEXT NOT NULL,
  alternative_phone TEXT,
  relationship_to_patient TEXT DEFAULT 'Family Member',
  patient_name TEXT NOT NULL,
  patient_age INTEGER,
  blood_group TEXT NOT NULL,
  units_required INTEGER NOT NULL DEFAULT 1,
  hospital_name TEXT NOT NULL,
  hospital_city TEXT NOT NULL DEFAULT 'Narowal',
  hospital_campus_area TEXT,
  urgency TEXT NOT NULL DEFAULT 'Urgent', -- 'Critical', 'Urgent', 'Scheduled'
  required_date TEXT NOT NULL,
  required_time TEXT DEFAULT 'As soon as possible',
  case_description TEXT,
  status TEXT NOT NULL DEFAULT 'Submitted', -- 'Submitted', 'Under Review', 'Donor Search Active', 'Donor Found', 'Donation Confirmed', 'Completed', 'Cancelled'
  assigned_coordinator_id TEXT,
  assigned_coordinator_name TEXT,
  matched_donor_ids JSONB DEFAULT '[]'::jsonb,
  confirmed_donor_id TEXT,
  status_updates JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. EMERGENCY ALERTS & LIVE DISPATCH TABLE
CREATE TABLE IF NOT EXISTS public.emergency_alerts (
  id TEXT PRIMARY KEY,
  request_id TEXT REFERENCES public.blood_requests(id) ON DELETE CASCADE,
  patient_name TEXT NOT NULL,
  blood_group TEXT NOT NULL,
  hospital TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Narowal',
  contact_phone TEXT NOT NULL,
  units_needed INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT true,
  broadcast_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. CONTACT & INQUIRY MESSAGES TABLE
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New', -- 'New', 'In Review', 'Resolved'
  resolved_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. ARTICLES & KNOWLEDGE BASE TABLE
CREATE TABLE IF NOT EXISTS public.articles (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  summary TEXT,
  content TEXT NOT NULL,
  read_time TEXT DEFAULT '4 min read',
  author TEXT NOT NULL,
  author_role TEXT DEFAULT 'BDS Medical Contributor',
  author_email TEXT,
  author_phone TEXT,
  author_affiliation TEXT,
  author_verification_notes TEXT,
  author_cnic_or_roll TEXT,
  approval_status TEXT NOT NULL DEFAULT 'approved', -- 'approved', 'pending', 'rejected'
  rejection_reason TEXT,
  published_date TEXT NOT NULL,
  updated_date TEXT NOT NULL,
  tags JSONB DEFAULT '[]'::jsonb,
  featured_image TEXT,
  is_community_submission BOOLEAN DEFAULT false,
  submitted_at TIMESTAMPTZ,
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. EVENTS & CAMPAIGNS (UPCOMING & PAST)
CREATE TABLE IF NOT EXISTS public.events_campaigns (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  description TEXT,
  date TEXT NOT NULL,
  start_time TEXT DEFAULT '09:00 AM',
  end_time TEXT DEFAULT '04:00 PM',
  venue TEXT NOT NULL,
  campus TEXT NOT NULL DEFAULT 'UET Narowal Campus',
  city TEXT NOT NULL DEFAULT 'Narowal',
  target_units INTEGER NOT NULL DEFAULT 100,
  collected_units INTEGER NOT NULL DEFAULT 0,
  registered_count INTEGER NOT NULL DEFAULT 0,
  capacity INTEGER NOT NULL DEFAULT 150,
  status TEXT NOT NULL DEFAULT 'Upcoming', -- 'Upcoming', 'Ongoing', 'Completed', 'Cancelled'
  featured_image TEXT,
  organizer TEXT DEFAULT 'Blood Donor Society UET Narowal',
  eligibility_notes JSONB DEFAULT '[]'::jsonb,
  time_slots JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. CAMPAIGN REGISTRATIONS
CREATE TABLE IF NOT EXISTS public.campaign_registrations (
  id TEXT PRIMARY KEY,
  registration_code TEXT UNIQUE NOT NULL,
  campaign_id TEXT REFERENCES public.events_campaigns(id) ON DELETE CASCADE,
  campaign_title TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_email TEXT,
  user_phone TEXT NOT NULL,
  blood_group TEXT NOT NULL,
  time_slot TEXT,
  user_category TEXT,
  department TEXT,
  batch TEXT,
  status TEXT NOT NULL DEFAULT 'Registered',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. VOLUNTEERS TABLE
CREATE TABLE IF NOT EXISTS public.volunteers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  campus TEXT NOT NULL DEFAULT 'UET Narowal Campus',
  department TEXT NOT NULL,
  batch TEXT NOT NULL,
  skills JSONB DEFAULT '[]'::jsonb,
  preferred_role TEXT,
  statement TEXT,
  status TEXT NOT NULL DEFAULT 'Pending Review',
  applied_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. SUCCESS STORIES TABLE
CREATE TABLE IF NOT EXISTS public.success_stories (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  patient_reference TEXT NOT NULL,
  blood_group TEXT NOT NULL,
  hospital TEXT NOT NULL,
  story TEXT NOT NULL,
  donor_quote TEXT,
  recipient_quote TEXT,
  date TEXT NOT NULL,
  units_provided INTEGER NOT NULL DEFAULT 1,
  category TEXT NOT NULL DEFAULT 'Emergency Trauma',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  recipient_role TEXT,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'emergency',
  read BOOLEAN NOT NULL DEFAULT false,
  action_link TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- 12. AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  details TEXT NOT NULL,
  performer_name TEXT NOT NULL,
  performer_role TEXT NOT NULL,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  target_id TEXT,
  ip_address TEXT
);

-- ==============================================================================
-- INDEXES FOR FAST QUERIES & REAL-TIME SEARCH
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_donor_users_email ON public.donor_users(email);
CREATE INDEX IF NOT EXISTS idx_donor_users_donor_id ON public.donor_users(donor_id);
CREATE INDEX IF NOT EXISTS idx_team_users_email ON public.team_users(email);
CREATE INDEX IF NOT EXISTS idx_team_users_special_id ON public.team_users(special_id);
CREATE INDEX IF NOT EXISTS idx_admin_users_email ON public.admin_users(email);
CREATE INDEX IF NOT EXISTS idx_admin_users_special_id ON public.admin_users(special_id);
CREATE INDEX IF NOT EXISTS idx_donors_blood_group ON public.donors(blood_group);
CREATE INDEX IF NOT EXISTS idx_donors_city ON public.donors(city);
CREATE INDEX IF NOT EXISTS idx_donors_avail ON public.donors(availability_status);
CREATE INDEX IF NOT EXISTS idx_donors_emergency ON public.donors(emergency_available);
CREATE INDEX IF NOT EXISTS idx_requests_status ON public.blood_requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_blood ON public.blood_requests(blood_group);
CREATE INDEX IF NOT EXISTS idx_requests_urgency ON public.blood_requests(urgency);
CREATE INDEX IF NOT EXISTS idx_articles_slug ON public.articles(slug);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON public.events_campaigns(status);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Permissive policies for the web client anon API key
-- ==============================================================================
ALTER TABLE public.donor_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blood_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.volunteers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.success_stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
  -- Donor Users
  DROP POLICY IF EXISTS "Public access donor_users" ON public.donor_users;
  CREATE POLICY "Public access donor_users" ON public.donor_users FOR ALL USING (true) WITH CHECK (true);

  -- Team Users
  DROP POLICY IF EXISTS "Public access team_users" ON public.team_users;
  CREATE POLICY "Public access team_users" ON public.team_users FOR ALL USING (true) WITH CHECK (true);

  -- Admin Users
  DROP POLICY IF EXISTS "Public access admin_users" ON public.admin_users;
  CREATE POLICY "Public access admin_users" ON public.admin_users FOR ALL USING (true) WITH CHECK (true);

  -- Donors
  DROP POLICY IF EXISTS "Public access donors" ON public.donors;
  CREATE POLICY "Public access donors" ON public.donors FOR ALL USING (true) WITH CHECK (true);
  
  -- Blood Requests
  DROP POLICY IF EXISTS "Public access requests" ON public.blood_requests;
  CREATE POLICY "Public access requests" ON public.blood_requests FOR ALL USING (true) WITH CHECK (true);

  -- Emergency Alerts
  DROP POLICY IF EXISTS "Public access emergency" ON public.emergency_alerts;
  CREATE POLICY "Public access emergency" ON public.emergency_alerts FOR ALL USING (true) WITH CHECK (true);

  -- Contact Messages
  DROP POLICY IF EXISTS "Public access contact" ON public.contact_messages;
  CREATE POLICY "Public access contact" ON public.contact_messages FOR ALL USING (true) WITH CHECK (true);

  -- Articles
  DROP POLICY IF EXISTS "Public access articles" ON public.articles;
  CREATE POLICY "Public access articles" ON public.articles FOR ALL USING (true) WITH CHECK (true);

  -- Events & Campaigns
  DROP POLICY IF EXISTS "Public access events" ON public.events_campaigns;
  CREATE POLICY "Public access events" ON public.events_campaigns FOR ALL USING (true) WITH CHECK (true);

  -- Registrations
  DROP POLICY IF EXISTS "Public access reg" ON public.campaign_registrations;
  CREATE POLICY "Public access reg" ON public.campaign_registrations FOR ALL USING (true) WITH CHECK (true);

  -- Volunteers
  DROP POLICY IF EXISTS "Public access volunteers" ON public.volunteers;
  CREATE POLICY "Public access volunteers" ON public.volunteers FOR ALL USING (true) WITH CHECK (true);

  -- Success Stories
  DROP POLICY IF EXISTS "Public access stories" ON public.success_stories;
  CREATE POLICY "Public access stories" ON public.success_stories FOR ALL USING (true) WITH CHECK (true);

  -- Notifications
  DROP POLICY IF EXISTS "Public access notif" ON public.notifications;
  CREATE POLICY "Public access notif" ON public.notifications FOR ALL USING (true) WITH CHECK (true);

  -- Audit Logs
  DROP POLICY IF EXISTS "Public access audit" ON public.audit_logs;
  CREATE POLICY "Public access audit" ON public.audit_logs FOR ALL USING (true) WITH CHECK (true);
END $$;

-- ==============================================================================
-- INITIAL SEED DATA (BDS UET Narowal Initial Real-World Baseline)
-- ==============================================================================

-- Migrate any existing rows from legacy public.users table (if present)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'users'
  ) THEN
    INSERT INTO public.admin_users (id, email, name, phone, campus, department, designation, special_id, avatar_url, password_hash, created_at, updated_at)
    SELECT id, email, name, phone, campus, department, COALESCE(student_batch, 'Executive Administrator'), special_id, avatar_url, password_hash, created_at, updated_at
    FROM public.users
    WHERE role = 'admin'
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.team_users (id, email, name, phone, campus, department, student_batch, special_id, verification_status, avatar_url, password_hash, created_at, updated_at)
    SELECT id, email, name, phone, campus, department, student_batch, special_id, CASE WHEN special_id IS NOT NULL THEN 'Verified' ELSE 'Pending' END, avatar_url, password_hash, created_at, updated_at
    FROM public.users
    WHERE role IN ('coordinator', 'team')
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.donor_users (id, email, name, phone, role, campus, department, student_batch, donor_profile_id, avatar_url, password_hash, created_at, updated_at)
    SELECT id, email, name, phone, role, campus, department, student_batch, donor_profile_id, avatar_url, password_hash, created_at, updated_at
    FROM public.users
    WHERE role IN ('donor', 'requester')
    ON CONFLICT (id) DO NOTHING;

    -- Remove legacy combined users table now that all accounts are separated
    DROP TABLE IF EXISTS public.users;
  END IF;
END $$;

-- Normalize any legacy random/non-sequential demo IDs from earlier installs
UPDATE public.admin_users SET special_id = 'BDS-A-0001' WHERE id = 'u-admin' AND (special_id IS NULL OR special_id = 'BDS-PATRON-01');
UPDATE public.team_users SET special_id = 'BDS-T-0001' WHERE id = 'u-coord' AND (special_id IS NULL OR special_id = 'BDS-COORD-2026');
UPDATE public.donor_users SET donor_id = 'BDS-D-0001' WHERE id = 'u-donor-1' AND (donor_id IS NULL OR donor_id = 'BDS-DNR-101');

-- Seed Admin Users
INSERT INTO public.admin_users (id, email, name, phone, campus, department, designation, special_id, status)
VALUES
  ('u-admin', 'president.bds@narowal.uet.edu.pk', 'Engr. Haris Tariq', '+92 300 8472910', 'UET Narowal Campus', 'Electrical Engineering, UET Narowal', 'Executive President / Patron', 'BDS-A-0001', 'Active')
ON CONFLICT (id) DO NOTHING;

-- Seed Team Users
INSERT INTO public.team_users (id, email, name, phone, campus, department, designation, special_id, verification_status, status)
VALUES
  ('u-coord', 'coordinator.emergency@narowal.uet.edu.pk', 'Fatima Noor', '+92 321 4458921', 'UET Narowal Campus', 'Computer Science, UET Narowal', 'Emergency Blood Coordinator', 'BDS-T-0001', 'Verified', 'Active')
ON CONFLICT (id) DO NOTHING;

-- Seed Donor Users
INSERT INTO public.donor_users (id, email, name, phone, role, campus, department, donor_id, verification_status)
VALUES
  ('u-donor-1', 'zain.abideen@student.uet.edu.pk', 'Zain Ul Abideen', '+92 312 9901842', 'donor', 'UET Narowal Campus', 'Mechanical Engineering, UET Narowal', 'BDS-D-0001', 'Verified')
ON CONFLICT (id) DO NOTHING;

-- Seed Donors
INSERT INTO public.donors (
  id, user_id, name, email, phone, blood_group, city, campus, area, age, gender,
  availability_status, emergency_available, verification_status,
  donation_count, willing_to_travel_km, student_batch, affiliation, is_public
)
VALUES
  ('donor-real-01', 'u-donor-real-01', 'Muhammad Hamza', 'muhammad.hamza.me25@student.uet.edu.pk', '0340-3300032', 'B+', 'Lahore', 'UET Narowal Campus', 'Lahore', 20, 'Male', 'Available', true, 'Verified', 5, 25, 'ME-25', 'Student', true),
  ('donor-real-02', 'u-donor-real-02', 'Talha Akbar', 'talha.akbar.me25@student.uet.edu.pk', '0321-3856437', 'B+', 'Khushab', 'UET Narowal Campus', 'Khushab', 20, 'Male', 'Available', true, 'Verified', 3, 25, 'ME-25', 'Student', true),
  ('donor-real-03', 'u-donor-real-03', 'Asadullah', 'asadullah.me25@student.uet.edu.pk', '0344-6356951', 'B+', 'Narowal', 'UET Narowal Campus', 'UET Narowal Campus', 20, 'Male', 'Available', true, 'Verified', 4, 20, 'ME-25', 'Student', true),
  ('donor-real-04', 'u-donor-real-04', 'Mateen', 'mateen.me25@student.uet.edu.pk', '0300-7948907', 'B+', 'Narowal', 'UET Narowal Campus', 'UET Narowal Campus', 20, 'Male', 'Available', true, 'Verified', 2, 20, 'ME-25', 'Student', true),
  ('donor-real-05', 'u-donor-real-05', 'Rai Ahsan', 'rai.ahsan.me25@student.uet.edu.pk', '0308-6218204', 'A+', 'Narowal', 'UET Narowal Campus', 'UET Narowal Campus', 20, 'Male', 'Available', true, 'Verified', 6, 20, 'ME-25', 'Student', true),
  ('donor-real-06', 'u-donor-real-06', 'Muhammad Salman', 'muhammad.salman.me24@student.uet.edu.pk', '0320-7079224', 'A+', 'Sialkot', 'UET Narowal Campus', 'Sialkot', 21, 'Male', 'Available', true, 'Verified', 4, 25, 'ME-24', 'Student', true),
  ('donor-real-07', 'u-donor-real-07', 'Abdul Qadoos', 'abdul.qadoos.me24@student.uet.edu.pk', '0336-0935930', 'A+', 'Chawinda', 'UET Narowal Campus', 'Chawinda', 21, 'Male', 'Available', true, 'Verified', 7, 25, 'ME-24', 'Student', true),
  ('donor-real-08', 'u-donor-real-08', 'Aftab Ahmed', 'aftab.ahmed.civ25@student.uet.edu.pk', '0303-8504752', 'AB+', 'Okada', 'UET Narowal Campus', 'Okada', 20, 'Male', 'Available', true, 'Verified', 3, 20, 'CIV-25', 'Student', true),
  ('donor-real-09', 'u-donor-real-09', 'Shahnam Mughal', 'shahnam.mughal.me25@student.uet.edu.pk', '0328-7434430', 'AB+', 'Narowal', 'UET Narowal Campus', 'Narowal', 20, 'Male', 'Available', true, 'Verified', 5, 20, 'ME-25', 'Student', true),
  ('donor-real-10', 'u-donor-real-10', 'Roman Khan', 'roman.khan@student.uet.edu.pk', '0302-6884377', 'O+', 'Narowal', 'UET Narowal Campus', 'UET Narowal Campus', 21, 'Male', 'Available', true, 'Verified', 4, 20, NULL, 'Student', true),
  ('donor-real-11', 'u-donor-real-11', 'Muhammad Ali', 'muhammad.ali@student.uet.edu.pk', '0310-4802972', 'O+', 'Narowal', 'UET Narowal Campus', 'Narowal', 21, 'Male', 'Available', true, 'Verified', 6, 20, NULL, 'Student', true),
  ('donor-real-12', 'u-donor-real-12', 'Ali Raza', 'ali.raza.me24@student.uet.edu.pk', '0326-6465271', 'O+', 'Arif Wala', 'UET Narowal Campus', 'Arif Wala', 21, 'Male', 'Available', true, 'Verified', 8, 25, 'ME-24', 'Student', true),
  ('donor-real-13', 'u-donor-real-13', 'Sohaib Zafar', 'sohaib.zafar@student.uet.edu.pk', '0325-8963394', 'O+', 'Narowal', 'UET Narowal Campus', 'UET Narowal Campus', 21, 'Male', 'Available', true, 'Verified', 3, 20, NULL, 'Student', true),
  ('donor-real-14', 'u-donor-real-14', 'Uzair', 'uzair.me24@student.uet.edu.pk', '0343-0502446', 'O-', 'Narowal', 'UET Narowal Campus', 'UET Narowal Campus', 21, 'Male', 'Available', true, 'Verified', 5, 25, 'ME-24', 'Student', true)
ON CONFLICT (id) DO NOTHING;

-- Seed Blood Requests
INSERT INTO public.blood_requests (
  id, request_code, requester_name, requester_phone, patient_name, patient_age, 
  blood_group, units_required, hospital_name, hospital_city, urgency, required_date, 
  case_description, status, assigned_coordinator_name
)
VALUES 
  ('req-001', 'BDS-2026-N01', 'Tariq Mehmood', '+92 300 7891234', 'Zainab Bibi', 32, 'O-', 2, 'DHQ Hospital (Narowal)', 'Narowal', 'Critical', '2026-10-23', 'Post-partum hemorrhage emergency surgery. Need immediate matched O- donors.', 'Donor Search Active', 'Fatima Noor'),
  ('req-002', 'BDS-2026-N02', 'Nadeem Akhtar', '+92 321 6549870', 'Rehan (Thalassemia Patient)', 7, 'B+', 1, 'Sughra Shafi Medical Complex (Narowal)', 'Narowal', 'Urgent', '2026-10-24', 'Routine bi-weekly transfusion for registered pediatric thalassemia patient.', 'Donor Found', 'Engr. Haris Tariq'),
  ('req-003', 'BDS-2026-N03', 'Kashif Ali', '+92 333 4455667', 'Muhammad Iqbal', 58, 'A+', 2, 'Christian Hospital Narowal', 'Narowal', 'Scheduled', '2026-10-25', 'Elective orthopedic surgery scheduled for Sunday morning.', 'Submitted', NULL)
ON CONFLICT (id) DO NOTHING;

-- Seed Emergency Alert
INSERT INTO public.emergency_alerts (
  id, request_id, patient_name, blood_group, hospital, city, contact_phone, units_needed, is_active, broadcast_notes
)
VALUES 
  ('emg-001', 'req-001', 'Zainab Bibi', 'O-', 'DHQ Hospital (Narowal)', 'Narowal', '+92 300 7891234', 2, true, 'CRITICAL: Immediate O- Negative donors needed at DHQ Emergency OT!')
ON CONFLICT (id) DO NOTHING;

-- Seed Events / Campaigns
INSERT INTO public.events_campaigns (
  id, slug, title, subtitle, description, date, start_time, end_time, venue, campus, city, target_units, collected_units, registered_count, capacity, status, featured_image
)
VALUES 
  ('camp-001', 'annual-uet-narowal-blood-drive-2026', 'Annual Grand UET Narowal Blood Drive 2026', 'Organized with DHQ Hospital Narowal at UET Narowal Campus Lawn', 'Flagship blood donation mega-camp organized by BDS UET Narowal with certified transfusion specialists. Free screening and verified certificates provided.', '2026-09-15', '09:00 AM', '05:00 PM', 'Main Campus Lawn & Student Affairs Center', 'UET Narowal Campus', 'Narowal', 300, 0, 124, 350, 'Upcoming', 'https://images.unsplash.com/photo-1615461066841-6116e61058f4?auto=format&fit=crop&w=1200&q=80'),
  ('camp-002', 'cs-it-departmental-blood-drive-2026', 'Faculty of Computing & CS Blood Donation Camp', 'Organized with Sughra Shafi Medical Complex at Academic Block-B Foyer', 'Departmental donation camp hosted by BDS CS & IT Student Ambassadors. Features automated digital vitals screening and thalassemia carrier testing counseling.', '2026-10-28', '09:30 AM', '04:00 PM', 'Academic Block-B Main Foyer & Seminar Hall', 'UET Narowal Campus', 'Narowal', 160, 0, 52, 180, 'Upcoming', 'https://images.unsplash.com/photo-1536856136534-bb679c52a9aa?auto=format&fit=crop&w=1200&q=80'),
  ('camp-003', 'narowal-district-youth-emergency-drive', 'Narowal District Youth & Red Crescent Emergency Drive', 'Mass voluntary donation drive supporting DHQ Hospital Trauma Ward & Maternal Care', 'Joint campus-wide humanitarian initiative uniting UET engineering departments and Pakistan Red Crescent to build emergency reserves for regional trauma emergencies.', '2026-11-14', '09:00 AM', '05:00 PM', 'Sports Complex Gymnasium & Medical Wing', 'UET Narowal Campus', 'Narowal', 220, 0, 86, 250, 'Upcoming', 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80'),
  ('camp-004', 'spring-campus-blood-camp-2026', 'UET Narowal Spring Mega Blood Camp 2026', 'Organized with Red Crescent Narowal at Student Center', 'A record-breaking semester blood donation drive collecting 240 units for thalassemia warriors and local trauma centers.', '2026-03-20', '09:00 AM', '05:00 PM', 'Main Auditorium Hall, Admin Block, UET Narowal', 'UET Narowal Campus', 'Narowal', 200, 240, 260, 250, 'Completed', 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1200&q=80')
ON CONFLICT (id) DO NOTHING;

-- Seed Success Stories
INSERT INTO public.success_stories (
  id, title, patient_reference, blood_group, hospital, story, donor_quote, recipient_quote, date, units_provided, category
)
VALUES 
  ('story-001', '35 Minutes to Midnight: Saving Little Ahmed', 'Ahmed, 8-year-old Thalassemia patient', 'B+', 'Sughra Shafi Medical Complex (Narowal)', 'When Ahmed HB count plummeted to 4.2 g/dL during a severe anemia episode, BDS emergency hotline was dialed at 11:20 PM. Within 35 minutes, mechanical engineering student Zain arrived on a motorcycle and donated directly.', 'Seeing Ahmed smile when the bag was connected made every late-night ride worth it.', 'We thought we would have to rush to Lahore. UET boys saved our only child.', '2024-03-12', 1, 'Thalassemia Support'),
  ('story-002', 'Emergency Trauma Response for Road Accident Victim', 'Bashir Ahmed, 46, Farmer', 'O-', 'DHQ Hospital (Narowal)', 'Two critically injured accident victims arrived simultaneously at DHQ trauma room. Rare O- negative blood was completely out of stock. BDS emergency broadcast matched 3 UET electrical engineering students within 20 minutes.', 'As universal donors, we are on constant standby. Donating blood is our national duty.', 'Doctors said he wouldn’t have survived the night without those two pints.', '2024-02-18', 2, 'Emergency Trauma')
ON CONFLICT (id) DO NOTHING;

-- ==============================================================================
-- 13. EMAIL AUTOMATION QUEUE, DELIVERY TRACKING, PREFERENCES & IMMUTABLE AUDIT
-- (Synced with supabase/migrations/20261209_email_automation_workflow.sql)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.email_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'system',
  recipient_id TEXT,
  recipient_email TEXT NOT NULL,
  related_record_id TEXT,
  idempotency_key TEXT UNIQUE NOT NULL,
  event_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_essential BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.email_outbox (
  id TEXT PRIMARY KEY,
  event_id TEXT UNIQUE NOT NULL REFERENCES public.email_events(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'sent', 'failed', 'cancelled')),
  delivery_status TEXT NOT NULL DEFAULT 'queued' CHECK (
    delivery_status IN ('queued', 'accepted_by_provider', 'delivered', 'bounced', 'complained', 'failed', 'cancelled')
  ),
  retry_count INTEGER NOT NULL DEFAULT 0,
  max_retries INTEGER NOT NULL DEFAULT 5,
  next_retry_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  locked_at TIMESTAMPTZ,
  locked_by TEXT,
  sent_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  last_error TEXT,
  provider TEXT NOT NULL DEFAULT 'resend',
  provider_message_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.email_delivery_attempts (
  id TEXT PRIMARY KEY,
  outbox_id TEXT NOT NULL REFERENCES public.email_outbox(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL REFERENCES public.email_events(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL,
  status TEXT NOT NULL,
  http_status INTEGER,
  provider TEXT NOT NULL DEFAULT 'resend',
  provider_message_id TEXT,
  error_message TEXT,
  is_uncertain_outcome BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.email_preferences (
  user_id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  essential_security_enabled BOOLEAN NOT NULL DEFAULT true CHECK (essential_security_enabled = true),
  status_updates_enabled BOOLEAN NOT NULL DEFAULT true,
  event_reminders_enabled BOOLEAN NOT NULL DEFAULT true,
  announcements_enabled BOOLEAN NOT NULL DEFAULT true,
  admin_digests_enabled BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS admin_id TEXT;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS admin_name TEXT;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS entity_type TEXT;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS previous_status TEXT;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS new_status TEXT;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS result TEXT DEFAULT 'success';
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS failure_reason TEXT;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS is_duplicate_attempt BOOLEAN DEFAULT false;

CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Audit logs are strictly immutable and cannot be updated or deleted.';
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_log_mutation();
