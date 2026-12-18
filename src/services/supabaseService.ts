import { supabase, checkSupabaseConnection } from '../lib/supabase';
import {
  Donor,
  BloodRequest,
  Campaign,
  CampaignRegistration,
  Volunteer,
  Article,
  SuccessStory,
  FAQItem,
  NotificationItem,
  AuditLog,
  User,
  UserRole,
  RequestStatus,
  DonorAvailability,
  VerificationStatus,
  BloodGroup,
  DonationRecord,
} from '../types';

export interface SupabaseContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'New' | 'In Review' | 'Resolved';
  resolved_by?: string;
  created_at: string;
}

export interface SupabaseEmergencyAlert {
  id: string;
  request_id?: string;
  patient_name: string;
  blood_group: BloodGroup;
  hospital: string;
  city: string;
  contact_phone: string;
  units_needed: number;
  is_active: boolean;
  broadcast_notes?: string;
  created_at: string;
}

// -----------------------------------------------------------------------------
// HELPER: Convert between DB column names (snake_case) & App Types (camelCase)
// -----------------------------------------------------------------------------

export function mapDonorFromDb(row: any): Donor {
  return {
    id: row.id,
    donorId: row.donor_id || undefined,
    userId: row.user_id || '',
    name: row.name,
    email: row.email || '',
    phone: row.phone,
    bloodGroup: row.blood_group as BloodGroup,
    city: row.city || 'Narowal',
    campus: row.campus || 'UET Narowal Campus',
    department: row.department || undefined,
    area: row.area || '',
    age: Number(row.age) || 21,
    gender: (row.gender as any) || 'Male',
    lastDonationDate: row.last_donation_date || undefined,
    availabilityStatus: (row.availability_status as DonorAvailability) || 'Available',
    emergencyAvailable: Boolean(row.emergency_available),
    verificationStatus: (row.verification_status as VerificationStatus) || 'Pending',
    verificationNotes: row.verification_notes || undefined,
    verifiedBy: row.verified_by || undefined,
    verifiedAt: row.verified_at || undefined,
    donationCount: Number(row.donation_count) || 0,
    willingToTravelKm: Number(row.willing_to_travel_km) || 20,
    notes: row.notes || undefined,
    studentBatch: row.student_batch || undefined,
    affiliation: row.affiliation || 'Student',
    occupation: row.occupation || undefined,
    hasDiseases: Boolean(row.has_diseases),
    diseaseDetails: row.disease_details || undefined,
    hasDonatedBefore: Boolean(row.has_donated_before),
    isPublic: row.is_public !== false,
    notificationsEnabled: row.notifications_enabled !== false,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

export function mapDonorToDb(d: Partial<Donor>): any {
  return {
    id: d.id,
    donor_id: d.donorId,
    user_id: d.userId,
    name: d.name,
    email: d.email,
    phone: d.phone,
    blood_group: d.bloodGroup,
    city: d.city || 'Narowal',
    campus: d.campus || 'UET Narowal Campus',
    department: d.department,
    area: d.area,
    age: d.age,
    gender: d.gender,
    last_donation_date: d.lastDonationDate,
    availability_status: d.availabilityStatus || 'Available',
    emergency_available: d.emergencyAvailable !== false,
    verification_status: d.verificationStatus || 'Pending',
    verification_notes: d.verificationNotes,
    verified_by: d.verifiedBy,
    verified_at: d.verifiedAt,
    donation_count: d.donationCount || 0,
    willing_to_travel_km: d.willingToTravelKm || 20,
    notes: d.notes,
    student_batch: d.studentBatch,
    affiliation: d.affiliation || 'Student',
    occupation: d.occupation,
    has_diseases: d.hasDiseases || false,
    disease_details: d.diseaseDetails,
    has_donated_before: d.hasDonatedBefore || false,
    is_public: d.isPublic !== false,
    notifications_enabled: d.notificationsEnabled !== false,
    updated_at: new Date().toISOString(),
  };
}

export function mapRequestFromDb(row: any): BloodRequest {
  const rawDesc: string = row.case_description || '';
  let cleanDesc = rawDesc;
  let attendantBloodGroup: string | undefined = row.attendant_blood_group || undefined;
  let pickAndDropFacility: string | undefined = row.pick_and_drop_facility || undefined;
  let requesterEmail: string | undefined = row.requester_email || undefined;

  const metaMatch = rawDesc.match(/\n?\[BDS_EXTRA:([^\]]+)\]$/);
  if (metaMatch) {
    cleanDesc = rawDesc.slice(0, metaMatch.index).trim();
    try {
      const parsed = JSON.parse(metaMatch[1]);
      if (parsed.attendantBloodGroup && !attendantBloodGroup) {
        attendantBloodGroup = parsed.attendantBloodGroup;
      }
      if (parsed.pickAndDropFacility && !pickAndDropFacility) {
        pickAndDropFacility = parsed.pickAndDropFacility;
      }
      if (parsed.requesterEmail && !requesterEmail) {
        requesterEmail = parsed.requesterEmail;
      }
    } catch {
      // Ignore malformed tag
    }
  }

  return {
    id: row.id,
    requestCode: row.request_code,
    requesterId: row.requester_id || undefined,
    requesterName: row.requester_name,
    requesterPhone: row.requester_phone,
    requesterEmail,
    alternativePhone: row.alternative_phone || undefined,
    relationshipToPatient: row.relationship_to_patient || 'Family Member',
    attendantBloodGroup,
    pickAndDropFacility,
    patientName: row.patient_name || 'Not Provided',
    patientAge: row.patient_age ? Number(row.patient_age) : undefined,
    bloodGroup: row.blood_group as BloodGroup,
    unitsRequired: Number(row.units_required) || 1,
    hospitalName: row.hospital_name,
    hospitalCity: row.hospital_city || 'Narowal',
    hospitalCampusArea: row.hospital_campus_area || undefined,
    urgency: row.urgency || 'Urgent',
    requiredDate: row.required_date,
    requiredTime: row.required_time || 'As soon as possible',
    caseDescription: cleanDesc || undefined,
    status: (row.status as RequestStatus) || 'Submitted',
    assignedCoordinatorId: row.assigned_coordinator_id || undefined,
    assignedCoordinatorName: row.assigned_coordinator_name || undefined,
    matchedDonorIds: Array.isArray(row.matched_donor_ids) ? row.matched_donor_ids : [],
    confirmedDonorId: row.confirmed_donor_id || undefined,
    statusUpdates: Array.isArray(row.status_updates) ? row.status_updates : [],
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

export function mapRequestToDb(r: Partial<BloodRequest>): any {
  let encodedCaseDesc = r.caseDescription || '';
  const extra: Record<string, string> = {};
  if (r.attendantBloodGroup?.trim()) extra.attendantBloodGroup = r.attendantBloodGroup.trim();
  if (r.pickAndDropFacility?.trim()) extra.pickAndDropFacility = r.pickAndDropFacility.trim();
  if (r.requesterEmail?.trim()) extra.requesterEmail = r.requesterEmail.trim();
  if (Object.keys(extra).length > 0) {
    encodedCaseDesc = `${encodedCaseDesc}${encodedCaseDesc ? '\n' : ''}[BDS_EXTRA:${JSON.stringify(extra)}]`;
  }

  return {
    id: r.id,
    request_code: r.requestCode,
    requester_id: r.requesterId,
    requester_name: r.requesterName,
    requester_phone: r.requesterPhone,
    alternative_phone: r.alternativePhone,
    relationship_to_patient: r.relationshipToPatient,
    patient_name: r.patientName,
    patient_age: r.patientAge,
    blood_group: r.bloodGroup,
    units_required: r.unitsRequired,
    hospital_name: r.hospitalName,
    hospital_city: r.hospitalCity,
    hospital_campus_area: r.hospitalCampusArea,
    urgency: r.urgency,
    required_date: r.requiredDate,
    required_time: r.requiredTime,
    case_description: encodedCaseDesc || undefined,
    status: r.status,
    assigned_coordinator_id: r.assignedCoordinatorId,
    assigned_coordinator_name: r.assignedCoordinatorName,
    matched_donor_ids: r.matchedDonorIds || [],
    confirmed_donor_id: r.confirmedDonorId,
    status_updates: r.statusUpdates || [],
    updated_at: new Date().toISOString(),
  };
}

export function mapArticleFromDb(row: any): Article {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    summary: row.summary || '',
    content: row.content,
    readTime: row.read_time || '4 min read',
    author: row.author,
    authorRole: row.author_role || 'Contributor',
    authorEmail: row.author_email || undefined,
    authorPhone: row.author_phone || undefined,
    authorAffiliation: row.author_affiliation || undefined,
    authorVerificationNotes: row.author_verification_notes || undefined,
    authorCnicOrRoll: row.author_cnic_or_roll || undefined,
    approvalStatus: row.approval_status || 'approved',
    rejectionReason: row.rejection_reason || undefined,
    publishedDate: row.published_date,
    updatedDate: row.updated_date,
    tags: Array.isArray(row.tags) ? row.tags : [],
    featuredImage: row.featured_image || '',
    isCommunitySubmission: Boolean(row.is_community_submission),
    submittedAt: row.submitted_at || undefined,
    reviewedBy: row.reviewed_by || undefined,
    reviewedAt: row.reviewed_at || undefined,
  };
}

export function mapArticleToDb(a: Partial<Article>): any {
  return {
    id: a.id,
    slug: a.slug,
    title: a.title,
    category: a.category,
    summary: a.summary,
    content: a.content,
    read_time: a.readTime,
    author: a.author,
    author_role: a.authorRole,
    author_email: a.authorEmail,
    author_phone: a.authorPhone,
    author_affiliation: a.authorAffiliation,
    author_verification_notes: a.authorVerificationNotes,
    author_cnic_or_roll: a.authorCnicOrRoll,
    approval_status: a.approvalStatus,
    rejection_reason: a.rejectionReason,
    published_date: a.publishedDate,
    updated_date: a.updatedDate,
    tags: a.tags || [],
    featured_image: a.featuredImage,
    is_community_submission: a.isCommunitySubmission || false,
    submitted_at: a.submittedAt,
    reviewed_by: a.reviewedBy,
    reviewed_at: a.reviewedAt,
  };
}

export function mapCampaignFromDb(row: any): Campaign {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle || '',
    description: row.description || '',
    date: row.date,
    startTime: row.start_time || '09:00 AM',
    endTime: row.end_time || '04:00 PM',
    venue: row.venue,
    campus: row.campus || 'UET Narowal Campus',
    city: row.city || 'Narowal',
    targetUnits: Number(row.target_units) || 100,
    collectedUnits: Number(row.collected_units) || 0,
    registeredCount: Number(row.registered_count) || 0,
    capacity: Number(row.capacity) || 150,
    status: row.status || 'Upcoming',
    featuredImage: row.featured_image || '',
    organizer: row.organizer || 'Blood Donor Society UET Narowal',
    eligibilityNotes: Array.isArray(row.eligibility_notes) ? row.eligibility_notes : [],
    timeSlots: Array.isArray(row.time_slots) ? row.time_slots : ['09:00 AM - 11:00 AM', '11:00 AM - 01:00 PM', '02:00 PM - 04:00 PM'],
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export function mapCampaignToDb(c: Partial<Campaign>): any {
  return {
    id: c.id,
    slug: c.slug,
    title: c.title,
    subtitle: c.subtitle,
    description: c.description,
    date: c.date,
    start_time: c.startTime,
    end_time: c.endTime,
    venue: c.venue,
    campus: c.campus,
    city: c.city,
    target_units: c.targetUnits,
    collected_units: c.collectedUnits,
    registered_count: c.registeredCount,
    capacity: c.capacity,
    status: c.status,
    featured_image: c.featuredImage,
    organizer: c.organizer,
    eligibility_notes: c.eligibilityNotes || [],
    time_slots: c.timeSlots || [],
  };
}

// -----------------------------------------------------------------------------
// SERVICE API METHODS
// -----------------------------------------------------------------------------

// Helper to detect when a dedicated user table hasn't been created in Supabase yet
function isMissingTableError(error: any): boolean {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return code === 'PGRST205' || code === '42P01' || msg.includes('schema cache') || msg.includes('does not exist');
}

function mapAdminRowToUser(row: any): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    role: 'admin' as UserRole,
    campus: row.campus || 'UET Narowal Campus',
    department: row.department || 'Executive Council, UET Narowal',
    specialId: row.special_id || undefined,
    designation: row.designation || row.student_batch || 'Executive Administrator',
    addedBy: row.added_by || undefined,
    passwordHash: row.password_hash || undefined,
    status: (row.status as 'Active' | 'Suspended') || 'Active',
    avatarUrl: row.avatar_url || undefined,
    createdAt: row.created_at || new Date().toISOString(),
  };
}

function mapTeamRowToUser(row: any): User {
  const verificationStatus: VerificationStatus =
    (row.verification_status as VerificationStatus) ||
    (row.special_id ? 'Verified' : 'Pending');
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    role: 'coordinator' as UserRole,
    campus: row.campus || 'UET Narowal Campus',
    department: row.department || 'UET Narowal',
    batch: row.student_batch || undefined,
    designation: row.designation || (verificationStatus === 'Verified' ? 'Verified Team Coordinator' : 'Team Coordinator Applicant'),
    specialId: row.special_id || undefined,
    verificationStatus,
    verificationNotes: row.verification_notes || undefined,
    verifiedBy: row.verified_by || undefined,
    verifiedAt: row.verified_at || undefined,
    passwordHash: row.password_hash || undefined,
    status: (row.status as 'Active' | 'Suspended') || 'Active',
    avatarUrl: row.avatar_url || undefined,
    createdAt: row.created_at || new Date().toISOString(),
  };
}

function mapDonorRowToUser(row: any): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    role: (row.role as UserRole) === 'requester' ? 'requester' : 'donor',
    campus: row.campus || 'UET Narowal Campus',
    department: row.department || undefined,
    batch: row.student_batch || undefined,
    donorId: row.donor_id || row.special_id || undefined,
    donorProfileId: row.donor_profile_id || undefined,
    verificationStatus: (row.verification_status as VerificationStatus) || 'Pending',
    passwordHash: row.password_hash || undefined,
    avatarUrl: row.avatar_url || undefined,
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export const SupabaseDataService = {
  // Test connection
  checkConnection: checkSupabaseConnection,

  // 1. AUTH & SEPARATE USER TABLES (donor_users, team_users, admin_users)
  async registerUser(userData: {
    id?: string;
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    department?: string;
    batch?: string;
    campus?: string;
    specialId?: string;
    donorId?: string;
    donorProfileId?: string;
    bloodGroup?: BloodGroup;
    passwordHash?: string;
    verificationStatus?: VerificationStatus;
  }): Promise<User> {
    const prefix =
      userData.role === 'admin'
        ? 'u-admin'
        : userData.role === 'coordinator'
        ? 'u-team'
        : 'u-donor';
    const userId = userData.id || `${prefix}-${Date.now().toString(36)}`;
    const nowIso = new Date().toISOString();
    const cleanEmail = userData.email.toLowerCase().trim();
    const cleanName = userData.name.trim();
    const cleanPhone = userData.phone.trim();
    const cleanCampus = userData.campus || 'UET Narowal Campus';

    try {
      if (userData.role === 'admin') {
        const adminRow = {
          id: userId,
          email: cleanEmail,
          name: cleanName,
          phone: cleanPhone,
          campus: cleanCampus,
          department: userData.department || 'Executive Council, UET Narowal',
          designation: 'Executive Administrator',
          special_id: userData.specialId || null,
          status: 'Active',
          password_hash: userData.passwordHash,
          created_at: nowIso,
          updated_at: nowIso,
        };
        const { error } = await supabase.from('admin_users').upsert(adminRow);
        if (error && isMissingTableError(error)) {
          await supabase.from('users').upsert({
            id: userId,
            email: cleanEmail,
            name: cleanName,
            phone: cleanPhone,
            role: 'admin',
            campus: cleanCampus,
            department: userData.department,
            student_batch: 'Executive Administrator',
            special_id: userData.specialId || null,
            password_hash: userData.passwordHash,
            created_at: nowIso,
            updated_at: nowIso,
          });
        } else if (error) {
          console.warn('Supabase registerUser (admin_users) warning:', error.message);
        }
      } else if (userData.role === 'coordinator') {
        const teamRow = {
          id: userId,
          email: cleanEmail,
          name: cleanName,
          phone: cleanPhone,
          campus: cleanCampus,
          department: userData.department,
          student_batch: userData.batch,
          designation: 'Team Coordinator Applicant',
          special_id: userData.specialId || null,
          verification_status: userData.specialId ? 'Verified' : 'Pending',
          status: 'Active',
          password_hash: userData.passwordHash,
          created_at: nowIso,
          updated_at: nowIso,
        };
        const { error } = await supabase.from('team_users').upsert(teamRow);
        if (error && isMissingTableError(error)) {
          await supabase.from('users').upsert({
            id: userId,
            email: cleanEmail,
            name: cleanName,
            phone: cleanPhone,
            role: 'coordinator',
            campus: cleanCampus,
            department: userData.department,
            student_batch: userData.batch,
            special_id: userData.specialId || null,
            password_hash: userData.passwordHash,
            created_at: nowIso,
            updated_at: nowIso,
          });
        } else if (error) {
          console.warn('Supabase registerUser (team_users) warning:', error.message);
        }
      } else {
        const donorRole = userData.role === 'requester' ? 'requester' : 'donor';
        const donorUserRow = {
          id: userId,
          email: cleanEmail,
          name: cleanName,
          phone: cleanPhone,
          role: donorRole,
          campus: cleanCampus,
          department: userData.department,
          student_batch: userData.batch,
          blood_group: userData.bloodGroup || null,
          donor_id: userData.donorId || null,
          donor_profile_id: userData.donorProfileId || null,
          verification_status: userData.verificationStatus || 'Pending',
          password_hash: userData.passwordHash,
          created_at: nowIso,
          updated_at: nowIso,
        };
        const { error } = await supabase.from('donor_users').upsert(donorUserRow);
        if (error && isMissingTableError(error)) {
          await supabase.from('users').upsert({
            id: userId,
            email: cleanEmail,
            name: cleanName,
            phone: cleanPhone,
            role: donorRole,
            campus: cleanCampus,
            department: userData.department,
            student_batch: userData.batch,
            special_id: userData.donorId || null,
            donor_profile_id: userData.donorProfileId || null,
            password_hash: userData.passwordHash,
            created_at: nowIso,
            updated_at: nowIso,
          });
        } else if (error) {
          console.warn('Supabase registerUser (donor_users) warning:', error.message);
        }
      }
    } catch (err) {
      console.warn('Supabase registerUser network/cache note:', err);
    }

    return {
      id: userId,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      role: userData.role,
      campus: cleanCampus,
      department: userData.department,
      batch: userData.batch,
      donorId: userData.donorId,
      donorProfileId: userData.donorProfileId,
      specialId: userData.specialId,
      verificationStatus: userData.verificationStatus,
      passwordHash: userData.passwordHash,
      createdAt: nowIso,
    };
  },

  async loginUser(email: string, role?: UserRole): Promise<User | null> {
    const cleanEmail = email.trim();
    if (!cleanEmail) return null;

    const queryTableForRole = async (tableName: 'admin_users' | 'team_users' | 'donor_users') => {
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .ilike('email', cleanEmail)
        .limit(1)
        .maybeSingle();
      if (error) {
        if (isMissingTableError(error)) return { missing: true as const, data: null };
        return { missing: false as const, data: null };
      }
      return { missing: false as const, data };
    };

    try {
      let missingDedicatedTable = false;

      if (role === 'admin' || !role) {
        const res = await queryTableForRole('admin_users');
        if (res.missing) missingDedicatedTable = true;
        if (res.data) return mapAdminRowToUser(res.data);
      }
      if (role === 'coordinator' || !role) {
        const res = await queryTableForRole('team_users');
        if (res.missing) missingDedicatedTable = true;
        if (res.data) return mapTeamRowToUser(res.data);
      }
      if (role === 'donor' || role === 'requester' || !role) {
        const res = await queryTableForRole('donor_users');
        if (res.missing) missingDedicatedTable = true;
        if (res.data) return mapDonorRowToUser(res.data);
      }

      // Legacy fallback if dedicated tables are not yet created in Supabase
      if (missingDedicatedTable) {
        let query = supabase.from('users').select('*').ilike('email', cleanEmail);
        if (role) {
          query = query.eq('role', role);
        }
        const { data, error } = await query.limit(1).maybeSingle();
        if (!error && data) {
          return {
            id: data.id,
            name: data.name,
            email: data.email,
            phone: data.phone || '',
            role: (data.role as UserRole) || role || 'donor',
            campus: data.campus,
            department: data.department,
            batch: data.student_batch || undefined,
            specialId: data.special_id || undefined,
            donorProfileId: data.donor_profile_id || undefined,
            passwordHash: data.password_hash || undefined,
            avatarUrl: data.avatar_url,
            verificationStatus:
              data.role === 'coordinator'
                ? data.special_id
                  ? 'Verified'
                  : 'Pending'
                : undefined,
            createdAt: data.created_at,
          };
        }
      }
    } catch (err) {
      console.warn('Supabase loginUser query note:', err);
    }
    return null;
  },

  async getDonorUsers(): Promise<User[] | null> {
    try {
      const { data, error } = await supabase
        .from('donor_users')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        if (isMissingTableError(error)) {
          const legacy = await supabase
            .from('users')
            .select('*')
            .in('role', ['donor', 'requester'])
            .order('created_at', { ascending: false });
          if (legacy.error) throw legacy.error;
          return (legacy.data || []).map(mapDonorRowToUser);
        }
        throw error;
      }
      return (data || []).map(mapDonorRowToUser);
    } catch {
      return null;
    }
  },

  async upsertDonorUser(donorUser: User & { bloodGroup?: BloodGroup }): Promise<void> {
    try {
      const row = {
        id: donorUser.id,
        email: donorUser.email.toLowerCase().trim(),
        name: donorUser.name.trim(),
        phone: donorUser.phone.trim(),
        role: donorUser.role === 'requester' ? 'requester' : 'donor',
        campus: donorUser.campus || 'UET Narowal Campus',
        department: donorUser.department || null,
        student_batch: donorUser.batch || null,
        blood_group: donorUser.bloodGroup || null,
        donor_id: donorUser.donorId || null,
        donor_profile_id: donorUser.donorProfileId || null,
        verification_status: donorUser.verificationStatus || 'Pending',
        password_hash: donorUser.passwordHash,
        created_at: donorUser.createdAt || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase.from('donor_users').upsert(row);
      if (error && isMissingTableError(error)) {
        await supabase.from('users').upsert({
          id: donorUser.id,
          email: row.email,
          name: row.name,
          phone: row.phone,
          role: row.role,
          campus: row.campus,
          department: row.department,
          student_batch: row.student_batch,
          special_id: row.donor_id,
          donor_profile_id: row.donor_profile_id,
          password_hash: row.password_hash,
          created_at: row.created_at,
          updated_at: row.updated_at,
        });
      }
    } catch (err) {
      console.warn('Supabase upsertDonorUser notice:', err);
    }
  },

  async updateDonorUserVerification(
    userIdOrEmail: { userId?: string; email?: string; donorProfileId?: string },
    updates: { donorId?: string; verificationStatus?: VerificationStatus; donorProfileId?: string }
  ): Promise<void> {
    try {
      const dbUpdates: Record<string, any> = {
        updated_at: new Date().toISOString(),
      };
      if (updates.donorId !== undefined) dbUpdates.donor_id = updates.donorId;
      if (updates.verificationStatus !== undefined) dbUpdates.verification_status = updates.verificationStatus;
      if (updates.donorProfileId !== undefined) dbUpdates.donor_profile_id = updates.donorProfileId;

      if (userIdOrEmail.userId) {
        const { error } = await supabase
          .from('donor_users')
          .update(dbUpdates)
          .eq('id', userIdOrEmail.userId);
        if (!error) return;
      }
      if (userIdOrEmail.email) {
        await supabase
          .from('donor_users')
          .update(dbUpdates)
          .ilike('email', userIdOrEmail.email.trim());
      }
    } catch (err) {
      console.warn('Supabase updateDonorUserVerification notice:', err);
    }
  },

  async deleteDonorUser(id: string): Promise<void> {
    try {
      const { error } = await supabase.from('donor_users').delete().eq('id', id);
      if (error && isMissingTableError(error)) {
        await supabase.from('users').delete().eq('id', id);
      }
    } catch (err) {
      console.warn('Supabase deleteDonorUser notice:', err);
    }
  },

  async updateAccountPasswordHash(
    email: string,
    passwordHash: string
  ): Promise<{ updated: boolean }> {
    const cleanEmail = email.trim();
    if (!cleanEmail) return { updated: false };
    let updatedAny = false;
    const nowIso = new Date().toISOString();

    for (const table of ['admin_users', 'team_users', 'donor_users', 'users'] as const) {
      try {
        const { data, error } = await supabase
          .from(table)
          .update({ password_hash: passwordHash, updated_at: nowIso })
          .ilike('email', cleanEmail)
          .select('id');
        if (!error && Array.isArray(data) && data.length > 0) {
          updatedAny = true;
        }
      } catch {
        // ignore missing tables or transient issues
      }
    }
    return { updated: updatedAny };
  },

  async getAdminUsers(): Promise<User[] | null> {
    try {
      const { data, error } = await supabase
        .from('admin_users')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        if (isMissingTableError(error)) {
          const legacy = await supabase
            .from('users')
            .select('*')
            .eq('role', 'admin')
            .order('created_at', { ascending: false });
          if (legacy.error) throw legacy.error;
          return (legacy.data || []).map(mapAdminRowToUser);
        }
        throw error;
      }
      return (data || []).map(mapAdminRowToUser);
    } catch {
      return null;
    }
  },

  async upsertAdminUser(admin: User): Promise<void> {
    try {
      const { error } = await supabase.from('admin_users').upsert({
        id: admin.id,
        email: admin.email.toLowerCase().trim(),
        name: admin.name.trim(),
        phone: admin.phone.trim(),
        campus: admin.campus || 'UET Narowal Campus',
        department: admin.department || 'Executive Council, UET Narowal',
        designation: admin.designation || 'Executive Administrator',
        special_id: admin.specialId,
        added_by: admin.addedBy || null,
        status: admin.status || 'Active',
        password_hash: admin.passwordHash,
        created_at: admin.createdAt || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      if (error && isMissingTableError(error)) {
        await supabase.from('users').upsert({
          id: admin.id,
          email: admin.email.toLowerCase().trim(),
          name: admin.name.trim(),
          phone: admin.phone.trim(),
          role: 'admin',
          campus: admin.campus || 'UET Narowal Campus',
          department: admin.department || 'Executive Council, UET Narowal',
          student_batch: admin.designation || 'Administrator',
          special_id: admin.specialId,
          password_hash: admin.passwordHash,
          created_at: admin.createdAt || new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn('Supabase upsertAdminUser notice:', err);
    }
  },

  async deleteAdminUser(id: string): Promise<void> {
    try {
      const { error } = await supabase.from('admin_users').delete().eq('id', id);
      if (error && isMissingTableError(error)) {
        await supabase.from('users').delete().eq('id', id);
      }
    } catch (err) {
      console.warn('Supabase deleteAdminUser notice:', err);
    }
  },

  async getTeamUsers(): Promise<User[] | null> {
    try {
      const { data, error } = await supabase
        .from('team_users')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        if (isMissingTableError(error)) {
          const legacy = await supabase
            .from('users')
            .select('*')
            .eq('role', 'coordinator')
            .order('created_at', { ascending: false });
          if (legacy.error) throw legacy.error;
          return (legacy.data || []).map(mapTeamRowToUser);
        }
        throw error;
      }
      return (data || []).map(mapTeamRowToUser);
    } catch {
      return null;
    }
  },

  async upsertTeamUser(member: User): Promise<void> {
    try {
      const { error } = await supabase.from('team_users').upsert({
        id: member.id,
        email: member.email.toLowerCase().trim(),
        name: member.name.trim(),
        phone: member.phone.trim(),
        campus: member.campus || 'UET Narowal Campus',
        department: member.department || 'UET Narowal',
        student_batch: member.batch || '',
        designation: member.designation || 'Team Coordinator Applicant',
        special_id: member.specialId || null,
        verification_status: member.verificationStatus || (member.specialId ? 'Verified' : 'Pending'),
        verification_notes: member.verificationNotes || null,
        verified_by: member.verifiedBy || null,
        verified_at: member.verifiedAt || null,
        status: member.status || 'Active',
        password_hash: member.passwordHash,
        created_at: member.createdAt || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      if (error && isMissingTableError(error)) {
        await supabase.from('users').upsert({
          id: member.id,
          email: member.email.toLowerCase().trim(),
          name: member.name.trim(),
          phone: member.phone.trim(),
          role: 'coordinator',
          campus: member.campus || 'UET Narowal Campus',
          department: member.department || 'UET Narowal',
          student_batch: member.batch || member.designation || '',
          special_id: member.specialId || null,
          password_hash: member.passwordHash,
          created_at: member.createdAt || new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn('Supabase upsertTeamUser notice:', err);
    }
  },

  async deleteTeamUser(id: string): Promise<void> {
    try {
      const { error } = await supabase.from('team_users').delete().eq('id', id);
      if (error && isMissingTableError(error)) {
        await supabase.from('users').delete().eq('id', id);
      }
    } catch (err) {
      console.warn('Supabase deleteTeamUser notice:', err);
    }
  },

  // 2. DONORS
  async getDonors(): Promise<Donor[] | null> {
    try {
      const { data, error } = await supabase
        .from('donors')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map(mapDonorFromDb);
    } catch (err) {
      return null;
    }
  },

  async saveDonor(donor: Partial<Donor>): Promise<Donor> {
    const id = donor.id || `d-${Date.now().toString(36)}`;
    const fullDonor: Donor = {
      id,
      donorId: donor.donorId,
      userId: donor.userId || `u-${Date.now().toString(36)}`,
      name: donor.name || 'Anonymous Donor',
      email: donor.email || '',
      phone: donor.phone || '',
      bloodGroup: donor.bloodGroup || 'O+',
      city: donor.city || 'Narowal',
      campus: donor.campus || 'UET Narowal Campus',
      area: donor.area || 'Narowal',
      age: donor.age || 21,
      gender: donor.gender || 'Male',
      lastDonationDate: donor.lastDonationDate,
      availabilityStatus: donor.availabilityStatus || 'Available',
      emergencyAvailable: donor.emergencyAvailable !== false,
      verificationStatus: donor.verificationStatus || 'Pending',
      donationCount: donor.donationCount || 0,
      willingToTravelKm: donor.willingToTravelKm || 20,
      notes: donor.notes,
      studentBatch: donor.studentBatch,
      affiliation: donor.affiliation || 'Student',
      occupation: donor.occupation,
      hasDiseases: donor.hasDiseases || false,
      diseaseDetails: donor.diseaseDetails,
      hasDonatedBefore: donor.hasDonatedBefore || false,
      isPublic: donor.isPublic !== false,
      notificationsEnabled: donor.notificationsEnabled !== false,
      createdAt: donor.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      const row = mapDonorToDb(fullDonor);
      const { error } = await supabase.from('donors').upsert(row);
      if (error) console.warn('Supabase saveDonor notice:', error.message);
    } catch (err) {
      console.warn('Supabase saveDonor network notice:', err);
    }
    return fullDonor;
  },

  async updateDonor(id: string, updates: Partial<Donor>): Promise<void> {
    try {
      const dbUpdates: any = {};
      if (updates.donorId) dbUpdates.donor_id = updates.donorId;
      if (updates.name) dbUpdates.name = updates.name;
      if (updates.email) dbUpdates.email = updates.email;
      if (updates.availabilityStatus) dbUpdates.availability_status = updates.availabilityStatus;
      if (updates.emergencyAvailable !== undefined) dbUpdates.emergency_available = updates.emergencyAvailable;
      if (updates.verificationStatus) dbUpdates.verification_status = updates.verificationStatus;
      if (updates.verificationNotes !== undefined) dbUpdates.verification_notes = updates.verificationNotes;
      if (updates.verifiedBy !== undefined) dbUpdates.verified_by = updates.verifiedBy;
      if (updates.verifiedAt !== undefined) dbUpdates.verified_at = updates.verifiedAt;
      if (updates.donationCount !== undefined) dbUpdates.donation_count = updates.donationCount;
      if (updates.lastDonationDate) dbUpdates.last_donation_date = updates.lastDonationDate;
      if (updates.phone) dbUpdates.phone = updates.phone;
      if (updates.campus) dbUpdates.campus = updates.campus;
      if (updates.department !== undefined) dbUpdates.department = updates.department;
      if (updates.city) dbUpdates.city = updates.city;
      if (updates.area) dbUpdates.area = updates.area;
      if (updates.studentBatch) dbUpdates.student_batch = updates.studentBatch;
      if (updates.notes) dbUpdates.notes = updates.notes;
      dbUpdates.updated_at = new Date().toISOString();

      await supabase.from('donors').update(dbUpdates).eq('id', id);
    } catch (err) {
      console.warn('Supabase updateDonor error:', err);
    }
  },

  async deleteDonor(id: string): Promise<void> {
    try {
      const { error } = await supabase.from('donors').delete().eq('id', id);
      if (error) console.warn('Supabase deleteDonor notice:', error.message);
    } catch (err) {
      console.warn('Supabase deleteDonor error:', err);
    }
  },

  // 2.1 DONATION RECORDS
  async getDonationRecords(donorId?: string): Promise<DonationRecord[] | null> {
    try {
      let query = supabase.from('donations').select('*').order('donation_date', { ascending: false });
      if (donorId) {
        query = query.eq('donor_id', donorId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return (data || []).map((row: any) => ({
        id: row.id,
        donorId: row.donor_id,
        donationDate: row.donation_date,
        hospitalOrVenue: row.hospital_or_venue,
        donationType: row.donation_type || 'Whole Blood',
        units: Number(row.units) || 1,
        verificationStatus: row.verification_status as VerificationStatus,
        verifiedBy: row.verified_by,
        verifiedAt: row.verified_at,
        certificateId: row.certificate_id,
        notes: row.notes,
        createdAt: row.created_at,
      }));
    } catch (err) {
      return null;
    }
  },

  async saveDonationRecord(rec: Partial<DonationRecord>): Promise<DonationRecord> {
    const id = rec.id || `don-rec-${Date.now().toString(36)}`;
    const fullRec: DonationRecord = {
      id,
      donorId: rec.donorId || '',
      donorName: rec.donorName,
      donorBloodGroup: rec.donorBloodGroup,
      donorPhone: rec.donorPhone,
      patientName: rec.patientName,
      requestCode: rec.requestCode,
      requestId: rec.requestId,
      donationDate: rec.donationDate || new Date().toISOString().split('T')[0],
      hospitalOrVenue: rec.hospitalOrVenue || 'DHQ Hospital Narowal',
      hospitalCity: rec.hospitalCity || 'Narowal',
      donationType: rec.donationType || 'Whole Blood',
      units: rec.units || 1,
      verificationStatus: rec.verificationStatus || 'Verified',
      verifiedBy: rec.verifiedBy || 'BDS Medical Coordinator',
      verifiedAt: rec.verifiedAt || new Date().toISOString(),
      certificateId: rec.certificateId || `BDS-CERT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      notes: rec.notes,
      createdAt: rec.createdAt || new Date().toISOString(),
    };

    try {
      await supabase.from('donations').insert({
        id: fullRec.id,
        donor_id: fullRec.donorId,
        donation_date: fullRec.donationDate,
        hospital_or_venue: fullRec.hospitalOrVenue,
        donation_type: fullRec.donationType,
        units: fullRec.units,
        verification_status: fullRec.verificationStatus,
        verified_by: fullRec.verifiedBy,
        verified_at: fullRec.verifiedAt,
        certificate_id: fullRec.certificateId,
        notes: fullRec.notes,
        created_at: fullRec.createdAt,
      });
    } catch (err) {
      console.warn('Supabase saveDonationRecord notice:', err);
    }
    return fullRec;
  },

  // 3. BLOOD REQUESTS
  async getBloodRequests(): Promise<BloodRequest[] | null> {
    try {
      const { data, error } = await supabase
        .from('blood_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map(mapRequestFromDb);
    } catch (err) {
      return null;
    }
  },

  async saveBloodRequest(req: Partial<BloodRequest>): Promise<BloodRequest> {
    const id = req.id || `req-${Date.now().toString(36)}`;
    const requestCode = req.requestCode?.trim() || 'BDS-R-0001';

    const fullRequest: BloodRequest = {
      id,
      requestCode,
      requesterId: req.requesterId,
      requesterName: req.requesterName || 'Emergency Requester',
      requesterPhone: req.requesterPhone || '+92 300 0000000',
      requesterEmail: req.requesterEmail?.trim() || undefined,
      alternativePhone: req.alternativePhone,
      relationshipToPatient: req.relationshipToPatient || 'Family Member',
      attendantBloodGroup: req.attendantBloodGroup,
      pickAndDropFacility: req.pickAndDropFacility,
      patientName: req.patientName?.trim() || 'Not Provided',
      patientAge: req.patientAge,
      bloodGroup: req.bloodGroup || 'O+',
      unitsRequired: req.unitsRequired || 1,
      hospitalName: req.hospitalName || 'DHQ Hospital Narowal',
      hospitalCity: req.hospitalCity || 'Narowal',
      hospitalCampusArea: req.hospitalCampusArea,
      urgency: req.urgency || 'Urgent',
      requiredDate: req.requiredDate || new Date().toISOString().split('T')[0],
      requiredTime: req.requiredTime || 'As soon as possible',
      caseDescription: req.caseDescription,
      status: req.status || 'Submitted',
      assignedCoordinatorId: req.assignedCoordinatorId,
      assignedCoordinatorName: req.assignedCoordinatorName,
      matchedDonorIds: req.matchedDonorIds || [],
      confirmedDonorId: req.confirmedDonorId,
      statusUpdates: req.statusUpdates || [
        {
          id: `su-${Date.now()}`,
          status: 'Submitted',
          timestamp: new Date().toISOString(),
          note: 'Emergency blood request registered into BDS system.',
          updatedBy: 'System Intake',
        },
      ],
      createdAt: req.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      const row = mapRequestToDb(fullRequest);
      await supabase.from('blood_requests').upsert(row);

      // If urgent or critical, also log to emergency_alerts table
      if (fullRequest.urgency === 'Critical' || fullRequest.urgency === 'Urgent') {
        await supabase.from('emergency_alerts').upsert({
          id: `emg-${id}`,
          request_id: id,
          patient_name: fullRequest.patientName,
          blood_group: fullRequest.bloodGroup,
          hospital: fullRequest.hospitalName,
          city: fullRequest.hospitalCity,
          contact_phone: fullRequest.requesterPhone,
          units_needed: fullRequest.unitsRequired,
          is_active: true,
          broadcast_notes: `${fullRequest.urgency} request for ${fullRequest.patientName} at ${fullRequest.hospitalName}`,
          created_at: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn('Supabase saveBloodRequest notice:', err);
    }
    return fullRequest;
  },

  async updateBloodRequest(id: string, updates: Partial<BloodRequest>): Promise<void> {
    try {
      const dbUpdates: any = {};
      if (updates.status) dbUpdates.status = updates.status;
      if (updates.assignedCoordinatorId) dbUpdates.assigned_coordinator_id = updates.assignedCoordinatorId;
      if (updates.assignedCoordinatorName) dbUpdates.assigned_coordinator_name = updates.assignedCoordinatorName;
      if (updates.matchedDonorIds) dbUpdates.matched_donor_ids = updates.matchedDonorIds;
      if (updates.confirmedDonorId) dbUpdates.confirmed_donor_id = updates.confirmedDonorId;
      if (updates.statusUpdates) dbUpdates.status_updates = updates.statusUpdates;
      dbUpdates.updated_at = new Date().toISOString();

      await supabase.from('blood_requests').update(dbUpdates).eq('id', id);
    } catch (err) {
      console.warn('Supabase updateBloodRequest error:', err);
    }
  },

  // 4. CONTACT MESSAGES
  async submitContactMessage(msg: {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
  }): Promise<SupabaseContactMessage> {
    const newMsg: SupabaseContactMessage = {
      id: `msg-${Date.now().toString(36)}`,
      name: msg.name,
      email: msg.email,
      phone: msg.phone,
      subject: msg.subject,
      message: msg.message,
      status: 'New',
      created_at: new Date().toISOString(),
    };

    try {
      await supabase.from('contact_messages').insert({
        id: newMsg.id,
        name: newMsg.name,
        email: newMsg.email,
        phone: newMsg.phone,
        subject: newMsg.subject,
        message: newMsg.message,
        status: newMsg.status,
        created_at: newMsg.created_at,
      });
    } catch (err) {
      console.warn('Supabase submitContactMessage notice:', err);
    }
    return newMsg;
  },

  async getContactMessages(): Promise<SupabaseContactMessage[] | null> {
    try {
      const { data, error } = await supabase
        .from('contact_messages')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    } catch (err) {
      return null;
    }
  },

  async updateContactMessageStatus(
    id: string,
    status: 'New' | 'In Review' | 'Resolved',
    resolvedBy?: string
  ): Promise<void> {
    try {
      const dbUpdates: Record<string, any> = { status };
      if (status === 'Resolved' && resolvedBy) {
        dbUpdates.resolved_by = resolvedBy;
      }
      await supabase.from('contact_messages').update(dbUpdates).eq('id', id);
    } catch (err) {
      console.warn('Supabase updateContactMessageStatus notice:', err);
    }
  },

  async deleteContactMessage(id: string): Promise<void> {
    try {
      const { error } = await supabase.from('contact_messages').delete().eq('id', id);
      if (error) console.warn('Supabase deleteContactMessage notice:', error.message);
    } catch (err) {
      console.warn('Supabase deleteContactMessage notice:', err);
    }
  },

  // 5. ARTICLES
  async getArticles(): Promise<Article[] | null> {
    try {
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .order('published_date', { ascending: false });
      if (error) throw error;
      return (data || []).map(mapArticleFromDb);
    } catch (err) {
      return null;
    }
  },

  async saveArticle(article: Partial<Article>): Promise<Article> {
    const id = article.id || `art-${Date.now().toString(36)}`;
    const slug =
      article.slug ||
      (article.title || 'article')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') + `-${Date.now().toString(36).slice(-4)}`;

    const fullArticle: Article = {
      id,
      slug,
      title: article.title || 'Untitled Article',
      category: article.category || 'General',
      summary: article.summary || '',
      content: article.content || '',
      readTime: article.readTime || '4 min read',
      author: article.author || 'BDS Contributor',
      authorRole: article.authorRole || 'Contributor',
      authorEmail: article.authorEmail,
      authorPhone: article.authorPhone,
      authorAffiliation: article.authorAffiliation,
      authorVerificationNotes: article.authorVerificationNotes,
      authorCnicOrRoll: article.authorCnicOrRoll,
      approvalStatus: article.approvalStatus || 'approved',
      rejectionReason: article.rejectionReason,
      publishedDate: article.publishedDate || new Date().toISOString().split('T')[0],
      updatedDate: new Date().toISOString().split('T')[0],
      tags: article.tags || ['Blood Donation', 'UET Narowal'],
      featuredImage: article.featuredImage || '/images/guide/why-donate-blood.jpeg',
      isCommunitySubmission: article.isCommunitySubmission || false,
      submittedAt: article.submittedAt,
      reviewedBy: article.reviewedBy,
      reviewedAt: article.reviewedAt,
    };

    try {
      const row = mapArticleToDb(fullArticle);
      await supabase.from('articles').upsert(row);
    } catch (err) {
      console.warn('Supabase saveArticle notice:', err);
    }
    return fullArticle;
  },

  async updateArticleStatus(id: string, status: 'approved' | 'rejected', notes?: string, reviewer?: string): Promise<void> {
    try {
      const updates: any = {
        approval_status: status,
        reviewed_by: reviewer || 'BDS Admin',
        reviewed_at: new Date().toISOString(),
      };
      if (status === 'rejected' && notes) {
        updates.rejection_reason = notes;
      }
      await supabase.from('articles').update(updates).eq('id', id);
    } catch (err) {
      console.warn('Supabase updateArticleStatus notice:', err);
    }
  },

  async updateArticle(article: Article): Promise<Article> {
    try {
      const row = mapArticleToDb(article);
      await supabase.from('articles').upsert(row);
    } catch (err) {
      console.warn('Supabase updateArticle notice:', err);
    }
    return article;
  },

  async deleteArticle(id: string): Promise<void> {
    try {
      await supabase.from('articles').delete().eq('id', id);
    } catch (err) {
      console.warn('Supabase deleteArticle notice:', err);
    }
  },

  // 6. CAMPAIGNS & EVENTS
  async getCampaigns(): Promise<Campaign[] | null> {
    try {
      const { data, error } = await supabase
        .from('events_campaigns')
        .select('*')
        .order('date', { ascending: true });
      if (error) throw error;
      return (data || []).map(mapCampaignFromDb);
    } catch (err) {
      return null;
    }
  },

  async saveCampaign(campaign: Partial<Campaign>): Promise<Campaign> {
    const id = campaign.id || `camp-${Date.now().toString(36)}`;
    const slug =
      campaign.slug ||
      (campaign.title || 'campaign')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-') + `-${Date.now().toString(36).slice(-4)}`;

    const fullCampaign: Campaign = {
      id,
      slug,
      title: campaign.title || 'Campus Blood Camp',
      subtitle: campaign.subtitle || 'Organized by BDS UET Narowal',
      description: campaign.description || '',
      date: campaign.date || new Date().toISOString().split('T')[0],
      startTime: campaign.startTime || '09:00 AM',
      endTime: campaign.endTime || '04:00 PM',
      venue: campaign.venue || 'Central Campus Library Foyer',
      campus: campaign.campus || 'UET Narowal Campus',
      city: campaign.city || 'Narowal',
      targetUnits: campaign.targetUnits || 100,
      collectedUnits: campaign.collectedUnits || 0,
      registeredCount: campaign.registeredCount || 0,
      capacity: campaign.capacity || 150,
      status: campaign.status || 'Upcoming',
      featuredImage: campaign.featuredImage || '/images/events/blood-drive-cs-dept-2026.jpeg',
      organizer: campaign.organizer || 'Blood Donor Society UET Narowal',
      eligibilityNotes: campaign.eligibilityNotes || [],
      timeSlots: campaign.timeSlots || ['09:00 AM - 11:00 AM', '11:00 AM - 01:00 PM', '02:00 PM - 04:00 PM'],
      createdAt: campaign.createdAt || new Date().toISOString(),
    };

    try {
      const row = mapCampaignToDb(fullCampaign);
      await supabase.from('events_campaigns').upsert(row);
    } catch (err) {
      console.warn('Supabase saveCampaign notice:', err);
    }
    return fullCampaign;
  },

  async updateCampaign(id: string, updates: Partial<Campaign>): Promise<void> {
    try {
      const dbUpdates = mapCampaignToDb(updates);
      await supabase.from('events_campaigns').update(dbUpdates).eq('id', id);
    } catch (err) {
      console.warn('Supabase updateCampaign notice:', err);
    }
  },

  async deleteCampaign(id: string): Promise<void> {
    try {
      await supabase.from('events_campaigns').delete().eq('id', id);
    } catch (err) {
      console.warn('Supabase deleteCampaign notice:', err);
    }
  },

  async registerForCampaign(reg: Partial<CampaignRegistration>): Promise<CampaignRegistration> {
    const id = reg.id || `reg-${Date.now().toString(36)}`;
    const registrationCode =
      reg.registrationCode ||
      `DRIVE-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const fullReg: CampaignRegistration = {
      id,
      registrationCode,
      campaignId: reg.campaignId || '',
      campaignTitle: reg.campaignTitle || '',
      userName: reg.userName || '',
      userEmail: reg.userEmail || '',
      userPhone: reg.userPhone || '',
      bloodGroup: reg.bloodGroup || 'O+',
      timeSlot: reg.timeSlot || '09:00 AM - 11:00 AM',
      userCategory: reg.userCategory || 'UET Student',
      department: reg.department,
      batch: reg.batch,
      status: reg.status || 'Registered',
      createdAt: new Date().toISOString(),
    };

    try {
      await supabase.from('campaign_registrations').insert({
        id: fullReg.id,
        registration_code: fullReg.registrationCode,
        campaign_id: fullReg.campaignId,
        campaign_title: fullReg.campaignTitle,
        user_name: fullReg.userName,
        user_email: fullReg.userEmail,
        user_phone: fullReg.userPhone,
        blood_group: fullReg.bloodGroup,
        time_slot: fullReg.timeSlot,
        user_category: fullReg.userCategory,
        department: fullReg.department,
        batch: fullReg.batch,
        status: fullReg.status,
        created_at: fullReg.createdAt,
      });

      // Increment campaign registered count
      if (fullReg.campaignId) {
        try {
          await supabase.rpc('increment_campaign_reg', { camp_id: fullReg.campaignId });
        } catch {
          // ignore RPC error if procedure is not registered
        }
      }
    } catch (err) {
      console.warn('Supabase registerForCampaign notice:', err);
    }
    return fullReg;
  },

  // 7. VOLUNTEERS
  async getVolunteers(): Promise<Volunteer[] | null> {
    try {
      const { data, error } = await supabase
        .from('volunteers')
        .select('*')
        .order('applied_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((row: any) => ({
        id: row.id,
        name: row.name,
        email: row.email || '',
        phone: row.phone || '',
        campus: row.campus || 'UET Narowal Campus',
        department: row.department || '',
        batch: row.batch || '',
        skills: Array.isArray(row.skills) ? row.skills : [],
        preferredRole: row.preferred_role || 'Campus Coordination',
        statement: row.statement || '',
        status: row.status || 'Pending Review',
        rejectionReason: row.rejection_reason || undefined,
        reviewedBy: row.reviewed_by || undefined,
        reviewedAt: row.reviewed_at || undefined,
        appliedAt: row.applied_at || new Date().toISOString(),
      }));
    } catch (err) {
      return null;
    }
  },

  async applyVolunteer(vol: Partial<Volunteer>): Promise<Volunteer> {
    const id = vol.id || `vol-${Date.now().toString(36)}`;
    const fullVol: Volunteer = {
      id,
      name: vol.name || '',
      email: vol.email || '',
      phone: vol.phone || '',
      campus: vol.campus || 'UET Narowal Campus',
      department: vol.department || '',
      batch: vol.batch || '',
      skills: vol.skills || [],
      preferredRole: vol.preferredRole || 'Campus Coordination',
      statement: vol.statement || '',
      status: 'Pending Review',
      appliedAt: new Date().toISOString(),
    };

    try {
      await supabase.from('volunteers').insert({
        id: fullVol.id,
        name: fullVol.name,
        email: fullVol.email,
        phone: fullVol.phone,
        campus: fullVol.campus,
        department: fullVol.department,
        batch: fullVol.batch,
        skills: fullVol.skills,
        preferred_role: fullVol.preferredRole,
        statement: fullVol.statement,
        status: fullVol.status,
        applied_at: fullVol.appliedAt,
      });
    } catch (err) {
      console.warn('Supabase applyVolunteer notice:', err);
    }
    return fullVol;
  },

  async updateVolunteerStatus(
    volId: string,
    status: Volunteer['status'],
    reason?: string,
    reviewer?: string
  ): Promise<void> {
    try {
      const dbUpdates: any = { status, reviewed_at: new Date().toISOString() };
      if (reason) dbUpdates.rejection_reason = reason;
      if (reviewer) dbUpdates.reviewed_by = reviewer;
      await supabase.from('volunteers').update(dbUpdates).eq('id', volId);
    } catch (err) {
      console.warn('Supabase updateVolunteerStatus notice:', err);
    }
  },

  // 8. AUDIT LOGS & NOTIFICATIONS
  async logAudit(action: string, details: string, performerName: string, performerRole: string): Promise<void> {
    try {
      await supabase.from('audit_logs').insert({
        id: `aud-${Date.now().toString(36)}`,
        action,
        details,
        performer_name: performerName,
        performer_role: performerRole,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      // Non-blocking
    }
  },

  async getNotifications(): Promise<NotificationItem[] | null> {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data || []).map((row: any) => ({
        id: row.id,
        userId: row.user_id || undefined,
        recipientRole: (row.recipient_role as UserRole) || undefined,
        targetUserId: row.target_user_id || undefined,
        targetDonorId: row.target_donor_id || undefined,
        targetEmail: row.target_email || undefined,
        actorName: row.actor_name || undefined,
        actorRole: (row.actor_role as UserRole) || undefined,
        entityType: row.entity_type || undefined,
        title: row.title || 'BDS Notification',
        message: row.message || '',
        type: (row.type as NotificationItem['type']) || 'system',
        category: row.category || undefined,
        targetTab: row.target_tab || undefined,
        read: Boolean(row.read),
        actionLink: row.action_link || undefined,
        timestamp: row.timestamp || new Date().toISOString(),
      }));
    } catch (err) {
      return null;
    }
  },

  async createNotification(
    notif: Omit<NotificationItem, 'id' | 'timestamp' | 'read'> & Partial<Pick<NotificationItem, 'id' | 'timestamp' | 'read'>>
  ): Promise<NotificationItem> {
    const fullNotif: NotificationItem = {
      ...notif,
      id: notif.id || `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      userId: notif.userId || notif.targetUserId,
      read: notif.read ?? false,
      timestamp: notif.timestamp || new Date().toISOString(),
    };
    try {
      await supabase.from('notifications').upsert({
        id: fullNotif.id,
        user_id: fullNotif.userId,
        recipient_role: fullNotif.recipientRole,
        title: fullNotif.title,
        message: fullNotif.message,
        type: fullNotif.type,
        read: fullNotif.read,
        action_link: fullNotif.actionLink,
        timestamp: fullNotif.timestamp,
      });
    } catch (err) {
      // Non-blocking
    }
    return fullNotif;
  },

  async markNotificationRead(id: string): Promise<void> {
    try {
      await supabase.from('notifications').update({ read: true }).eq('id', id);
    } catch {
      // Non-blocking
    }
  },

  async markAllNotificationsRead(): Promise<void> {
    try {
      await supabase.from('notifications').update({ read: true }).eq('read', false);
    } catch {
      // Non-blocking
    }
  },
};
