import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo, useCallback, useRef } from 'react';
import {
  BloodGroup,
  BloodRequest,
  Donor,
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
  DonationRecord,
  CoreTeamMember,
  SiteContactSettings,
} from '../types';
import {
  INITIAL_USERS,
  INITIAL_DONORS,
  INITIAL_REQUESTS,
  INITIAL_CAMPAIGNS,
  INITIAL_ARTICLES,
  INITIAL_STORIES,
  INITIAL_FAQS,
  INITIAL_VOLUNTEERS,
  INITIAL_AUDIT_LOGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_DONATION_RECORDS,
  COMPATIBILITY_DATA,
} from '../data/mockData';
import {
  SupabaseDataService,
  SupabaseContactMessage,
  SupabaseEmergencyAlert,
} from '../services/supabaseService';
import { supabase, SUPABASE_PROJECT_ID } from '../lib/supabase';
import { generateNextSequentialId } from '../utils/idGenerator';
import { isCampaignPast } from '../utils/campaignUtils';
import {
  GALLERY_ITEMS,
  GALLERY_ALBUMS,
  GalleryItem,
  GalleryAlbum,
  GallerySubmission,
} from '../data/galleryData';
import { INITIAL_CORE_TEAM_MEMBERS } from '../data/teamMembersData';
import {
  sendTransactionalEmail,
  requestPasswordResetCode,
  verifyPasswordResetCode,
  requestDonorEmailVerificationCode,
  verifyDonorEmailCode,
  TransactionalEmailPayload,
  EmailSendResult,
} from '../services/emailService';

export interface ToastMessage {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

export interface SupabaseStatusState {
  connected: boolean;
  tablesInitialized: boolean;
  isSyncing: boolean;
  lastSyncedAt?: string;
  error?: string;
}

interface AppContextType {
  currentUser: User | null;
  currentRole: UserRole;
  currentPage: string;
  selectedRequestId: string | null;
  selectedCampaignSlug: string | null;
  selectedArticleSlug: string | null;
  donors: Donor[];
  requests: BloodRequest[];
  campaigns: Campaign[];
  campaignRegistrations: CampaignRegistration[];
  volunteers: Volunteer[];
  articles: Article[];
  stories: SuccessStory[];
  faqs: FAQItem[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
  contactMessages: SupabaseContactMessage[];
  emergencyAlerts: SupabaseEmergencyAlert[];
  toasts: ToastMessage[];
  unreadNotificationCount: number;
  supabaseStatus: SupabaseStatusState;
  
  donationRecords: DonationRecord[];
  
  // Navigation & User Management
  navigate: (page: string, params?: { requestId?: string; campaignSlug?: string; articleSlug?: string }) => void;
  switchUserRole: (role: UserRole) => void;
  setCurrentUser: React.Dispatch<React.SetStateAction<User | null>>;
  logout: () => void;
  showToast: (title: string, message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  dismissToast: (id: string) => void;
  
  // Supabase Auth & Synchronization
  refreshFromSupabase: () => Promise<void>;
  loginWithSupabase: (
    email: string,
    password?: string,
    specialId?: string,
    role?: UserRole
  ) => Promise<{ success: boolean; user?: User; error?: string }>;
  registerWithSupabase: (userData: {
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    department?: string;
    batch?: string;
    campus?: string;
    specialId?: string;
    donorId?: string;
    bloodGroup?: BloodGroup;
    password?: string;
  }) => Promise<{ success: boolean; user?: User; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>;
  completePasswordReset: (
    email: string,
    code: string,
    newPassword: string
  ) => Promise<{ success: boolean; error?: string }>;

  // Contact Messages & Emergency
  submitContactMessage: (msg: {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
  }) => Promise<SupabaseContactMessage>;
  updateContactMessageStatus: (id: string, status: 'New' | 'In Review' | 'Resolved') => void;
  deleteContactMessage: (id: string) => Promise<void>;
  
  // Actions
  addBloodRequest: (reqData: Partial<BloodRequest>) => Promise<BloodRequest>;
  updateRequestStatus: (requestId: string, newStatus: RequestStatus, note: string) => void;
  assignCoordinator: (requestId: string, coordinatorId: string, coordinatorName: string) => void;
  matchDonorsToRequest: (requestId: string, donorIds: string[]) => void;
  confirmDonation: (requestId: string, donorId: string, note?: string) => void;
  
  addDonor: (donorData: Partial<Donor>) => Promise<Donor>;
  updateDonorAvailability?: (donorId: string, status: DonorAvailability, emergencyAvailable?: boolean) => void;
  updateDonorProfile: (donorId: string, updates: Partial<Donor>) => Promise<void>;
  logDonationForDonor?: (donorId: string, hospital: string, date?: string) => void;
  addDonationRecord: (record: Partial<DonationRecord>) => Promise<DonationRecord>;
  toggleDonorAvailability: (donorId: string, status: DonorAvailability) => void;
  toggleDonorEmergency: (donorId: string, emergencyAvailable: boolean) => void;
  verifyDonor: (donorId: string, status: VerificationStatus, reasonOrNotes?: string) => void;
  requestDonorAdditionalInfo: (donorId: string, requestedDetails: string) => Promise<void>;
  toggleDonorAccountStatus: (
    donorId: string,
    nextStatus: 'Active' | 'Suspended',
    reason?: string
  ) => Promise<void>;
  requestDonorEmailVerification: (
    email: string,
    recipientName?: string
  ) => Promise<{ sent: boolean; configured: boolean; error?: string }>;
  confirmDonorEmailVerification: (
    email: string,
    code: string
  ) => Promise<{ verified: boolean; error?: string }>;
  deleteDonor: (donorId: string) => Promise<void>;
  
  registerForCampaign: (regData: Partial<CampaignRegistration>) => Promise<CampaignRegistration>;
  createCampaign: (campData: Partial<Campaign>) => Promise<Campaign>;
  updateCampaign: (campaignId: string, updates: Partial<Campaign>) => Promise<Campaign>;
  deleteCampaign: (campaignId: string) => Promise<void>;
  applyAsVolunteer: (volData: Partial<Volunteer>) => Promise<Volunteer>;
  updateVolunteerStatus: (volId: string, status: Volunteer['status']) => void;
  approveVolunteer: (volId: string, reviewerNotes?: string) => void;
  rejectVolunteer: (volId: string, reason: string) => void;

  submitArticle: (
    articleData: Partial<Article>,
    options?: { priorityPosition?: number }
  ) => Promise<Article>;
  updateArticle: (
    articleId: string,
    updates: Partial<Article>,
    options?: { notifyAuthor?: boolean }
  ) => Promise<Article | null>;
  approveArticle: (articleId: string, reviewerNotes?: string) => void;
  rejectArticle: (articleId: string, reason: string) => void;
  deleteArticle: (articleId: string) => void;
  moveArticle: (articleId: string, target: 'up' | 'down' | number) => void;
  
  admins: User[];
  addAdmin: (adminData: {
    name: string;
    email: string;
    phone: string;
    campus?: string;
    department?: string;
    designation?: string;
    specialId?: string;
    password?: string;
  }) => Promise<{ success: boolean; admin?: User; error?: string }>;
  updateAdmin: (adminId: string, updates: Partial<User> & { password?: string }) => Promise<void>;
  removeAdmin: (adminId: string) => Promise<void>;

  donorAccounts: User[];
  teamAccounts: User[];
  verifyTeamAccount: (
    accountId: string,
    status: VerificationStatus,
    customSpecialId?: string,
    notes?: string
  ) => Promise<{ success: boolean; specialId?: string; error?: string }>;
  toggleTeamAccountStatus: (accountId: string, nextStatus: 'Active' | 'Suspended') => Promise<void>;
  deleteTeamAccount: (accountId: string) => Promise<void>;

  galleryItems: GalleryItem[];
  galleryAlbums: GalleryAlbum[];
  gallerySubmissions: GallerySubmission[];
  submitGalleryMoment: (data: {
    title: string;
    category: GalleryItem['category'];
    categoryLabel: string;
    image: string;
    location: string;
    description: string;
    submittedBy?: string;
    submitterEmail?: string;
    stats?: string;
  }) => Promise<GallerySubmission>;
  approveGallerySubmission: (submissionId: string, reviewerNotes?: string) => void;
  rejectGallerySubmission: (submissionId: string, reason: string) => void;
  addGalleryItem: (
    itemData: Omit<GalleryItem, 'id'>,
    options?: { priorityPosition?: number }
  ) => GalleryItem | null;
  updateGalleryItem: (itemId: string, updates: Partial<GalleryItem>) => void;
  deleteGalleryItem: (itemId: string) => void;
  moveGalleryItem: (itemId: string, target: 'up' | 'down' | number) => void;
  addGalleryAlbum: (
    albumData: Omit<GalleryAlbum, 'id'>,
    options?: { priorityPosition?: number }
  ) => GalleryAlbum | null;
  updateGalleryAlbum: (albumId: string, updates: Partial<GalleryAlbum>) => void;
  deleteGalleryAlbum: (albumId: string) => void;
  moveGalleryAlbum: (albumId: string, target: 'up' | 'down' | number) => void;
  addPhotoToAlbum: (
    albumId: string,
    photo: { url: string; title: string; caption: string }
  ) => void;
  replaceAlbumPhoto: (
    albumId: string,
    photoIndex: number,
    updates: Partial<{ url: string; title: string; caption: string }>
  ) => void;
  moveAlbumPhoto: (albumId: string, photoIndex: number, targetIndex: number) => void;
  deleteAlbumPhoto: (albumId: string, photoIndex: number) => void;
  resetGalleryToDefaults: () => void;

  coreTeamMembers: CoreTeamMember[];
  addCoreTeamMember: (memberData: Omit<CoreTeamMember, 'id'>) => CoreTeamMember | null;
  updateCoreTeamMember: (memberId: string, updates: Partial<CoreTeamMember>) => void;
  deleteCoreTeamMember: (memberId: string) => void;
  resetCoreTeamToDefaults: () => void;

  siteContact: SiteContactSettings;
  updateSiteContact: (updates: Partial<SiteContactSettings>) => Promise<void>;
  resetSiteContactToDefaults: () => Promise<void>;
  updateCurrentUserProfile: (
    updates: Partial<User> & { syncToSiteContact?: boolean; secondaryPhone?: string; tertiaryPhone?: string }
  ) => Promise<void>;

  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (notif: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => void;
  
  getCompatibleDonorsForRequest: (req: BloodRequest) => Donor[];
  stats: {
    totalDonors: number;
    activeRequests: number;
    completedDonations: number;
    upcomingCampaigns: number;
    criticalRequestsCount: number;
    verifiedDonorsCount: number;
  };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  DONORS: 'bds_uet_donors_v2',
  REQUESTS: 'bds_uet_requests_v1',
  CAMPAIGNS: 'bds_uet_campaigns_v8',
  REGISTRATIONS: 'bds_uet_registrations_v2',
  VOLUNTEERS: 'bds_uet_volunteers_v1',
  NOTIFICATIONS: 'bds_uet_notifications_v1',
  AUDIT_LOGS: 'bds_uet_audit_logs_v1',
  ROLE: 'bds_uet_current_role_v1',
  ARTICLES: 'bds_uet_articles_v2',
  ARTICLE_ORDER: 'bds_uet_article_order_v1',
  CONTACT_MSGS: 'bds_uet_contact_msgs_v1',
  CURRENT_USER: 'bds_uet_current_user_v1',
  DONATIONS: 'bds_uet_donations_v1',
  ADMINS: 'bds_uet_admins_v1',
  TEAM_ACCOUNTS: 'bds_uet_team_accounts_v1',
  DONOR_ACCOUNTS: 'bds_uet_donor_accounts_v1',
  DONOR_META: 'bds_uet_donor_meta_v1',
  REMOVED_DONORS: 'bds_uet_removed_donors_v1',
  GALLERY_ITEMS: 'bds_uet_gallery_items_v1',
  GALLERY_ALBUMS: 'bds_uet_gallery_albums_v1',
  GALLERY_SUBMISSIONS: 'bds_uet_gallery_submissions_v1',
  CORE_TEAM: 'bds_uet_core_team_v14',
  SITE_CONTACT: 'bds_uet_site_contact_v1',
};

const clearPersistedAuthSession = () => {
  const supabaseAuthKey = `sb-${SUPABASE_PROJECT_ID}-auth-token`;
  try {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.removeItem(STORAGE_KEYS.ROLE);
    localStorage.removeItem(supabaseAuthKey);
  } catch {
    // ignore storage access errors
  }
  try {
    sessionStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    sessionStorage.removeItem(STORAGE_KEYS.ROLE);
    sessionStorage.removeItem(supabaseAuthKey);
  } catch {
    // ignore storage access errors
  }
};

export const DEFAULT_SITE_CONTACT: SiteContactSettings = {
  officialEmail: 'bdssuet@gmail.com',
  primaryPhone: '+92 340 3300032',
  secondaryPhone: '+92 313 4129250',
  tertiaryPhone: '+92 325 9782399',
  campusLocation: 'UET Narowal Campus, Adda Siraj, Muridke-Narowal Road, Narowal',
  updatedAt: '1970-01-01T00:00:00.000Z',
};

const mergeGallerySubmissions = (
  existing: GallerySubmission[],
  incoming: GallerySubmission[]
): GallerySubmission[] => {
  const byId = new Map<string, GallerySubmission>();
  for (const item of existing) {
    if (item && item.id) byId.set(item.id, item);
  }
  for (const item of incoming) {
    if (!item || !item.id) continue;
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
    } else {
      byId.set(item.id, {
        ...prev,
        ...item,
        image: item.image || prev.image,
      });
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );
};

const syncAlbumPreviewFields = (album: GalleryAlbum): GalleryAlbum => {
  const images = Array.isArray(album.allImages) ? album.allImages : [];
  const firstUrl = images[0]?.url || album.coverImage || '';
  const secondUrl = images[1]?.url || firstUrl;
  const thirdUrl = images[2]?.url || secondUrl || firstUrl;
  return {
    ...album,
    coverImage: firstUrl,
    middleImage: secondUrl,
    secondaryImage: thirdUrl,
    extraCount: Math.max(0, images.length - 3),
  };
};

const getRemovedDonorKeys = (): Set<string> => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.REMOVED_DONORS);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.map((v) => String(v).trim().toLowerCase()).filter(Boolean));
  } catch {
    return new Set();
  }
};

const isRemovedDonor = (
  record: {
    id?: string;
    userId?: string;
    donorProfileId?: string;
    donorId?: string;
    email?: string;
  } | null | undefined,
  removedKeys: Set<string>
): boolean => {
  if (!record || removedKeys.size === 0) return false;
  const candidates = [
    record.id,
    record.userId,
    record.donorProfileId,
    record.donorId,
    record.email,
  ];
  return candidates.some((val) => val && removedKeys.has(String(val).trim().toLowerCase()));
};

const recordRemovedDonor = (record: {
  id?: string;
  userId?: string;
  donorProfileId?: string;
  donorId?: string;
  email?: string;
}): void => {
  try {
    const keys = getRemovedDonorKeys();
    for (const val of [
      record.id,
      record.userId,
      record.donorProfileId,
      record.donorId,
      record.email,
    ]) {
      if (val && String(val).trim()) {
        keys.add(String(val).trim().toLowerCase());
      }
    }
    localStorage.setItem(STORAGE_KEYS.REMOVED_DONORS, JSON.stringify(Array.from(keys)));
  } catch {
    // ignore storage error
  }
};

const unrecordRemovedDonor = (record: {
  id?: string;
  userId?: string;
  donorProfileId?: string;
  donorId?: string;
  email?: string;
}): void => {
  try {
    const keys = getRemovedDonorKeys();
    if (keys.size === 0) return;
    for (const val of [
      record.id,
      record.userId,
      record.donorProfileId,
      record.donorId,
      record.email,
    ]) {
      if (val && String(val).trim()) {
        keys.delete(String(val).trim().toLowerCase());
      }
    }
    localStorage.setItem(STORAGE_KEYS.REMOVED_DONORS, JSON.stringify(Array.from(keys)));
  } catch {
    // ignore storage error
  }
};

interface DonorLocalMeta {
  additionalInfoRequested?: string;
  additionalInfoRequestedAt?: string;
  accountStatus?: 'Active' | 'Suspended';
  suspensionReason?: string;
  emailVerified?: boolean;
  emailVerifiedAt?: string;
}

const getDonorMetaMap = (): Record<string, DonorLocalMeta> => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DONOR_META);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const saveDonorMetaEntry = (
  keys: Array<string | undefined>,
  updates: Partial<DonorLocalMeta>
): void => {
  try {
    const map = getDonorMetaMap();
    for (const rawKey of keys) {
      const k = (rawKey || '').trim().toLowerCase();
      if (!k) continue;
      map[k] = { ...(map[k] || {}), ...updates };
    }
    localStorage.setItem(STORAGE_KEYS.DONOR_META, JSON.stringify(map));
  } catch {
    // ignore storage error
  }
};

const applyDonorMeta = (donor: Donor, metaMap?: Record<string, DonorLocalMeta>): Donor => {
  const map = metaMap || getDonorMetaMap();
  const idKey = (donor.id || '').trim().toLowerCase();
  const emailKey = (donor.email || '').trim().toLowerCase();
  const meta = (idKey && map[idKey]) || (emailKey && map[emailKey]) || undefined;
  if (!meta) return donor;
  return {
    ...donor,
    ...(meta.additionalInfoRequested !== undefined
      ? { additionalInfoRequested: meta.additionalInfoRequested }
      : {}),
    ...(meta.additionalInfoRequestedAt !== undefined
      ? { additionalInfoRequestedAt: meta.additionalInfoRequestedAt }
      : {}),
    ...(meta.accountStatus !== undefined ? { accountStatus: meta.accountStatus } : {}),
    ...(meta.suspensionReason !== undefined ? { suspensionReason: meta.suspensionReason } : {}),
    ...(meta.emailVerified !== undefined ? { emailVerified: meta.emailVerified } : {}),
    ...(meta.emailVerifiedAt !== undefined ? { emailVerifiedAt: meta.emailVerifiedAt } : {}),
  };
};

const isDemoVerifiedDonor = (
  record: {
    id?: string;
    userId?: string;
    donorProfileId?: string;
    donorId?: string;
    email?: string;
  } | null | undefined
): boolean => {
  if (!record) return false;
  const email = record.email?.trim().toLowerCase();
  const donorId = record.donorId?.trim().toUpperCase();
  return (
    record.id === 'donor-101' ||
    record.id === 'u-donor-1' ||
    record.userId === 'u-donor-1' ||
    record.donorProfileId === 'donor-101' ||
    donorId === 'BDS-D-0001' ||
    email === 'zain.abideen@student.uet.edu.pk'
  );
};

const getSavedArticleOrder = (): string[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ARTICLE_ORDER);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
};

const saveArticleOrderList = (items: Article[]): void => {
  try {
    localStorage.setItem(
      STORAGE_KEYS.ARTICLE_ORDER,
      JSON.stringify(items.map((a) => a.id))
    );
  } catch {
    // ignore storage error
  }
};

const sortArticlesBySavedOrder = (items: Article[], customOrder?: string[]): Article[] => {
  const savedOrder = customOrder && customOrder.length > 0 ? customOrder : getSavedArticleOrder();
  const fallbackOrder = INITIAL_ARTICLES.map((a) => a.id);
  const rankMap = new Map<string, number>();

  if (savedOrder.length > 0) {
    savedOrder.forEach((id, idx) => {
      if (!rankMap.has(id)) rankMap.set(id, idx);
    });
  } else {
    fallbackOrder.forEach((id, idx) => {
      if (!rankMap.has(id)) rankMap.set(id, idx);
    });
  }

  return [...items].sort((a, b) => {
    const ra = rankMap.get(a.id);
    const rb = rankMap.get(b.id);
    if (ra !== undefined && rb !== undefined) return ra - rb;
    if (ra !== undefined) return -1;
    if (rb !== undefined) return 1;
    return 0;
  });
};

const SEEDED_ADMINS: User[] = INITIAL_USERS.filter((u) => u.role === 'admin').map((u) => ({
  ...u,
  specialId: u.specialId || 'BDS-A-0001',
  designation: u.designation || 'Society Patron & Executive Admin',
  status: 'Active',
  addedBy: 'System Founder',
}));

const SEEDED_TEAM_ACCOUNTS: User[] = INITIAL_USERS.filter((u) => u.role === 'coordinator').map((u) => ({
  ...u,
  specialId: u.specialId || 'BDS-T-0001',
  designation: u.designation || 'Senior Emergency Coordinator',
  verificationStatus: 'Verified' as VerificationStatus,
  status: 'Active',
  verifiedBy: 'Engr. Haris Tariq (Society Patron)',
  verifiedAt: u.createdAt,
}));

const SEEDED_DONOR_ACCOUNTS: User[] = INITIAL_USERS.filter(
  (u) => u.role === 'donor' || u.role === 'requester'
);

const hashCredentialSecret = async (secret: string): Promise<string> => {
  try {
    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const encoded = new TextEncoder().encode(secret);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // fallback for restricted contexts
  }
  let hash = 0;
  for (let i = 0; i < secret.length; i++) {
    hash = (hash << 5) - hash + secret.charCodeAt(i);
    hash |= 0;
  }
  return `h-${Math.abs(hash).toString(16)}`;
};

const CLIENT_SESSION_ID = `client-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const isNotificationVisibleToUser = (
  notif: NotificationItem,
  role: UserRole,
  user: User | null
): boolean => {
  if (role === 'guest') return false;

  const matchesTargetUser = Boolean(
    (notif.targetUserId && user?.id && notif.targetUserId === user.id) ||
      (notif.targetDonorId &&
        user &&
        (user.donorProfileId === notif.targetDonorId || user.donorId === notif.targetDonorId)) ||
      (notif.targetEmail &&
        user?.email &&
        notif.targetEmail.toLowerCase() === user.email.toLowerCase())
  );

  if (notif.targetUserId || notif.targetDonorId || notif.targetEmail) {
    if (role === 'admin' || role === 'coordinator') {
      if (notif.recipientRole === 'donor' && !matchesTargetUser) return false;
      return true;
    }
    return matchesTargetUser;
  }

  if (role === 'admin' || role === 'coordinator') {
    if (notif.recipientRole === 'donor' || notif.recipientRole === 'requester') {
      return false;
    }
    return true;
  }

  if (role === 'donor') {
    if (notif.recipientRole === 'donor') return true;
    if (
      !notif.recipientRole &&
      (notif.type === 'emergency' ||
        notif.type === 'campaign' ||
        notif.category === 'emergency_request' ||
        notif.category === 'campaign')
    ) {
      return true;
    }
    return false;
  }

  if (role === 'requester') {
    if (notif.recipientRole === 'requester') return true;
    if (
      notif.category === 'request_status' ||
      notif.category === 'blood_request' ||
      notif.category === 'emergency_request' ||
      (!notif.recipientRole && notif.type === 'emergency')
    ) {
      return true;
    }
    return false;
  }

  return false;
};

const parseNotificationTimestampMs = (ts?: string): number => {
  if (!ts || typeof ts !== 'string') return 0;
  const parsed = Date.parse(ts);
  if (!Number.isNaN(parsed)) return parsed;
  return 0;
};

const normalizeLegacyNotificationList = (items: NotificationItem[]): NotificationItem[] => {
  const baselineMs = Date.now() - 24 * 60 * 60 * 1000;
  return items.map((item, idx) => {
    if (item.timestamp && !Number.isNaN(Date.parse(item.timestamp))) {
      return item;
    }
    const lower = (item.timestamp || '').toLowerCase().trim();
    let offsetMin = (idx + 1) * 10;
    const match = lower.match(/^(\d+)\s*(m|h|d)\s*ago$/);
    if (lower === 'just now') {
      offsetMin = 5;
    } else if (match) {
      const val = parseInt(match[1], 10) || 1;
      const unit = match[2];
      offsetMin = unit === 'm' ? val : unit === 'h' ? val * 60 : val * 24 * 60;
    }
    return {
      ...item,
      timestamp: new Date(baselineMs - offsetMin * 60 * 1000).toISOString(),
    };
  });
};

const mergeNotifications = (
  existing: NotificationItem[],
  incoming: NotificationItem[]
): NotificationItem[] => {
  const byId = new Map<string, NotificationItem>();

  for (const item of normalizeLegacyNotificationList(existing)) {
    if (item && item.id) {
      byId.set(item.id, item);
    }
  }

  for (const item of normalizeLegacyNotificationList(incoming)) {
    if (!item || !item.id) continue;
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
    } else {
      byId.set(item.id, {
        ...item,
        ...prev,
        ...item,
        read: Boolean(prev.read || item.read),
        category: item.category || prev.category,
        targetTab: item.targetTab || prev.targetTab,
        actorName: item.actorName || prev.actorName,
        actorRole: item.actorRole || prev.actorRole,
        targetUserId: item.targetUserId || prev.targetUserId,
        targetDonorId: item.targetDonorId || prev.targetDonorId,
        targetEmail: item.targetEmail || prev.targetEmail,
        entityType: item.entityType || prev.entityType,
        sourceClientId: item.sourceClientId || prev.sourceClientId,
      });
    }
  }

  return Array.from(byId.values())
    .sort((a, b) => parseNotificationTimestampMs(b.timestamp) - parseNotificationTimestampMs(a.timestamp))
    .slice(0, 150);
};

const LEGACY_REQUEST_CODE_MAP: Record<string, string> = {
  'BDS-2026-EM09': 'BDS-R-0001',
  'BDS-2026-TH14': 'BDS-R-0002',
  'BDS-2026-SG42': 'BDS-R-0003',
  'BDS-2026-CP88': 'BDS-R-0004',
  'BDS-2026-EM15': 'BDS-R-0005',
  'BDS-2026-TH28': 'BDS-R-0006',
};

const normalizeLegacyRequestCode = (code?: string): string => {
  if (!code) return '';
  const trimmed = code.trim();
  return LEGACY_REQUEST_CODE_MAP[trimmed.toUpperCase()] || trimmed;
};

const mergeBloodRequests = (
  existing: BloodRequest[],
  incoming: BloodRequest[]
): BloodRequest[] => {
  const byId = new Map<string, BloodRequest>();
  for (const req of existing) {
    if (req && req.id) {
      byId.set(req.id, { ...req, requestCode: normalizeLegacyRequestCode(req.requestCode) });
    }
  }
  for (const rawInc of incoming) {
    if (!rawInc || !rawInc.id) continue;
    const inc: BloodRequest = {
      ...rawInc,
      requestCode: normalizeLegacyRequestCode(rawInc.requestCode),
    };
    const prev = byId.get(inc.id);
    if (!prev) {
      byId.set(inc.id, inc);
    } else {
      const prevMs = Date.parse(prev.updatedAt || prev.createdAt || '') || 0;
      const incMs = Date.parse(inc.updatedAt || inc.createdAt || '') || 0;
      const newer = incMs >= prevMs ? inc : prev;
      const older = incMs >= prevMs ? prev : inc;
      byId.set(inc.id, {
        ...older,
        ...newer,
        requestCode: newer.requestCode || older.requestCode,
        requesterEmail: newer.requesterEmail || older.requesterEmail,
        attendantBloodGroup: newer.attendantBloodGroup || older.attendantBloodGroup,
        pickAndDropFacility: newer.pickAndDropFacility || older.pickAndDropFacility,
        alternativePhone: newer.alternativePhone || older.alternativePhone,
        hospitalCampusArea: newer.hospitalCampusArea || older.hospitalCampusArea,
        caseDescription: newer.caseDescription || older.caseDescription,
        statusUpdates:
          (newer.statusUpdates?.length || 0) >= (older.statusUpdates?.length || 0)
            ? newer.statusUpdates
            : older.statusUpdates,
      });
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0)
  );
};

const mergeDonationRecords = (
  existing: DonationRecord[],
  incoming: DonationRecord[]
): DonationRecord[] => {
  const byId = new Map<string, DonationRecord>();
  for (const rec of existing) {
    if (rec && rec.id) {
      byId.set(
        rec.id,
        rec.requestCode
          ? { ...rec, requestCode: normalizeLegacyRequestCode(rec.requestCode) }
          : rec
      );
    }
  }
  for (const rawInc of incoming) {
    if (!rawInc || !rawInc.id) continue;
    const inc = rawInc.requestCode
      ? { ...rawInc, requestCode: normalizeLegacyRequestCode(rawInc.requestCode) }
      : rawInc;
    const prev = byId.get(inc.id);
    if (!prev) {
      byId.set(inc.id, inc);
    } else {
      const prevMs = Date.parse(prev.verifiedAt || prev.createdAt || '') || 0;
      const incMs = Date.parse(inc.verifiedAt || inc.createdAt || '') || 0;
      byId.set(inc.id, incMs >= prevMs ? { ...prev, ...inc } : { ...inc, ...prev });
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) =>
      (Date.parse(b.createdAt || b.donationDate || '') || 0) -
      (Date.parse(a.createdAt || a.donationDate || '') || 0)
  );
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Auth session is strictly in-memory per active tab; clear any legacy persisted keys on startup
  const [currentRole, setCurrentRole] = useState<UserRole>(() => {
    clearPersistedAuthSession();
    return 'guest';
  });

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  
  const [currentPage, setCurrentPage] = useState<string>('home');
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [selectedCampaignSlug, setSelectedCampaignSlug] = useState<string | null>(null);
  const [selectedArticleSlug, setSelectedArticleSlug] = useState<string | null>(null);

  const [donors, setDonors] = useState<Donor[]>(() => {
    const removedKeys = getRemovedDonorKeys();
    const deprecatedIds = new Set([
      'd-001', 'd-002', 'd-003', 'd-004', 'd-005', 'd-006', 'd-007', 'd-008',
      'donor-102', 'donor-103', 'donor-104', 'donor-105', 'donor-106', 'donor-107', 'donor-108',
      'donor-pending', 'donor-rejected',
      'donor-1795122677546', 'donor-1795123044597',
    ]);
    const donorMetaMap = getDonorMetaMap();
    const normalizeDemoDonor = (d: Donor): Donor => {
      const withMeta = applyDonorMeta(d, donorMetaMap);
      if (
        isDemoVerifiedDonor(withMeta) &&
        !withMeta.verifiedBy &&
        withMeta.verificationStatus !== 'Rejected' &&
        withMeta.verificationStatus !== 'Unverified'
      ) {
        return {
          ...withMeta,
          donorId: withMeta.donorId || 'BDS-D-0001',
          userId: withMeta.userId || 'u-donor-1',
          verificationStatus: 'Verified',
        };
      }
      return withMeta;
    };
    const activeInitialDonors = INITIAL_DONORS
      .filter((d) => !isRemovedDonor(d, removedKeys))
      .map(normalizeDemoDonor);
    try {
      const savedV2 = localStorage.getItem(STORAGE_KEYS.DONORS);
      if (savedV2) {
        const parsed: Donor[] = JSON.parse(savedV2);
        const filtered = parsed
          .filter((d) => !deprecatedIds.has(d.id) && !isRemovedDonor(d, removedKeys))
          .map(normalizeDemoDonor);
        const existingIds = new Set(filtered.map((d) => d.id));
        const missing = activeInitialDonors.filter((d) => !existingIds.has(d.id));
        return [...filtered, ...missing];
      }
      const legacySaved = localStorage.getItem('bds_uet_donors_v1');
      if (legacySaved) {
        localStorage.removeItem('bds_uet_donors_v1');
        const parsed: Donor[] = JSON.parse(legacySaved);
        const customDonors = parsed
          .filter((d) => !deprecatedIds.has(d.id) && !isRemovedDonor(d, removedKeys))
          .map(normalizeDemoDonor);
        const existingIds = new Set(customDonors.map((d) => d.id));
        const missing = activeInitialDonors.filter((d) => !existingIds.has(d.id));
        return [...customDonors, ...missing];
      }
    } catch {
      // ignore storage parse error
    }
    return activeInitialDonors;
  });

  const [requests, setRequests] = useState<BloodRequest[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.REQUESTS);
    if (!saved) return INITIAL_REQUESTS;
    try {
      const parsed: BloodRequest[] = JSON.parse(saved).map((r: BloodRequest) => ({
        ...r,
        requestCode: normalizeLegacyRequestCode(r.requestCode),
      }));
      const existingIds = new Set(parsed.map((r) => r.id));
      const missingInitial = INITIAL_REQUESTS.filter((r) => !existingIds.has(r.id));
      return missingInitial.length > 0 ? [...parsed, ...missingInitial] : parsed;
    } catch {
      return INITIAL_REQUESTS;
    }
  });

  const [campaigns, setCampaigns] = useState<Campaign[]>(() => {
    // Purge deprecated storage keys
    try {
      localStorage.removeItem('bds_uet_campaigns_v1');
      localStorage.removeItem('bds_uet_campaigns_v2');
      localStorage.removeItem('bds_uet_campaigns_v3');
      localStorage.removeItem('bds_uet_campaigns_v4');
      localStorage.removeItem('bds_uet_campaigns_v5');
      localStorage.removeItem('bds_uet_campaigns_v6');
      localStorage.removeItem('bds_uet_campaigns_v7');
    } catch {
      // ignore
    }

    const saved = localStorage.getItem(STORAGE_KEYS.CAMPAIGNS);
    if (!saved) {
      localStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(INITIAL_CAMPAIGNS));
      return INITIAL_CAMPAIGNS;
    }
    try {
      const parsed: Campaign[] = JSON.parse(saved);
      const sanitized = parsed
        .filter((c) => {
          // Drop any old demo campaign ids or deprecated slugs
          if (
            [
              'camp-4',
              'camp-5',
              'camp-002',
              'camp-past-2',
              'camp-past-3',
              'camp-past-4',
              'camp-past-5',
            ].includes(c.id)
          ) {
            return false;
          }
          if (
            c.slug === 'annual-uet-narowal-blood-drive-2026' ||
            c.slug === 'narowal-winter-blood-drive' ||
            c.slug === 'cs-it-departmental-blood-drive-2026' ||
            c.slug === 'narowal-district-youth-emergency-drive' ||
            c.slug === 'narowal-campus-thalassemia-support-drive'
          ) {
            return false;
          }
          return true;
        })
        .map((c) => {
          if (c.featuredImage?.includes('unsplash.com')) {
            return { ...c, featuredImage: '/images/events/blood-drive-cs-dept-2026.jpeg' };
          }
          return c;
        });

      localStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(sanitized));
      return sanitized;
    } catch {
      localStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(INITIAL_CAMPAIGNS));
      return INITIAL_CAMPAIGNS;
    }
  });

  const [campaignRegistrations, setCampaignRegistrations] = useState<CampaignRegistration[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.REGISTRATIONS);
    if (!saved) return [];
    try {
      const parsed: CampaignRegistration[] = JSON.parse(saved);
      return parsed.filter((r) => r.campaignId !== 'camp-002' && r.campaignId !== 'camp-2');
    } catch {
      return [];
    }
  });

  const [volunteers, setVolunteers] = useState<Volunteer[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.VOLUNTEERS);
    return saved ? JSON.parse(saved) : INITIAL_VOLUNTEERS;
  });

  const [allNotifications, setAllNotifications] = useState<NotificationItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    if (!saved) return mergeNotifications([], INITIAL_NOTIFICATIONS);
    try {
      const parsed = JSON.parse(saved);
      return mergeNotifications(
        [],
        Array.isArray(parsed) ? parsed : INITIAL_NOTIFICATIONS
      );
    } catch {
      return mergeNotifications([], INITIAL_NOTIFICATIONS);
    }
  });

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.AUDIT_LOGS);
    return saved ? JSON.parse(saved) : INITIAL_AUDIT_LOGS;
  });

  const [contactMessages, setContactMessages] = useState<SupabaseContactMessage[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CONTACT_MSGS);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // fallback
      }
    }
    return [
      {
        id: 'msg-001',
        name: 'Engr. Tariq Mehmood',
        email: 'tariq.mehmood@uet.edu.pk',
        phone: '+92 300 4521980',
        subject: 'Blood Donation Camp Collaboration for Faculty & Staff',
        message:
          'Assalam-o-Alaikum, we would like to organize a dedicated blood donation camp in the Electrical Engineering Department next month. Could your team share the logistics checklist and requirements?',
        status: 'New',
        created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
      },
      {
        id: 'msg-002',
        name: 'Dr. Samina Kausar',
        email: 'dr.samina@dhqnarowal.gov.pk',
        phone: '+92 321 8891023',
        subject: 'Platelet Unit Protocol for Thalassemia Ward',
        message:
          'DHQ Hospital Narowal is planning a thalassemia registry update. We wish to coordinate with BDS UET Narowal coordinators to establish a weekly roster of 4 verified O+ and B+ donors.',
        status: 'In Review',
        resolved_by: 'Fatima Noor (BDS Coordinator)',
        created_at: new Date(Date.now() - 3600000 * 28).toISOString(),
      },
      {
        id: 'msg-003',
        name: 'Bilal Ahmad (Student 2023-CS-41)',
        email: 'bilal.ahmad@student.uet.edu.pk',
        phone: '+92 313 7762910',
        subject: 'Query regarding Blood Donation Certificate Issuance',
        message:
          'I donated blood during the Spring 2026 Camp at Student Center. How can I download my verified digital volunteer certificate for my academic portfolio?',
        status: 'Resolved',
        resolved_by: 'BDS Desk Coordinator',
        created_at: new Date(Date.now() - 3600000 * 72).toISOString(),
      },
    ];
  });

  const [emergencyAlerts, setEmergencyAlerts] = useState<SupabaseEmergencyAlert[]>([]);
  const [donationRecords, setDonationRecords] = useState<DonationRecord[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.DONATIONS);
    if (!saved) return INITIAL_DONATION_RECORDS;
    try {
      const parsed: DonationRecord[] = JSON.parse(saved).map((r: DonationRecord) =>
        r.requestCode ? { ...r, requestCode: normalizeLegacyRequestCode(r.requestCode) } : r
      );
      const existingIds = new Set(parsed.map((r) => r.id));
      const missing = INITIAL_DONATION_RECORDS.filter((r) => !existingIds.has(r.id));
      return missing.length > 0 ? [...parsed, ...missing] : parsed;
    } catch {
      return INITIAL_DONATION_RECORDS;
    }
  });

  const [admins, setAdmins] = useState<User[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ADMINS);
    if (!saved) return SEEDED_ADMINS;
    try {
      const parsed: User[] = JSON.parse(saved);
      if (!Array.isArray(parsed) || parsed.length === 0) return SEEDED_ADMINS;
      const normalized = parsed.map((a) =>
        a.id === 'u-admin' && a.specialId === 'BDS-PATRON-01'
          ? { ...a, specialId: 'BDS-A-0001' }
          : a
      );
      const existingIds = new Set(normalized.map((a) => a.id));
      const missingSeeded = SEEDED_ADMINS.filter((s) => !existingIds.has(s.id));
      return [...normalized, ...missingSeeded];
    } catch {
      return SEEDED_ADMINS;
    }
  });

  const [teamAccounts, setTeamAccounts] = useState<User[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.TEAM_ACCOUNTS);
    if (!saved) return SEEDED_TEAM_ACCOUNTS;
    try {
      const parsed: User[] = JSON.parse(saved);
      if (!Array.isArray(parsed) || parsed.length === 0) return SEEDED_TEAM_ACCOUNTS;
      const normalized = parsed.map((t) =>
        t.id === 'u-coord' && t.specialId === 'BDS-COORD-2026'
          ? { ...t, specialId: 'BDS-T-0001' }
          : t
      );
      const existingIds = new Set(normalized.map((t) => t.id));
      const missingSeeded = SEEDED_TEAM_ACCOUNTS.filter((s) => !existingIds.has(s.id));
      return [...normalized, ...missingSeeded];
    } catch {
      return SEEDED_TEAM_ACCOUNTS;
    }
  });

  const [donorAccounts, setDonorAccounts] = useState<User[]>(() => {
    const removedKeys = getRemovedDonorKeys();
    const activeSeeded = SEEDED_DONOR_ACCOUNTS.filter((s) => !isRemovedDonor(s, removedKeys));
    const saved = localStorage.getItem(STORAGE_KEYS.DONOR_ACCOUNTS);
    if (!saved) return activeSeeded;
    try {
      const parsed: User[] = JSON.parse(saved);
      if (!Array.isArray(parsed) || parsed.length === 0) return activeSeeded;
      const normalized = parsed
        .filter((d) => !isRemovedDonor(d, removedKeys))
        .map((d) =>
          isDemoVerifiedDonor(d)
            ? {
                ...d,
                donorProfileId: d.donorProfileId || 'donor-101',
                donorId: !d.donorId || d.donorId === 'BDS-DNR-101' ? 'BDS-D-0001' : d.donorId,
                verificationStatus:
                  d.verificationStatus === 'Rejected' || d.verificationStatus === 'Unverified'
                    ? d.verificationStatus
                    : ('Verified' as VerificationStatus),
              }
            : d
        );
      const existingIds = new Set(normalized.map((d) => d.id));
      const missingSeeded = activeSeeded.filter((s) => !existingIds.has(s.id));
      return [...normalized, ...missingSeeded];
    } catch {
      return activeSeeded;
    }
  });

  const [articles, setArticles] = useState<Article[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ARTICLES);
    if (saved) {
      try {
        const parsed: Article[] = JSON.parse(saved);
        const filtered = parsed.filter(
          (a) =>
            a.id !== 'art-pre-donation' &&
            a.id !== 'art-post-donation' &&
            a.id !== 'art-2' &&
            a.id !== 'art-4' &&
            a.slug !== 'pre-donation-checklist-preparation-protocol' &&
            a.slug !== 'post-donation-care-rapid-recovery-protocol' &&
            a.slug !== 'what-to-do-before-during-and-after-donating-blood' &&
            a.slug !== 'how-emergency-blood-requests-work-in-pakistan'
        );
        const canonicalArticleMap = new Map(INITIAL_ARTICLES.map((a) => [a.slug, a]));
        const canonicalImageSlugs = new Set([
          'who-can-donate-blood-complete-eligibility-guide',
          'why-is-blood-donation-important-lifesaving-impact',
          'debunking-common-blood-donation-myths',
          'blood-donation-for-thalassemia-patients-lifeline-guide',
          'dietary-guide-to-boost-hemoglobin-before-donation',
          'platelet-apheresis-sdp-oncology-dengue-rescue',
        ]);
        const synced = filtered.map((a) => {
          const canonical = canonicalArticleMap.get(a.slug);
          if (!canonical) {
            return a.featuredImage?.includes('unsplash.com')
              ? { ...a, featuredImage: '/images/guide/why-donate-blood.jpeg' }
              : a;
          }
          // Preserve Admin/Team edits once an article has been explicitly edited/reviewed
          if (a.reviewedBy) {
            return a.featuredImage?.includes('unsplash.com')
              ? { ...a, featuredImage: canonical.featuredImage }
              : a;
          }
          return {
            ...a,
            author: canonical.author,
            authorRole: canonical.authorRole,
            authorEmail: canonical.authorEmail,
            authorAffiliation: canonical.authorAffiliation,
            ...(canonicalImageSlugs.has(a.slug) ? { featuredImage: canonical.featuredImage } : {}),
          };
        });
        const existingSlugs = new Set(synced.map((a) => a.slug));
        const missing = INITIAL_ARTICLES.filter((a) => !existingSlugs.has(a.slug));
        return sortArticlesBySavedOrder([...synced, ...missing]);
      } catch {
        return sortArticlesBySavedOrder(INITIAL_ARTICLES);
      }
    }
    return sortArticlesBySavedOrder(INITIAL_ARTICLES);
  });

  const [stories] = useState<SuccessStory[]>(INITIAL_STORIES);
  const [faqs] = useState<FAQItem[]>(INITIAL_FAQS);

  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.GALLERY_ITEMS);
    if (!saved) return GALLERY_ITEMS;
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item: GalleryItem) => item && item.image && !item.image.includes('unsplash.com')
        );
      }
      return GALLERY_ITEMS;
    } catch {
      return GALLERY_ITEMS;
    }
  });

  const [galleryAlbums, setGalleryAlbums] = useState<GalleryAlbum[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.GALLERY_ALBUMS);
    if (!saved) return GALLERY_ALBUMS;
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.map((album: GalleryAlbum) =>
          syncAlbumPreviewFields({
            ...album,
            allImages: (album.allImages || []).filter(
              (img) => img && img.url && !img.url.includes('unsplash.com')
            ),
          })
        );
      }
      return GALLERY_ALBUMS;
    } catch {
      return GALLERY_ALBUMS;
    }
  });

  const [gallerySubmissions, setGallerySubmissions] = useState<GallerySubmission[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.GALLERY_SUBMISSIONS);
    if (!saved) return [];
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [coreTeamMembers, setCoreTeamMembers] = useState<CoreTeamMember[]>(() => {
    const savedV14 = localStorage.getItem(STORAGE_KEYS.CORE_TEAM);
    if (savedV14) {
      try {
        const parsed = JSON.parse(savedV14);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((m) => m && typeof m.id === 'string' && typeof m.name === 'string');
          if (valid.length > 0) {
            const canonicalById = new Map(
              INITIAL_CORE_TEAM_MEMBERS.map((m) => [m.id, m])
            );
            const isLegacyPlaceholderEmail = (email?: string) =>
              !email || email.endsWith('@narowal.uet.edu.pk') || email === 'bdssuet@gmail.com';
            return valid.map((m) => {
              const canonical = canonicalById.get(m.id);
              return {
                ...m,
                photo: m.photo || canonical?.photo || '',
                email:
                  canonical && isLegacyPlaceholderEmail(m.email)
                    ? canonical.email
                    : m.email,
              };
            });
          }
        }
      } catch {
        return INITIAL_CORE_TEAM_MEMBERS;
      }
    }

    const legacyRaw =
      localStorage.getItem('bds_uet_core_team_v13') ||
      localStorage.getItem('bds_uet_core_team_v12') ||
      localStorage.getItem('bds_uet_core_team_v11') ||
      localStorage.getItem('bds_uet_core_team_v10') ||
      localStorage.getItem('bds_uet_core_team_v9') ||
      localStorage.getItem('bds_uet_core_team_v8') ||
      localStorage.getItem('bds_uet_core_team_v7') ||
      localStorage.getItem('bds_uet_core_team_v6') ||
      localStorage.getItem('bds_uet_core_team_v5') ||
      localStorage.getItem('bds_uet_core_team_v4') ||
      localStorage.getItem('bds_uet_core_team_v3') ||
      localStorage.getItem('bds_uet_core_team_v2') ||
      localStorage.getItem('bds_uet_core_team_v1');
    if (!legacyRaw) return INITIAL_CORE_TEAM_MEMBERS;

    try {
      const parsed = JSON.parse(legacyRaw);
      if (Array.isArray(parsed)) {
        const slotRemap: Record<string, string> = {
          'hamza-sheikh': 'rai-ehsan-ali',
          'dawud-malik': 'faizan-abbas',
          'mahnoor-asif': 'umer-amjad',
          'farhan-ali': 'muhammad-hamza',
        };
        const placeholderWingIds = new Set([
          'wing1-member-1',
          'wing1-member-2',
          'wing1-member-3',
          'wing2-member-1',
          'wing2-member-2',
          'wing2-member-3',
          'wing3-member-1',
          'wing3-member-2',
          'wing3-member-3',
          'zainab-fatima',
          'usama-raza',
        ]);

        const storedById = new Map<string, CoreTeamMember>();
        const customExtras: CoreTeamMember[] = [];
        const canonicalIds = new Set(INITIAL_CORE_TEAM_MEMBERS.map((m) => m.id));

        for (const rawItem of parsed) {
          if (!rawItem || typeof rawItem.id !== 'string' || typeof rawItem.name !== 'string') continue;
          if (placeholderWingIds.has(rawItem.id)) continue;
          const mappedId = slotRemap[rawItem.id] || rawItem.id;
          if (canonicalIds.has(mappedId)) {
            storedById.set(mappedId, rawItem);
          } else {
            customExtras.push(rawItem);
          }
        }

        const isLegacyPlaceholderEmail = (email?: string) =>
          !email || email.endsWith('@narowal.uet.edu.pk') || email === 'bdssuet@gmail.com';

        const migratedCanonical = INITIAL_CORE_TEAM_MEMBERS.map((canonical) => {
          const prev = storedById.get(canonical.id);
          if (!prev) return canonical;
          return {
            ...canonical,
            photo: prev.photo || canonical.photo,
            bio: prev.bio || canonical.bio,
            email: isLegacyPlaceholderEmail(prev.email) ? canonical.email : prev.email,
            phone: prev.phone || canonical.phone,
            linkedin: prev.linkedin || canonical.linkedin,
            instagram: prev.instagram || canonical.instagram,
            twitter: prev.twitter || canonical.twitter,
          };
        });

        return [...migratedCanonical, ...customExtras];
      }
      return INITIAL_CORE_TEAM_MEMBERS;
    } catch {
      return INITIAL_CORE_TEAM_MEMBERS;
    }
  });

  const [siteContact, setSiteContact] = useState<SiteContactSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SITE_CONTACT);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            officialEmail:
              typeof parsed.officialEmail === 'string' && parsed.officialEmail.trim()
                ? parsed.officialEmail.trim()
                : DEFAULT_SITE_CONTACT.officialEmail,
            primaryPhone:
              typeof parsed.primaryPhone === 'string' && parsed.primaryPhone.trim()
                ? parsed.primaryPhone.trim()
                : DEFAULT_SITE_CONTACT.primaryPhone,
            secondaryPhone:
              typeof parsed.secondaryPhone === 'string'
                ? parsed.secondaryPhone.trim()
                : DEFAULT_SITE_CONTACT.secondaryPhone,
            tertiaryPhone:
              typeof parsed.tertiaryPhone === 'string'
                ? parsed.tertiaryPhone.trim()
                : DEFAULT_SITE_CONTACT.tertiaryPhone,
            campusLocation:
              typeof parsed.campusLocation === 'string' && parsed.campusLocation.trim()
                ? parsed.campusLocation.trim()
                : DEFAULT_SITE_CONTACT.campusLocation,
            updatedAt:
              typeof parsed.updatedAt === 'string'
                ? parsed.updatedAt
                : DEFAULT_SITE_CONTACT.updatedAt,
            updatedBy: typeof parsed.updatedBy === 'string' ? parsed.updatedBy : undefined,
          };
        }
      }
    } catch {
      // ignore storage error
    }
    return DEFAULT_SITE_CONTACT;
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Supabase Connection Status
  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseStatusState>({
    connected: true,
    tablesInitialized: false,
    isSyncing: false,
  });

  // Sync to local storage for instant offline resilience
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DONORS, JSON.stringify(donors));
  }, [donors]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(requests));
  }, [requests]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(campaigns));
  }, [campaigns]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.REGISTRATIONS, JSON.stringify(campaignRegistrations));
  }, [campaignRegistrations]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.VOLUNTEERS, JSON.stringify(volunteers));
  }, [volunteers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(allNotifications));
  }, [allNotifications]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ARTICLES, JSON.stringify(articles));
  }, [articles]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CONTACT_MSGS, JSON.stringify(contactMessages));
  }, [contactMessages]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DONATIONS, JSON.stringify(donationRecords));
  }, [donationRecords]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ADMINS, JSON.stringify(admins));
  }, [admins]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TEAM_ACCOUNTS, JSON.stringify(teamAccounts));
  }, [teamAccounts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DONOR_ACCOUNTS, JSON.stringify(donorAccounts));
  }, [donorAccounts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.GALLERY_ITEMS, JSON.stringify(galleryItems));
    } catch {
      showToastRef.current(
        'Browser Storage Limit Reached',
        'Try removing older uploaded photos or using smaller image files so changes persist.',
        'warning'
      );
    }
  }, [galleryItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.GALLERY_ALBUMS, JSON.stringify(galleryAlbums));
    } catch {
      showToastRef.current(
        'Browser Storage Limit Reached',
        'Try removing older album photos or using smaller image files so changes persist.',
        'warning'
      );
    }
  }, [galleryAlbums]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.GALLERY_SUBMISSIONS, JSON.stringify(gallerySubmissions));
    } catch {
      showToastRef.current(
        'Browser Storage Limit Reached',
        'Try approving or clearing older gallery submissions to free browser storage.',
        'warning'
      );
    }
  }, [gallerySubmissions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CORE_TEAM, JSON.stringify(coreTeamMembers));
    } catch {
      showToastRef.current(
        'Browser Storage Limit Reached',
        'Try using smaller portrait images or image URLs so Core Team changes persist.',
        'warning'
      );
    }
  }, [coreTeamMembers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SITE_CONTACT, JSON.stringify(siteContact));
    } catch {
      // ignore storage error
    }
  }, [siteContact]);

  // Cross-tab real-time synchronization via localStorage storage events
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (!e.key || !e.newValue) return;
      try {
        if (e.key === STORAGE_KEYS.SITE_CONTACT) {
          const parsed = JSON.parse(e.newValue);
          if (parsed && typeof parsed === 'object' && parsed.officialEmail) {
            setSiteContact(parsed as SiteContactSettings);
          }
        } else if (e.key === STORAGE_KEYS.CORE_TEAM) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setCoreTeamMembers(parsed as CoreTeamMember[]);
          }
        } else if (e.key === STORAGE_KEYS.ADMINS) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setAdmins(parsed as User[]);
          }
        } else if (e.key === STORAGE_KEYS.REQUESTS) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setRequests((prev) => mergeBloodRequests(prev, parsed as BloodRequest[]));
          }
        } else if (e.key === STORAGE_KEYS.DONATIONS) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setDonationRecords((prev) => mergeDonationRecords(prev, parsed as DonationRecord[]));
          }
        } else if (e.key === STORAGE_KEYS.DONORS) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setDonors(parsed as Donor[]);
          }
        } else if (e.key === STORAGE_KEYS.CONTACT_MSGS) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setContactMessages(parsed as SupabaseContactMessage[]);
          }
        }
      } catch {
        // ignore malformed storage sync payload
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Toast system
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
      setToasts((prev) => [...prev, { id, title, message, type }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4800);
    },
    [dismissToast]
  );

  // Refs for fresh access inside WebSocket & Supabase Realtime listeners
  const wsRef = useRef<WebSocket | null>(null);
  const processedNotifIdsRef = useRef<Set<string>>(
    new Set(allNotifications.map((n) => n.id))
  );
  const currentRoleRef = useRef<UserRole>(currentRole);
  const currentUserRef = useRef<User | null>(currentUser);
  const showToastRef = useRef(showToast);
  const pendingAutoLogoutNoticeRef = useRef<boolean>(false);
  const refreshFromSupabaseRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    currentRoleRef.current = currentRole;
  }, [currentRole]);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    showToastRef.current = showToast;
  }, [showToast]);

  // Add audit log entry
  const recordAudit = useCallback(
    (action: string, details: string, targetId?: string) => {
      const newLog: AuditLog = {
        id: `log-${Date.now()}`,
        action,
        details,
        performerName: currentUser ? currentUser.name : 'Public User / Guest',
        performerRole: currentRole,
        timestamp: new Date().toISOString(),
        targetId,
      };
      setAuditLogs((prev) => [newLog, ...prev]);
      SupabaseDataService.logAudit(action, details, newLog.performerName, currentRole);
    },
    [currentUser, currentRole]
  );

  const isValidEmailAddress = useCallback((rawEmail?: string): boolean => {
    const clean = (rawEmail || '').trim();
    return Boolean(clean && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean));
  }, []);

  const getEmailNotSentDetail = useCallback((emailRes: EmailSendResult): string => {
    if (emailRes.networkError || emailRes.configured) {
      return emailRes.error || emailRes.reason || 'delivery error';
    }
    return (
      emailRes.reason ||
      emailRes.error ||
      'Email provider key (BREVO_API_KEY) is not active on this server URL. Test in the Development preview or add BREVO_API_KEY to Cloud Run environment variables.'
    );
  }, []);

  const dispatchAccountEmail = useCallback(
    async (
      payload: TransactionalEmailPayload,
      targetId?: string
    ): Promise<EmailSendResult> => {
      const res = await sendTransactionalEmail(payload);
      if (res.sent) {
        recordAudit(
          'EMAIL_SENT',
          `Email delivered to ${payload.to} (${res.provider || 'email'}) — Subject: "${payload.subject}"${payload.issuedId ? ` [ID: ${payload.issuedId}]` : ''}.`,
          targetId
        );
      } else if (!res.configured && !res.networkError) {
        recordAudit(
          'EMAIL_NOT_CONFIGURED',
          `${res.reason || res.error || 'Email provider key (BREVO_API_KEY) is not active on this server URL.'} Recipient: ${payload.to}. Subject: "${payload.subject}".`,
          targetId
        );
      } else {
        recordAudit(
          'EMAIL_FAILED',
          `Failed to deliver email to ${payload.to}: ${res.error || res.reason || 'Unknown delivery error'}.`,
          targetId
        );
      }
      return res;
    },
    [recordAudit]
  );

  const emailVerificationSentRef = useRef<Map<string, number>>(new Map());

  const requestDonorEmailVerification = useCallback(
    async (
      rawEmail: string,
      recipientName?: string
    ): Promise<{ sent: boolean; configured: boolean; error?: string }> => {
      const cleanEmail = (rawEmail || '').trim().toLowerCase();
      if (!isValidEmailAddress(cleanEmail)) {
        return { sent: false, configured: true, error: 'Valid email address is required.' };
      }
      const res = await requestDonorEmailVerificationCode(cleanEmail, recipientName);
      if (res.sent) {
        emailVerificationSentRef.current.set(cleanEmail, Date.now());
        recordAudit(
          'EMAIL_SENT',
          `Email verification code delivered to ${cleanEmail} (${res.provider || 'email'}) — Subject: "BDS UET Narowal — Verify Your Donor Email Address".`
        );
      } else if (!res.configured && !res.networkError) {
        recordAudit(
          'EMAIL_NOT_CONFIGURED',
          `${res.reason || res.error || 'BREVO_API_KEY is not active on this server URL.'} Recipient: ${cleanEmail}.`
        );
      } else {
        recordAudit(
          'EMAIL_FAILED',
          `Failed to deliver email verification code to ${cleanEmail}: ${res.error || res.reason || 'Unknown delivery error'}.`
        );
      }
      return { sent: res.sent, configured: res.configured, error: res.reason || res.error };
    },
    [isValidEmailAddress, recordAudit]
  );

  const confirmDonorEmailVerification = useCallback(
    async (rawEmail: string, code: string): Promise<{ verified: boolean; error?: string }> => {
      const cleanEmail = (rawEmail || '').trim().toLowerCase();
      const res = await verifyDonorEmailCode(cleanEmail, code);
      if (!res.verified) {
        return res;
      }

      const verifiedAt = new Date().toISOString();
      const matchingDonor = donors.find((d) => d.email.toLowerCase() === cleanEmail);
      saveDonorMetaEntry([matchingDonor?.id, cleanEmail], {
        emailVerified: true,
        emailVerifiedAt: verifiedAt,
      });

      setDonors((prev) =>
        prev.map((d) =>
          d.email.toLowerCase() === cleanEmail
            ? { ...d, emailVerified: true, emailVerifiedAt: verifiedAt }
            : d
        )
      );
      setDonorAccounts((prev) =>
        prev.map((acc) =>
          acc.email.toLowerCase() === cleanEmail
            ? { ...acc, emailVerified: true, emailVerifiedAt: verifiedAt }
            : acc
        )
      );

      if (currentUserRef.current && currentUserRef.current.email.toLowerCase() === cleanEmail) {
        const updatedUser: User = {
          ...currentUserRef.current,
          emailVerified: true,
          emailVerifiedAt: verifiedAt,
        };
        setCurrentUser(updatedUser);
      }

      recordAudit(
        'DONOR_EMAIL_VERIFIED',
        `Donor email address verified successfully for ${cleanEmail}.`,
        matchingDonor?.id
      );

      return { verified: true };
    },
    [donors, recordAudit]
  );

  const dispatchAdminAlertEmails = useCallback(
    async (
      buildPayload: (recipientName: string, roleLabel: string) => Omit<TransactionalEmailPayload, 'to'>,
      targetId?: string,
      options?: { excludeEmails?: string[] }
    ): Promise<number> => {
      const sentTargets = new Set<string>();
      const excluded = new Set(
        (options?.excludeEmails || [])
          .map((e) => (e || '').trim().toLowerCase())
          .filter(Boolean)
      );
      const queue: TransactionalEmailPayload[] = [];

      const enqueue = (rawEmail: string | undefined, name: string, roleLabel: string) => {
        const clean = (rawEmail || '').trim();
        if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return;
        const key = clean.toLowerCase();
        if (excluded.has(key) || sentTargets.has(key)) return;
        sentTargets.add(key);
        queue.push({ ...buildPayload(name, roleLabel), to: clean });
      };

      const remoteAdmins = await SupabaseDataService.getAdminUsers().catch(() => null);
      const mergedAdminsByEmail = new Map<string, User>();
      for (const seeded of SEEDED_ADMINS) {
        if (seeded.email) mergedAdminsByEmail.set(seeded.email.toLowerCase(), seeded);
      }
      for (const localAdm of admins) {
        if (localAdm.email) mergedAdminsByEmail.set(localAdm.email.toLowerCase(), localAdm);
      }
      if (remoteAdmins && remoteAdmins.length > 0) {
        for (const remoteAdm of remoteAdmins) {
          if (!remoteAdm.email) continue;
          const key = remoteAdm.email.toLowerCase();
          const localMatch = mergedAdminsByEmail.get(key);
          mergedAdminsByEmail.set(key, {
            ...remoteAdm,
            status: localMatch?.status || remoteAdm.status || 'Active',
            designation: localMatch?.designation || remoteAdm.designation,
          });
        }
      }

      for (const adm of mergedAdminsByEmail.values()) {
        if (adm.status === 'Suspended') continue;
        enqueue(adm.email, adm.name, adm.designation || 'BDS Administrator');
      }
      enqueue(siteContact.officialEmail || 'bdssuet@gmail.com', 'BDS UET Narowal Desk', 'Executive Dispatch Inbox');

      if (queue.length === 0) return 0;
      const results = await Promise.allSettled(
        queue.map((item) => dispatchAccountEmail(item, targetId))
      );
      return results.filter((r) => r.status === 'fulfilled' && r.value.sent).length;
    },
    [admins, dispatchAccountEmail, siteContact.officialEmail]
  );

  const visibleNotifications = useMemo(() => {
    return allNotifications.filter((n) =>
      isNotificationVisibleToUser(n, currentRole, currentUser)
    );
  }, [allNotifications, currentRole, currentUser]);

  // Add in-app notification & broadcast in real-time to all connected users
  const addNotification = useCallback(
    (notif: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => {
      const fallbackActor =
        currentRoleRef.current === 'admin'
          ? 'BDS Admin'
          : currentRoleRef.current === 'coordinator'
          ? 'BDS Coordinator'
          : currentRoleRef.current === 'donor'
          ? 'Registered Donor'
          : currentRoleRef.current === 'requester'
          ? 'Requester'
          : 'Public Visitor';

      const newNotif: NotificationItem = {
        ...notif,
        id: `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        actorName: notif.actorName || currentUserRef.current?.name || fallbackActor,
        actorRole: notif.actorRole || currentRoleRef.current,
        sourceClientId: CLIENT_SESSION_ID,
        read: false,
        timestamp: new Date().toISOString(),
      };

      processedNotifIdsRef.current.add(newNotif.id);
      setAllNotifications((prev) => mergeNotifications(prev, [newNotif]));

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        try {
          wsRef.current.send(
            JSON.stringify({ event: 'notification:emit', payload: newNotif })
          );
        } catch {
          fetch('/api/notifications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newNotif),
          }).catch(() => {});
        }
      } else {
        fetch('/api/notifications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newNotif),
        }).catch(() => {});
      }

      SupabaseDataService.createNotification(newNotif);
    },
    []
  );

  const markNotificationRead = useCallback((id: string) => {
    setAllNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify({ event: 'notification:read', payload: { id } }));
      } catch {
        // ignore
      }
    } else {
      fetch('/api/notifications/read', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      }).catch(() => {});
    }
    SupabaseDataService.markNotificationRead(id);
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setAllNotifications((prev) =>
      prev.map((n) =>
        isNotificationVisibleToUser(n, currentRoleRef.current, currentUserRef.current)
          ? { ...n, read: true }
          : n
      )
    );
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(
          JSON.stringify({ event: 'notification:read', payload: { all: true } })
        );
      } catch {
        // ignore
      }
    } else {
      fetch('/api/notifications/read', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true }),
      }).catch(() => {});
    }
    SupabaseDataService.markAllNotificationsRead();
  }, []);

  const unreadNotificationCount = useMemo(() => {
    return visibleNotifications.filter((n) => !n.read).length;
  }, [visibleNotifications]);

  // Supabase Data Sync
  const refreshFromSupabase = useCallback(async () => {
    setSupabaseStatus((prev) => ({ ...prev, isSyncing: true }));
    try {
      const conn = await SupabaseDataService.checkConnection();
      setSupabaseStatus({
        connected: conn.connected,
        tablesInitialized: conn.tablesInitialized,
        isSyncing: false,
        lastSyncedAt: new Date().toLocaleTimeString(),
        error: conn.error,
      });

      if (conn.tablesInitialized) {
        // Fetch remote tables in parallel
        const [
          remoteDonors,
          remoteRequests,
          remoteCampaigns,
          remoteArticles,
          remoteMessages,
          remoteDonations,
          remoteVolunteers,
          remoteNotifications,
          remoteAdmins,
          remoteTeamUsers,
          remoteDonorUsers,
        ] = await Promise.all([
          SupabaseDataService.getDonors(),
          SupabaseDataService.getBloodRequests(),
          SupabaseDataService.getCampaigns(),
          SupabaseDataService.getArticles(),
          SupabaseDataService.getContactMessages(),
          SupabaseDataService.getDonationRecords(),
          SupabaseDataService.getVolunteers(),
          SupabaseDataService.getNotifications(),
          SupabaseDataService.getAdminUsers(),
          SupabaseDataService.getTeamUsers(),
          SupabaseDataService.getDonorUsers(),
        ]);

        const removedKeys = getRemovedDonorKeys();
        let syncedDonorsSnapshot: Donor[] | null = null;

        if (remoteDonors) {
          const deprecatedDonorIds = new Set([
            'd-001', 'd-002', 'd-003', 'd-004', 'd-005', 'd-006', 'd-007', 'd-008',
            'donor-102', 'donor-103', 'donor-104', 'donor-105', 'donor-106', 'donor-107', 'donor-108',
            'donor-pending', 'donor-rejected',
            'donor-1795122677546', 'donor-1795123044597',
          ]);

          for (const d of remoteDonors) {
            if (deprecatedDonorIds.has(d.id) || isRemovedDonor(d, removedKeys)) {
              SupabaseDataService.deleteDonor(d.id).catch(() => {});
            }
          }

          const donorMetaMap = getDonorMetaMap();
          const validRemote = remoteDonors
            .filter((d) => !deprecatedDonorIds.has(d.id) && !isRemovedDonor(d, removedKeys))
            .map((d) => {
              const withMeta = applyDonorMeta(d, donorMetaMap);
              if (
                isDemoVerifiedDonor(withMeta) &&
                !withMeta.verifiedBy &&
                withMeta.verificationStatus !== 'Rejected' &&
                withMeta.verificationStatus !== 'Unverified' &&
                (withMeta.verificationStatus !== 'Verified' || !withMeta.donorId)
              ) {
                const healed: Donor = {
                  ...withMeta,
                  donorId: withMeta.donorId || 'BDS-D-0001',
                  userId: withMeta.userId || 'u-donor-1',
                  verificationStatus: 'Verified',
                };
                SupabaseDataService.saveDonor(healed).catch(() => {});
                return healed;
              }
              return withMeta;
            });
          const remoteIds = new Set(validRemote.map((d) => d.id));
          const missingCanonical = INITIAL_DONORS
            .filter((d) => !remoteIds.has(d.id) && !isRemovedDonor(d, removedKeys))
            .map((d) => applyDonorMeta(d, donorMetaMap));

          for (const canonical of missingCanonical) {
            SupabaseDataService.saveDonor(canonical).catch(() => {});
          }

          syncedDonorsSnapshot = [...validRemote, ...missingCanonical];
          setDonors(syncedDonorsSnapshot);
        }
        if (remoteRequests && remoteRequests.length > 0) {
          setRequests((prev) => mergeBloodRequests(prev, remoteRequests));
        }
        if (remoteDonations && remoteDonations.length > 0) {
          setDonationRecords((prev) => mergeDonationRecords(prev, remoteDonations));
        }
        if (remoteVolunteers && remoteVolunteers.length > 0) {
          setVolunteers(remoteVolunteers);
        }
        if (remoteAdmins && remoteAdmins.length > 0) {
          setAdmins((prev) => {
            const byEmail = new Map<string, User>();
            for (const s of SEEDED_ADMINS) {
              byEmail.set(s.email.toLowerCase(), s);
            }
            for (const localAdmin of prev) {
              byEmail.set(localAdmin.email.toLowerCase(), localAdmin);
            }
            for (const remoteAdmin of remoteAdmins) {
              const key = remoteAdmin.email.toLowerCase();
              const existing = byEmail.get(key);
              const normalizedRemoteId =
                remoteAdmin.id === 'u-admin' && remoteAdmin.specialId === 'BDS-PATRON-01'
                  ? 'BDS-A-0001'
                  : remoteAdmin.specialId;
              byEmail.set(key, {
                ...remoteAdmin,
                status: existing?.status || remoteAdmin.status || 'Active',
                addedBy: existing?.addedBy || remoteAdmin.addedBy,
                designation: existing?.designation || remoteAdmin.designation,
                specialId: normalizedRemoteId || existing?.specialId,
                passwordHash: remoteAdmin.passwordHash || existing?.passwordHash,
              });
            }
            return Array.from(byEmail.values());
          });
        }
        if (remoteTeamUsers && remoteTeamUsers.length > 0) {
          setTeamAccounts((prev) => {
            const byEmail = new Map<string, User>();
            for (const s of SEEDED_TEAM_ACCOUNTS) {
              byEmail.set(s.email.toLowerCase(), s);
            }
            for (const localTeam of prev) {
              byEmail.set(localTeam.email.toLowerCase(), localTeam);
            }
            for (const remoteTeam of remoteTeamUsers) {
              const key = remoteTeam.email.toLowerCase();
              const existing = byEmail.get(key);
              const normalizedRemoteId =
                remoteTeam.id === 'u-coord' && remoteTeam.specialId === 'BDS-COORD-2026'
                  ? 'BDS-T-0001'
                  : remoteTeam.specialId;
              const resolvedSpecialId = normalizedRemoteId || existing?.specialId;
              const resolvedVerification: VerificationStatus = resolvedSpecialId
                ? existing?.verificationStatus === 'Unverified'
                  ? 'Unverified'
                  : 'Verified'
                : existing?.verificationStatus || 'Pending';
              byEmail.set(key, {
                ...remoteTeam,
                status: existing?.status || remoteTeam.status || 'Active',
                designation: existing?.designation || remoteTeam.designation || 'Team Coordinator',
                batch: remoteTeam.batch || existing?.batch,
                specialId: resolvedSpecialId,
                verificationStatus: resolvedVerification,
                verifiedBy: existing?.verifiedBy,
                verifiedAt: existing?.verifiedAt,
                verificationNotes: existing?.verificationNotes,
                passwordHash: remoteTeam.passwordHash || existing?.passwordHash,
              });
            }
            return Array.from(byEmail.values());
          });
        }
        if (remoteDonorUsers && remoteDonorUsers.length > 0) {
          for (const rd of remoteDonorUsers) {
            if (isRemovedDonor(rd, removedKeys)) {
              SupabaseDataService.deleteDonorUser(rd.id).catch(() => {});
            }
          }

          setDonorAccounts((prev) => {
            const byEmail = new Map<string, User>();
            for (const s of SEEDED_DONOR_ACCOUNTS) {
              if (!isRemovedDonor(s, removedKeys)) {
                byEmail.set(s.email.toLowerCase(), s);
              }
            }
            for (const localDonorUser of prev) {
              if (!isRemovedDonor(localDonorUser, removedKeys)) {
                byEmail.set(localDonorUser.email.toLowerCase(), localDonorUser);
              }
            }
            for (const remoteDonorUser of remoteDonorUsers) {
              if (isRemovedDonor(remoteDonorUser, removedKeys)) continue;
              const key = remoteDonorUser.email.toLowerCase();
              const existing = byEmail.get(key);
              const matchedProfile = syncedDonorsSnapshot?.find(
                (d) =>
                  d.id === (remoteDonorUser.donorProfileId || existing?.donorProfileId) ||
                  d.userId === remoteDonorUser.id ||
                  d.email.toLowerCase() === key
              );
              const normalizedRemoteDonorId =
                isDemoVerifiedDonor(remoteDonorUser) &&
                (!remoteDonorUser.donorId || remoteDonorUser.donorId === 'BDS-DNR-101')
                  ? 'BDS-D-0001'
                  : remoteDonorUser.donorId;
              const resolvedVerification: VerificationStatus =
                matchedProfile?.verificationStatus ||
                (isDemoVerifiedDonor(remoteDonorUser) &&
                remoteDonorUser.verificationStatus !== 'Rejected' &&
                remoteDonorUser.verificationStatus !== 'Unverified'
                  ? existing?.verificationStatus === 'Rejected' || existing?.verificationStatus === 'Unverified'
                    ? existing.verificationStatus
                    : 'Verified'
                  : remoteDonorUser.verificationStatus || existing?.verificationStatus || 'Pending');
              const mergedUser: User = {
                ...remoteDonorUser,
                donorId: normalizedRemoteDonorId || matchedProfile?.donorId || existing?.donorId,
                donorProfileId:
                  remoteDonorUser.donorProfileId ||
                  matchedProfile?.id ||
                  existing?.donorProfileId ||
                  (isDemoVerifiedDonor(remoteDonorUser) ? 'donor-101' : undefined),
                verificationStatus: resolvedVerification,
                passwordHash: remoteDonorUser.passwordHash || existing?.passwordHash,
              };
              if (
                isDemoVerifiedDonor(mergedUser) &&
                resolvedVerification === 'Verified' &&
                (remoteDonorUser.verificationStatus !== 'Verified' ||
                  remoteDonorUser.donorId !== mergedUser.donorId ||
                  !remoteDonorUser.donorProfileId)
              ) {
                SupabaseDataService.updateDonorUserVerification(
                  { userId: mergedUser.id, email: mergedUser.email },
                  {
                    donorId: mergedUser.donorId || 'BDS-D-0001',
                    donorProfileId: mergedUser.donorProfileId || 'donor-101',
                    verificationStatus: 'Verified',
                  }
                ).catch(() => {});
              }
              byEmail.set(key, mergedUser);
            }
            return Array.from(byEmail.values());
          });
        }
        if (remoteNotifications && remoteNotifications.length > 0) {
          for (const rn of remoteNotifications) {
            processedNotifIdsRef.current.add(rn.id);
          }
          setAllNotifications((prev) => mergeNotifications(prev, remoteNotifications));
        }
        if (remoteCampaigns && remoteCampaigns.length > 0) {
          const canonicalMap = new Map(INITIAL_CAMPAIGNS.map((c) => [c.id, c]));
          const deprecatedIds = new Set([
            'camp-4',
            'camp-5',
            'camp-002',
            'camp-past-2',
            'camp-past-3',
            'camp-past-4',
            'camp-past-5',
          ]);
          const deprecatedSlugs = new Set([
            'annual-uet-narowal-blood-drive-2026',
            'narowal-winter-blood-drive',
            'cs-it-departmental-blood-drive-2026',
            'narowal-district-youth-emergency-drive',
            'narowal-campus-thalassemia-support-drive',
          ]);

          // Cleanup deprecated demo campaigns from remote Supabase table
          for (const camp of remoteCampaigns) {
            if (deprecatedIds.has(camp.id) || deprecatedSlugs.has(camp.slug)) {
              SupabaseDataService.deleteCampaign(camp.id).catch(() => {});
            }
          }

          const syncedCampaigns = remoteCampaigns
            .filter((c) => !deprecatedIds.has(c.id) && !deprecatedSlugs.has(c.slug))
            .map((c) =>
              c.featuredImage?.includes('unsplash.com')
                ? { ...c, featuredImage: '/images/events/blood-drive-cs-dept-2026.jpeg' }
                : c
            );

          setCampaigns(syncedCampaigns);
          localStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(syncedCampaigns));
        } else if (remoteCampaigns) {
          // If remote is empty, seed canonical campaigns into Supabase
          for (const canonical of INITIAL_CAMPAIGNS) {
            SupabaseDataService.saveCampaign(canonical).catch(() => {});
          }
          setCampaigns(INITIAL_CAMPAIGNS);
          localStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(INITIAL_CAMPAIGNS));
        }
        if (remoteArticles && remoteArticles.length > 0) {
          const removedArticleIds = new Set(['art-2', 'art-4']);
          const removedArticleSlugs = new Set([
            'what-to-do-before-during-and-after-donating-blood',
            'how-emergency-blood-requests-work-in-pakistan',
          ]);
          for (const art of remoteArticles) {
            if (removedArticleIds.has(art.id) || removedArticleSlugs.has(art.slug)) {
              SupabaseDataService.deleteArticle(art.id).catch(() => {});
            }
          }
          const activeRemoteArticles = remoteArticles.filter(
            (a) => !removedArticleIds.has(a.id) && !removedArticleSlugs.has(a.slug)
          );
          const canonicalImageSlugs = new Set([
            'who-can-donate-blood-complete-eligibility-guide',
            'why-is-blood-donation-important-lifesaving-impact',
            'debunking-common-blood-donation-myths',
            'blood-donation-for-thalassemia-patients-lifeline-guide',
            'dietary-guide-to-boost-hemoglobin-before-donation',
            'platelet-apheresis-sdp-oncology-dengue-rescue',
          ]);
          const canonicalArticleMap = new Map(INITIAL_ARTICLES.map((a) => [a.slug, a]));
          const syncedArticles = activeRemoteArticles.map((a) => {
            const canonicalArticle = canonicalArticleMap.get(a.slug);
            if (!canonicalArticle) {
              if (a.featuredImage?.includes('unsplash.com')) {
                const updated = { ...a, featuredImage: '/images/guide/why-donate-blood.jpeg' };
                SupabaseDataService.saveArticle(updated).catch(() => {});
                return updated;
              }
              return a;
            }
            // Do not overwrite articles that have already been edited or reviewed by Admin/Team
            if (a.reviewedBy) {
              if (a.featuredImage?.includes('unsplash.com')) {
                const updated = { ...a, featuredImage: canonicalArticle.featuredImage };
                SupabaseDataService.saveArticle(updated).catch(() => {});
                return updated;
              }
              return a;
            }
            const needsImageUpdate =
              (canonicalImageSlugs.has(a.slug) && a.featuredImage !== canonicalArticle.featuredImage) ||
              Boolean(a.featuredImage?.includes('unsplash.com'));
            const needsAuthorUpdate =
              a.author !== canonicalArticle.author ||
              a.authorRole !== canonicalArticle.authorRole ||
              a.authorEmail !== canonicalArticle.authorEmail;
            if (needsImageUpdate || needsAuthorUpdate) {
              const updated = {
                ...a,
                author: canonicalArticle.author,
                authorRole: canonicalArticle.authorRole,
                authorEmail: canonicalArticle.authorEmail,
                authorAffiliation: canonicalArticle.authorAffiliation,
                ...(needsImageUpdate ? { featuredImage: canonicalArticle.featuredImage } : {}),
              };
              SupabaseDataService.saveArticle(updated).catch(() => {});
              return updated;
            }
            return a;
          });
          setArticles((prev) => {
            const remoteIds = new Set(syncedArticles.map((a) => a.id));
            const localOnly = prev.filter(
              (a) =>
                !remoteIds.has(a.id) &&
                !removedArticleIds.has(a.id) &&
                !removedArticleSlugs.has(a.slug) &&
                !canonicalArticleMap.has(a.slug)
            );
            return sortArticlesBySavedOrder([...syncedArticles, ...localOnly]);
          });
        }
        if (remoteMessages !== null) {
          setContactMessages(remoteMessages);
        }

        // Reconcile active donor session after sync (keeps Verified or logs out if deleted by Admin)
        const activeUser = currentUserRef.current;
        if (activeUser && activeUser.role === 'donor') {
          if (isRemovedDonor(activeUser, removedKeys)) {
            setCurrentUser(null);
            setCurrentRole('guest');
            clearPersistedAuthSession();
          } else if (syncedDonorsSnapshot) {
            const matchedDonor = syncedDonorsSnapshot.find(
              (d) =>
                d.id === activeUser.donorProfileId ||
                d.userId === activeUser.id ||
                d.email.toLowerCase() === activeUser.email.toLowerCase()
            );
            if (matchedDonor) {
              const needsSessionSync =
                activeUser.verificationStatus !== matchedDonor.verificationStatus ||
                (matchedDonor.donorId && activeUser.donorId !== matchedDonor.donorId) ||
                activeUser.donorProfileId !== matchedDonor.id;
              if (needsSessionSync) {
                setCurrentUser({
                  ...activeUser,
                  donorProfileId: matchedDonor.id,
                  donorId: matchedDonor.donorId || activeUser.donorId,
                  verificationStatus: matchedDonor.verificationStatus,
                });
              }
            }
          }
        }
      }
    } catch (err: any) {
      setSupabaseStatus({
        connected: false,
        tablesInitialized: false,
        isSyncing: false,
        error: err?.message || 'Sync failed',
      });
    }
  }, []);

  useEffect(() => {
    refreshFromSupabaseRef.current = refreshFromSupabase;
  }, [refreshFromSupabase]);

  // Initial sync on mount
  useEffect(() => {
    refreshFromSupabase();
  }, [refreshFromSupabase]);

  // Handle incoming notification from WebSocket or Supabase Realtime
  const handleIncomingNotification = useCallback(
    (incoming: NotificationItem, fromInit = false) => {
      if (!incoming || !incoming.id) return;

      setAllNotifications((prev) => mergeNotifications(prev, [incoming]));

      if (fromInit) {
        processedNotifIdsRef.current.add(incoming.id);
        return;
      }

      if (
        processedNotifIdsRef.current.has(incoming.id) ||
        incoming.sourceClientId === CLIENT_SESSION_ID
      ) {
        processedNotifIdsRef.current.add(incoming.id);
        return;
      }

      processedNotifIdsRef.current.add(incoming.id);

      const visible = isNotificationVisibleToUser(
        incoming,
        currentRoleRef.current,
        currentUserRef.current
      );
      if (visible) {
        const toastType =
          incoming.type === 'emergency'
            ? 'error'
            : incoming.type === 'match'
            ? 'success'
            : 'info';
        const actorSuffix = incoming.actorName ? ` — Updated by ${incoming.actorName}` : '';
        showToastRef.current(
          incoming.title,
          `${incoming.message}${actorSuffix}`,
          toastType
        );
      }

      if (incoming.entityType) {
        refreshFromSupabaseRef.current().catch(() => {});
      }
    },
    []
  );

  // Real-time WebSocket client (/ws/notifications) with reconnect + REST sync
  useEffect(() => {
    let isMounted = true;
    let reconnectAttempt = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

    const syncFromServerHistory = () => {
      fetch('/api/notifications')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (isMounted && data && Array.isArray(data.notifications)) {
            for (const item of data.notifications as NotificationItem[]) {
              handleIncomingNotification(item, true);
            }
          }
        })
        .catch(() => {});

      fetch('/api/gallery-submissions')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!isMounted || !data) return;
          if (Array.isArray(data.submissions)) {
            setGallerySubmissions((prev) =>
              mergeGallerySubmissions(prev, data.submissions as GallerySubmission[])
            );
          }
          if (Array.isArray(data.approvedItems) && data.approvedItems.length > 0) {
            setGalleryItems((prev) => {
              const existingIds = new Set(prev.map((i) => i.id));
              const newItems = (data.approvedItems as GalleryItem[]).filter(
                (i) => i && i.id && !existingIds.has(i.id)
              );
              return newItems.length > 0 ? [...newItems, ...prev] : prev;
            });
          }
        })
        .catch(() => {});

      fetch('/api/site-contact')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const incoming = data?.siteContact as SiteContactSettings | null | undefined;
          if (isMounted && incoming && incoming.officialEmail) {
            setSiteContact((prev) => {
              const prevMs = Date.parse(prev.updatedAt || '') || 0;
              const incMs = Date.parse(incoming.updatedAt || '') || 0;
              return incMs >= prevMs ? incoming : prev;
            });
          }
        })
        .catch(() => {});

      fetch('/api/core-team')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (isMounted && data && Array.isArray(data.members) && data.members.length > 0) {
            setCoreTeamMembers(data.members as CoreTeamMember[]);
          }
        })
        .catch(() => {});

      fetch('/api/blood-ledger')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!isMounted || !data) return;
          if (Array.isArray(data.requests) && data.requests.length > 0) {
            setRequests((prev) => mergeBloodRequests(prev, data.requests as BloodRequest[]));
          }
          if (Array.isArray(data.donationRecords) && data.donationRecords.length > 0) {
            setDonationRecords((prev) =>
              mergeDonationRecords(prev, data.donationRecords as DonationRecord[])
            );
          }
        })
        .catch(() => {});
    };

    syncFromServerHistory();

    const connectWebSocket = () => {
      if (!isMounted || typeof window === 'undefined') return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws/notifications`;

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          const wasReconnect = reconnectAttempt > 0;
          reconnectAttempt = 0;
          if (wasReconnect) {
            syncFromServerHistory();
            refreshFromSupabaseRef.current().catch(() => {});
          }
          if (heartbeatTimer) clearInterval(heartbeatTimer);
          heartbeatTimer = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              try {
                ws.send(JSON.stringify({ event: 'ping' }));
              } catch {
                // ignore
              }
            }
          }, 25000);
        };

        ws.onmessage = (event) => {
          try {
            const parsed = JSON.parse(event.data);
            if (!parsed || typeof parsed.event !== 'string') return;

            if (parsed.event === 'notifications:init' && Array.isArray(parsed.payload)) {
              for (const item of parsed.payload as NotificationItem[]) {
                handleIncomingNotification(item, true);
              }
            } else if (parsed.event === 'notification:created' && parsed.payload) {
              handleIncomingNotification(parsed.payload as NotificationItem, false);
            } else if (parsed.event === 'notification:read' && parsed.payload) {
              const { id, all } = parsed.payload;
              if (all) {
                setAllNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
              } else if (typeof id === 'string') {
                setAllNotifications((prev) =>
                  prev.map((n) => (n.id === id ? { ...n, read: true } : n))
                );
              }
            } else if (parsed.event === 'gallery:submissions_init' && parsed.payload) {
              const { submissions, approvedItems } = parsed.payload;
              if (Array.isArray(submissions)) {
                setGallerySubmissions((prev) =>
                  mergeGallerySubmissions(prev, submissions as GallerySubmission[])
                );
              }
              if (Array.isArray(approvedItems) && approvedItems.length > 0) {
                setGalleryItems((prev) => {
                  const existingIds = new Set(prev.map((i) => i.id));
                  const newItems = (approvedItems as GalleryItem[]).filter(
                    (i) => i && i.id && !existingIds.has(i.id)
                  );
                  return newItems.length > 0 ? [...newItems, ...prev] : prev;
                });
              }
            } else if (
              (parsed.event === 'gallery:submission_created' ||
                parsed.event === 'gallery:submission_updated') &&
              parsed.payload
            ) {
              const { submission, publishedItem } = parsed.payload;
              if (submission && submission.id) {
                setGallerySubmissions((prev) =>
                  mergeGallerySubmissions(prev, [submission as GallerySubmission])
                );
              }
              if (publishedItem && publishedItem.id) {
                setGalleryItems((prev) =>
                  prev.some((i) => i.id === publishedItem.id)
                    ? prev
                    : [publishedItem as GalleryItem, ...prev]
                );
              }
            } else if (
              (parsed.event === 'site-contact:init' || parsed.event === 'site-contact:updated') &&
              parsed.payload &&
              typeof parsed.payload.officialEmail === 'string'
            ) {
              const incoming = parsed.payload as SiteContactSettings;
              setSiteContact((prev) => {
                const prevMs = Date.parse(prev.updatedAt || '') || 0;
                const incMs = Date.parse(incoming.updatedAt || '') || 0;
                return incMs >= prevMs ? incoming : prev;
              });
            } else if (
              (parsed.event === 'core-team:init' || parsed.event === 'core-team:updated') &&
              parsed.payload &&
              Array.isArray(parsed.payload.members)
            ) {
              setCoreTeamMembers(parsed.payload.members as CoreTeamMember[]);
            } else if (parsed.event === 'blood-ledger:init' && parsed.payload) {
              const { requests: incReqs, donationRecords: incRecs } = parsed.payload;
              if (Array.isArray(incReqs) && incReqs.length > 0) {
                setRequests((prev) => mergeBloodRequests(prev, incReqs as BloodRequest[]));
              }
              if (Array.isArray(incRecs) && incRecs.length > 0) {
                setDonationRecords((prev) =>
                  mergeDonationRecords(prev, incRecs as DonationRecord[])
                );
              }
            } else if (parsed.event === 'blood-request:synced' && parsed.payload?.request) {
              setRequests((prev) =>
                mergeBloodRequests(prev, [parsed.payload.request as BloodRequest])
              );
            } else if (parsed.event === 'donation-record:synced' && parsed.payload?.record) {
              setDonationRecords((prev) =>
                mergeDonationRecords(prev, [parsed.payload.record as DonationRecord])
              );
            }
          } catch {
            // ignore malformed socket frame
          }
        };

        ws.onclose = () => {
          if (wsRef.current === ws) {
            wsRef.current = null;
          }
          if (heartbeatTimer) {
            clearInterval(heartbeatTimer);
            heartbeatTimer = null;
          }
          if (!isMounted || reconnectAttempt >= 3) return;
          const delayMs = Math.min(30000, 3000 * Math.pow(2, reconnectAttempt));
          reconnectAttempt += 1;
          reconnectTimer = setTimeout(connectWebSocket, delayMs);
        };

        ws.onerror = () => {
          // Close will trigger reconnect backoff
        };
      } catch {
        if (!isMounted || reconnectAttempt >= 3) return;
        const delayMs = Math.min(30000, 3000 * Math.pow(2, reconnectAttempt));
        reconnectAttempt += 1;
        reconnectTimer = setTimeout(connectWebSocket, delayMs);
      }
    };

    connectWebSocket();

    return () => {
      isMounted = false;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
    };
  }, [handleIncomingNotification]);

  // Supabase Realtime channel for cross-session DB changes
  useEffect(() => {
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        refreshFromSupabaseRef.current().catch(() => {});
      }, 300);
    };

    const channel = supabase
      .channel('bds-live-sync')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        (payload) => {
          const row = payload.new as Record<string, any>;
          if (!row || !row.id) return;
          handleIncomingNotification(
            {
              id: row.id,
              userId: row.user_id || undefined,
              recipientRole: row.recipient_role || undefined,
              title: row.title || 'BDS Notification',
              message: row.message || '',
              type: row.type || 'system',
              read: Boolean(row.read),
              actionLink: row.action_link || undefined,
              timestamp: row.timestamp || new Date().toISOString(),
            },
            false
          );
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'notifications' },
        (payload) => {
          const row = payload.new as Record<string, any>;
          if (!row || !row.id) return;
          setAllNotifications((prev) =>
            prev.map((n) => (n.id === row.id ? { ...n, read: Boolean(row.read) } : n))
          );
        }
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'donors' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'blood_requests' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'volunteers' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'articles' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'events_campaigns' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contact_messages' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'donation_records' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'donor_users' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'team_users' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'admin_users' }, scheduleRefresh)
      .subscribe();

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      supabase.removeChannel(channel);
    };
  }, [handleIncomingNotification]);

  // Navigation
  const navigate = (
    page: string,
    params?: { requestId?: string; campaignSlug?: string; articleSlug?: string }
  ) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setCurrentPage(page);
    if (params?.requestId) setSelectedRequestId(params.requestId);
    if (params?.campaignSlug) setSelectedCampaignSlug(params.campaignSlug);
    if (params?.articleSlug) setSelectedArticleSlug(params.articleSlug);
  };

  // Switch role helper
  const switchUserRole = (role: UserRole) => {
    setCurrentRole(role);
    if (role === 'admin') {
      setCurrentUser(INITIAL_USERS[0]);
      showToast('Admin Mode Active', 'Switched to BDS UET President & Admin Console.', 'info');
    } else if (role === 'coordinator') {
      setCurrentUser(INITIAL_USERS[1]);
      showToast('Coordinator Mode Active', 'Logged in as Emergency Blood Coordinator.', 'info');
    } else if (role === 'donor') {
      const removedKeys = getRemovedDonorKeys();
      const demoProfile = donors.find(
        (d) =>
          d.id === 'donor-101' ||
          d.donorId === 'BDS-D-0001' ||
          d.email.toLowerCase() === INITIAL_USERS[2].email.toLowerCase()
      );
      if (isRemovedDonor(INITIAL_USERS[2], removedKeys) || !demoProfile) {
        const fallbackVerified = donors.find((d) => d.verificationStatus === 'Verified');
        if (!fallbackVerified) {
          setCurrentRole('guest');
          setCurrentUser(null);
          showToast(
            'Demo Donor Removed',
            'The demo donor (BDS-D-0001) was removed by an Administrator. Please register or sign in with another donor account.',
            'warning'
          );
          return;
        }
        setCurrentUser({
          id: fallbackVerified.userId || `u-${fallbackVerified.id}`,
          name: fallbackVerified.name,
          email: fallbackVerified.email,
          phone: fallbackVerified.phone,
          role: 'donor',
          campus: fallbackVerified.campus,
          department: fallbackVerified.department || fallbackVerified.area,
          donorProfileId: fallbackVerified.id,
          donorId: fallbackVerified.donorId,
          verificationStatus: fallbackVerified.verificationStatus,
          createdAt: fallbackVerified.createdAt,
        });
        showToast('Donor Portal Active', `Logged in as Registered Donor (${fallbackVerified.name}).`, 'info');
        return;
      }
      setCurrentUser({
        ...INITIAL_USERS[2],
        donorProfileId: demoProfile.id,
        donorId: demoProfile.donorId || 'BDS-D-0001',
        verificationStatus: demoProfile.verificationStatus,
      });
      showToast('Donor Portal Active', 'Logged in as Registered Donor (Zain Ul Abideen).', 'info');
    } else {
      setCurrentUser(null);
      showToast('Guest Visitor', 'Browsing public view as guest visitor.', 'info');
    }
  };

  const performAutoLogoutOnLeave = useCallback((deferNotice: boolean): boolean => {
    const wasAuthenticated =
      currentUserRef.current !== null || currentRoleRef.current !== 'guest';
    currentUserRef.current = null;
    currentRoleRef.current = 'guest';
    clearPersistedAuthSession();
    supabase.auth.signOut({ scope: 'local' }).catch(() => {});

    if (!wasAuthenticated) {
      return false;
    }

    setCurrentUser(null);
    setCurrentRole('guest');
    setCurrentPage('home');
    pendingAutoLogoutNoticeRef.current = deferNotice;
    return true;
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        performAutoLogoutOnLeave(true);
      } else if (document.visibilityState === 'visible' && pendingAutoLogoutNoticeRef.current) {
        pendingAutoLogoutNoticeRef.current = false;
        showToastRef.current(
          'Logged Out Automatically',
          'You were signed out for security when you left the tab.',
          'info'
        );
      }
    };

    const handlePageHide = () => {
      performAutoLogoutOnLeave(true);
    };

    const handleBeforeUnload = () => {
      performAutoLogoutOnLeave(false);
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      const loggedOutNow = performAutoLogoutOnLeave(false);
      if (loggedOutNow || pendingAutoLogoutNoticeRef.current) {
        pendingAutoLogoutNoticeRef.current = false;
        showToastRef.current(
          'Logged Out Automatically',
          'You were signed out for security when you left the tab.',
          'info'
        );
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [performAutoLogoutOnLeave]);

  // Guard against an in-flight async login finishing after the user leaves the tab
  useEffect(() => {
    if ((currentUser !== null || currentRole !== 'guest') && document.visibilityState === 'hidden') {
      performAutoLogoutOnLeave(true);
    }
  }, [currentUser, currentRole, performAutoLogoutOnLeave]);

  const logout = () => {
    pendingAutoLogoutNoticeRef.current = false;
    currentUserRef.current = null;
    currentRoleRef.current = 'guest';
    setCurrentUser(null);
    setCurrentRole('guest');
    clearPersistedAuthSession();
    supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    setCurrentPage('home');
    showToast('Logged Out', 'You have been logged out securely.', 'info');
  };

  // Supabase Auth Methods
  const loginWithSupabase = async (
    email: string,
    password?: string,
    specialId?: string,
    role?: UserRole
  ): Promise<{ success: boolean; user?: User; error?: string }> => {
    try {
      const trimmedEmail = email.trim().toLowerCase();
      const trimmedSpecialId = specialId ? specialId.trim().toUpperCase() : '';

      // Check dynamic administrators directory first
      const matchedAdmin = admins.find((a) => {
        const emailMatch = a.email.toLowerCase() === trimmedEmail;
        const idMatch = a.id.toLowerCase() === trimmedEmail;
        const specialMatch = Boolean(trimmedSpecialId && a.specialId?.toUpperCase() === trimmedSpecialId && (emailMatch || !trimmedEmail));
        return emailMatch || idMatch || specialMatch;
      });

      if (matchedAdmin && (role === 'admin' || !role)) {
        if (matchedAdmin.status === 'Suspended') {
          return {
            success: false,
            error: 'This administrator account is currently suspended. Contact the Primary Admin.',
          };
        }
        if (
          matchedAdmin.specialId &&
          trimmedSpecialId &&
          matchedAdmin.specialId.toUpperCase() !== trimmedSpecialId
        ) {
          return {
            success: false,
            error: 'Invalid Executive Council Admin ID for this administrator account.',
          };
        }
        if (matchedAdmin.passwordHash && password) {
          const providedHash = await hashCredentialSecret(password);
          if (providedHash !== matchedAdmin.passwordHash) {
            return {
              success: false,
              error: 'Incorrect password for this administrator account.',
            };
          }
        }
        const finalAdmin: User = {
          ...matchedAdmin,
          role: 'admin',
          specialId: matchedAdmin.specialId || trimmedSpecialId || 'BDS-A-0001',
        };
        setCurrentUser(finalAdmin);
        setCurrentRole('admin');
        recordAudit(
          'USER_LOGIN',
          `Administrator ${finalAdmin.name} (Admin ID: ${finalAdmin.specialId}) logged in successfully.`,
          finalAdmin.id
        );
        if (isValidEmailAddress(finalAdmin.email)) {
          void dispatchAccountEmail(
            {
              to: finalAdmin.email,
              subject: `BDS Security Alert — Administrator Sign-In (${finalAdmin.specialId})`,
              recipientName: finalAdmin.name,
              roleLabel: finalAdmin.designation || 'Executive Administrator',
              statusTitle: 'Portal Sign-In Security Alert',
              message: `A successful Administrator sign-in to your BDS UET Narowal account occurred on ${new Date().toLocaleString()}.`,
              notes: 'If this was not you, reset your password immediately or notify bdssuet@gmail.com.',
            },
            finalAdmin.id
          );
        }
        return { success: true, user: finalAdmin };
      }

      // Check dynamic team coordinator accounts directory
      const matchedTeamAccount = teamAccounts.find((t) => {
        const emailMatch = t.email.toLowerCase() === trimmedEmail;
        const idMatch = t.id.toLowerCase() === trimmedEmail;
        const specialMatch = Boolean(
          trimmedSpecialId &&
            t.specialId?.toUpperCase() === trimmedSpecialId &&
            (emailMatch || !trimmedEmail)
        );
        return emailMatch || idMatch || specialMatch;
      });

      if (matchedTeamAccount && (role === 'coordinator' || !role)) {
        const status = matchedTeamAccount.verificationStatus || 'Pending';
        if (status === 'Pending') {
          return {
            success: false,
            error:
              'Your team member account is awaiting Admin verification. Once approved, your Team Coordinator ID will be issued and you can log in.',
          };
        }
        if (status === 'Rejected' || status === 'Unverified') {
          return {
            success: false,
            error: matchedTeamAccount.verificationNotes
              ? `Your team member verification was declined: ${matchedTeamAccount.verificationNotes}`
              : 'Your team member account is not verified. Contact an Administrator for assistance.',
          };
        }
        if (matchedTeamAccount.status === 'Suspended') {
          return {
            success: false,
            error: 'This team member account is currently suspended. Contact an Administrator.',
          };
        }
        if (!matchedTeamAccount.specialId) {
          return {
            success: false,
            error: 'No Team Coordinator ID has been assigned to your account yet. Please wait for Admin approval.',
          };
        }
        if (!trimmedSpecialId || matchedTeamAccount.specialId.toUpperCase() !== trimmedSpecialId) {
          return {
            success: false,
            error: 'Invalid BDS Team Coordinator ID. Enter the exact ID issued by Admin.',
          };
        }
        if (matchedTeamAccount.passwordHash) {
          if (!password) {
            return {
              success: false,
              error: 'Password is required for this team member account.',
            };
          }
          const providedHash = await hashCredentialSecret(password);
          if (providedHash !== matchedTeamAccount.passwordHash) {
            return {
              success: false,
              error: 'Incorrect password for this team member account.',
            };
          }
        }
        const finalTeamUser: User = {
          ...matchedTeamAccount,
          role: 'coordinator',
          verificationStatus: 'Verified',
          specialId: matchedTeamAccount.specialId,
        };
        setCurrentUser(finalTeamUser);
        setCurrentRole('coordinator');
        recordAudit(
          'USER_LOGIN',
          `Verified Team Coordinator ${finalTeamUser.name} (Coordinator ID: ${finalTeamUser.specialId}) logged in successfully.`,
          finalTeamUser.id
        );
        if (isValidEmailAddress(finalTeamUser.email)) {
          void dispatchAccountEmail(
            {
              to: finalTeamUser.email,
              subject: `BDS Security Alert — Team Coordinator Sign-In (${finalTeamUser.specialId})`,
              recipientName: finalTeamUser.name,
              roleLabel: finalTeamUser.designation || 'Verified Team Coordinator',
              statusTitle: 'Portal Sign-In Security Alert',
              message: `A successful Team Coordinator sign-in to your BDS UET Narowal account occurred on ${new Date().toLocaleString()}.`,
              notes: 'If this was not you, reset your password immediately or notify bdssuet@gmail.com.',
            },
            finalTeamUser.id
          );
        }
        return { success: true, user: finalTeamUser };
      }

      const removedKeys = getRemovedDonorKeys();
      if (
        (role === 'donor' || !role) &&
        isRemovedDonor(
          { email: trimmedEmail, donorId: trimmedSpecialId || trimmedEmail },
          removedKeys
        )
      ) {
        return {
          success: false,
          error:
            'This donor account has been removed by an Administrator. Please register a new donor account or contact BDS administration.',
        };
      }

      // Check donor_users accounts directory first (preserves updated password hashes)
      const matchedDonorAccount =
        !role || role === 'donor' || role === 'requester'
          ? donorAccounts.find((d) => {
              if (isRemovedDonor(d, removedKeys)) return false;
              const emailMatch = d.email.toLowerCase() === trimmedEmail;
              const idMatch = d.id.toLowerCase() === trimmedEmail || d.donorProfileId?.toLowerCase() === trimmedEmail;
              const donorIdMatch =
                d.donorId?.toLowerCase() === trimmedEmail ||
                (trimmedSpecialId && d.donorId?.toUpperCase() === trimmedSpecialId);
              return emailMatch || idMatch || donorIdMatch;
            })
          : undefined;

      if (matchedDonorAccount) {
        if (matchedDonorAccount.passwordHash) {
          if (!password) {
            return {
              success: false,
              error: 'Password is required for this donor account.',
            };
          }
          const providedHash = await hashCredentialSecret(password);
          if (providedHash !== matchedDonorAccount.passwordHash) {
            return {
              success: false,
              error: 'Incorrect password for this donor account.',
            };
          }
        }
        const linkedDonorProfile = donors.find(
          (d) =>
            d.id === matchedDonorAccount.donorProfileId ||
            d.userId === matchedDonorAccount.id ||
            d.email.toLowerCase() === matchedDonorAccount.email.toLowerCase()
        );
        const resolvedVerification: VerificationStatus =
          linkedDonorProfile?.verificationStatus ||
          (isDemoVerifiedDonor(matchedDonorAccount) &&
          matchedDonorAccount.verificationStatus !== 'Rejected' &&
          matchedDonorAccount.verificationStatus !== 'Unverified'
            ? 'Verified'
            : matchedDonorAccount.verificationStatus || 'Pending');
        const resolvedDonorUser: User = {
          ...matchedDonorAccount,
          donorProfileId: linkedDonorProfile?.id || matchedDonorAccount.donorProfileId,
          donorId:
            linkedDonorProfile?.donorId ||
            matchedDonorAccount.donorId ||
            (resolvedVerification === 'Verified'
              ? isDemoVerifiedDonor(matchedDonorAccount)
                ? 'BDS-D-0001'
                : trimmedSpecialId || undefined
              : undefined),
          verificationStatus: resolvedVerification,
        };
        setCurrentUser(resolvedDonorUser);
        setCurrentRole(resolvedDonorUser.role);
        recordAudit(
          'USER_LOGIN',
          `Donor ${resolvedDonorUser.name} (ID: ${resolvedDonorUser.donorId || 'Pending Verification'}) logged in successfully.`,
          resolvedDonorUser.id
        );
        if (isValidEmailAddress(resolvedDonorUser.email)) {
          void dispatchAccountEmail(
            {
              to: resolvedDonorUser.email,
              subject: 'BDS UET Narowal — Portal Sign-In Notification',
              recipientName: resolvedDonorUser.name,
              roleLabel: resolvedDonorUser.role === 'requester' ? 'Blood Requester' : 'Registered Donor',
              statusTitle: 'Account Sign-In Detected',
              message: `You signed in to your BDS UET Narowal ${resolvedDonorUser.role} portal on ${new Date().toLocaleString()}.`,
              notes: 'If you did not perform this sign-in, please reset your password right away.',
            },
            resolvedDonorUser.id
          );
        }
        return { success: true, user: resolvedDonorUser };
      }

      // Check if matches INITIAL_USERS (fallback)
      const matchedInitialUser = INITIAL_USERS.find((u) => {
        if (role && u.role !== role) return false;
        if (u.role === 'donor' && isRemovedDonor(u, removedKeys)) return false;
        const emailMatch = u.email.toLowerCase() === trimmedEmail;
        const idMatch = u.id.toLowerCase() === trimmedEmail || u.donorProfileId?.toLowerCase() === trimmedEmail;
        const donorIdMatch = u.donorId?.toLowerCase() === trimmedEmail || (trimmedSpecialId && u.donorId?.toUpperCase() === trimmedSpecialId);
        return emailMatch || idMatch || donorIdMatch;
      });

      if (matchedInitialUser) {
        const linkedDonorProfile =
          matchedInitialUser.role === 'donor'
            ? donors.find(
                (d) =>
                  d.id === matchedInitialUser.donorProfileId ||
                  d.userId === matchedInitialUser.id ||
                  d.email.toLowerCase() === matchedInitialUser.email.toLowerCase()
              )
            : undefined;
        const finalUser: User = {
          ...matchedInitialUser,
          donorProfileId: linkedDonorProfile?.id || matchedInitialUser.donorProfileId,
          donorId: linkedDonorProfile?.donorId || matchedInitialUser.donorId || trimmedSpecialId || 'BDS-D-0001',
          verificationStatus:
            linkedDonorProfile?.verificationStatus || matchedInitialUser.verificationStatus,
          specialId: trimmedSpecialId || matchedInitialUser.specialId,
        };
        setCurrentUser(finalUser);
        setCurrentRole(finalUser.role);
        recordAudit('USER_LOGIN', `User ${finalUser.name} (${finalUser.role}, Donor ID: ${finalUser.donorId || 'N/A'}) logged in successfully.`, finalUser.id);
        return { success: true, user: finalUser };
      }

      // Check if user exists in live donors list
      const matchedDonor =
        !role || role === 'donor'
          ? donors.find((d) => {
              return (
                d.email.toLowerCase() === trimmedEmail ||
                d.id.toLowerCase() === trimmedEmail ||
                (d.donorId && d.donorId.toLowerCase() === trimmedEmail) ||
                (trimmedSpecialId &&
                  ((d.donorId && d.donorId.toUpperCase() === trimmedSpecialId) ||
                    d.id.toUpperCase() === trimmedSpecialId))
              );
            })
          : undefined;

      if (matchedDonor) {
        const donorUser: User = {
          id: matchedDonor.userId || `u-${matchedDonor.id}`,
          name: matchedDonor.name,
          email: matchedDonor.email,
          phone: matchedDonor.phone,
          role: 'donor',
          campus: matchedDonor.campus,
          department: matchedDonor.area,
          donorProfileId: matchedDonor.id,
          donorId:
            matchedDonor.donorId ||
            (matchedDonor.verificationStatus === 'Verified' ? trimmedSpecialId || undefined : undefined),
          verificationStatus: matchedDonor.verificationStatus,
          createdAt: matchedDonor.createdAt,
        };
        setCurrentUser(donorUser);
        setCurrentRole('donor');
        recordAudit('USER_LOGIN', `Donor ${donorUser.name} (ID: ${donorUser.donorId || 'Pending Verification'}) logged in successfully.`, donorUser.id);
        return { success: true, user: donorUser };
      }

      const userFromDb = await SupabaseDataService.loginUser(email, role);
      if (userFromDb) {
        if (userFromDb.role === 'admin') {
          if (userFromDb.specialId && trimmedSpecialId && userFromDb.specialId.toUpperCase() !== trimmedSpecialId) {
            return {
              success: false,
              error: 'Invalid Executive Council Admin ID for this administrator account.',
            };
          }
          if (userFromDb.passwordHash && password) {
            const providedHash = await hashCredentialSecret(password);
            if (providedHash !== userFromDb.passwordHash) {
              return {
                success: false,
                error: 'Incorrect password for this administrator account.',
              };
            }
          }
        }
        if (userFromDb.role === 'coordinator') {
          if (!userFromDb.specialId || userFromDb.verificationStatus !== 'Verified') {
            return {
              success: false,
              error:
                'Your team member account is awaiting Admin verification. Your Team Coordinator ID will be issued after approval.',
            };
          }
          if (!trimmedSpecialId || userFromDb.specialId.toUpperCase() !== trimmedSpecialId) {
            return {
              success: false,
              error: 'Invalid BDS Team Coordinator ID for this team member account.',
            };
          }
          if (userFromDb.passwordHash && password) {
            const providedHash = await hashCredentialSecret(password);
            if (providedHash !== userFromDb.passwordHash) {
              return {
                success: false,
                error: 'Incorrect password for this team member account.',
              };
            }
          }
        }
        if ((userFromDb.role === 'donor' || userFromDb.role === 'requester') && userFromDb.passwordHash) {
          if (!password) {
            return {
              success: false,
              error: 'Password is required for this donor account.',
            };
          }
          const providedHash = await hashCredentialSecret(password);
          if (providedHash !== userFromDb.passwordHash) {
            return {
              success: false,
              error: 'Incorrect password for this donor account.',
            };
          }
        }
        const finalUser: User = {
          ...userFromDb,
          donorId: userFromDb.donorId || (role === 'donor' ? trimmedSpecialId || undefined : undefined),
          specialId: userFromDb.specialId || trimmedSpecialId,
        };
        setCurrentUser(finalUser);
        setCurrentRole(finalUser.role);
        recordAudit('USER_LOGIN_SUPABASE', `User ${finalUser.name} (${finalUser.role}) authenticated via Supabase.`, finalUser.id);
        if (isValidEmailAddress(finalUser.email)) {
          void dispatchAccountEmail(
            {
              to: finalUser.email,
              subject: 'BDS UET Narowal — Portal Sign-In Security Alert',
              recipientName: finalUser.name,
              roleLabel: finalUser.role.toUpperCase(),
              statusTitle: 'Account Sign-In Detected',
              message: `A sign-in to your BDS UET Narowal ${finalUser.role} account occurred on ${new Date().toLocaleString()}.`,
              notes: 'If this was not you, please reset your password immediately or contact bdssuet@gmail.com.',
            },
            finalUser.id
          );
        }
        return { success: true, user: finalUser };
      }

      if (role === 'coordinator') {
        return {
          success: false,
          error:
            'No verified team member account found with these credentials. Register as a Team Member and wait for Admin verification first.',
        };
      }
      if (role === 'admin') {
        return {
          success: false,
          error: 'No administrator account found matching these credentials.',
        };
      }

      // Fallback matching default donor/requester roles
      const fallbackUser: User = {
        id: `u-${Date.now().toString(36)}`,
        name: email.split('@')[0].replace(/[._]/g, ' '),
        email: email.trim(),
        phone: '+92 300 0000000',
        role: role || 'donor',
        campus: 'UET Narowal Campus',
        donorId: role === 'donor' ? (trimmedSpecialId || undefined) : undefined,
        specialId: trimmedSpecialId,
        createdAt: new Date().toISOString(),
      };
      setCurrentUser(fallbackUser);
      setCurrentRole(fallbackUser.role);
      return { success: true, user: fallbackUser };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Login error' };
    }
  };

  const registerWithSupabase = async (userData: {
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    department?: string;
    batch?: string;
    campus?: string;
    specialId?: string;
    donorId?: string;
    bloodGroup?: BloodGroup;
    password?: string;
  }): Promise<{ success: boolean; user?: User; error?: string }> => {
    try {
      const normalizedEmail = userData.email.trim().toLowerCase();

      if (userData.role === 'coordinator') {
        const existingTeam = teamAccounts.find(
          (t) => t.email.toLowerCase() === normalizedEmail
        );
        if (existingTeam && existingTeam.verificationStatus !== 'Rejected') {
          return {
            success: false,
            error:
              existingTeam.verificationStatus === 'Verified'
                ? 'A verified team account with this email already exists. Please log in using your Team Coordinator ID.'
                : 'Your team member application with this email is already pending Admin verification.',
          };
        }
      }

      if (userData.role === 'donor' || userData.role === 'requester') {
        unrecordRemovedDonor({ email: normalizedEmail, donorId: userData.donorId });
      }

      const passwordHash = userData.password ? await hashCredentialSecret(userData.password) : undefined;
      const resolvedAdminSpecialId =
        userData.role === 'admin'
          ? userData.specialId?.trim().toUpperCase() ||
            generateNextSequentialId(
              'BDS-A-',
              admins.map((a) => a.specialId)
            )
          : userData.specialId;
      const newUser = await SupabaseDataService.registerUser({
        ...userData,
        specialId: userData.role === 'coordinator' ? undefined : resolvedAdminSpecialId,
        passwordHash,
      });

      if (userData.role === 'coordinator') {
        const pendingTeamUser: User = {
          ...newUser,
          role: 'coordinator',
          specialId: undefined,
          verificationStatus: 'Pending',
          status: 'Active',
          designation: 'Team Coordinator Applicant',
          batch: userData.batch,
        };
        setTeamAccounts((prev) => [
          pendingTeamUser,
          ...prev.filter((t) => t.email.toLowerCase() !== normalizedEmail),
        ]);

        recordAudit(
          'TEAM_REGISTRATION_PENDING',
          `New Team Member registration submitted by ${pendingTeamUser.name} (${pendingTeamUser.email}) — awaiting Admin verification and ID assignment.`,
          pendingTeamUser.id
        );

        addNotification({
          title: `New Team Member Pending Verification: ${pendingTeamUser.name}`,
          message: `${pendingTeamUser.name} (${pendingTeamUser.department || 'UET Narowal'}) registered as a Team Member and requires Admin approval to receive a Coordinator ID.`,
          type: 'system',
          category: 'team_verification',
          entityType: 'users',
          targetTab: 'team-management',
          recipientRole: 'admin',
          actionLink: 'admin',
        });

        if (isValidEmailAddress(pendingTeamUser.email)) {
          void dispatchAccountEmail(
            {
              to: pendingTeamUser.email,
              subject: 'BDS UET Narowal — Team Member Application Received',
              recipientName: pendingTeamUser.name,
              roleLabel: 'Team Coordinator Applicant',
              statusTitle: 'Team Application Submitted — Pending Admin Approval',
              message:
                'Thank you for registering as a BDS Team Member at UET Narowal. Your application is now under Admin review. Once approved, your unique BDS Team Coordinator ID will be issued and emailed to you so you can sign in.',
              notes: `Department: ${pendingTeamUser.department || 'UET Narowal'}${pendingTeamUser.batch ? ` • Batch: ${pendingTeamUser.batch}` : ''}`,
            },
            pendingTeamUser.id
          );
        }

        void dispatchAdminAlertEmails(
          (admName, admRole) => ({
            subject: `BDS Admin Alert — New Team Application (${pendingTeamUser.name})`,
            recipientName: admName,
            roleLabel: admRole,
            statusTitle: 'New Team Coordinator Application Pending Review',
            message: `${pendingTeamUser.name} (${pendingTeamUser.email}, ${pendingTeamUser.phone}) registered for Team Coordinator access and requires Admin verification and Coordinator ID issuance.`,
            notes: `Department: ${pendingTeamUser.department || 'UET Narowal'}${pendingTeamUser.batch ? ` • Batch: ${pendingTeamUser.batch}` : ''}`,
          }),
          pendingTeamUser.id
        );

        return { success: true, user: pendingTeamUser };
      }

      const userWithDonorId: User = {
        ...newUser,
        donorId: userData.donorId || undefined,
        verificationStatus: userData.role === 'donor' ? 'Pending' : undefined,
        specialId: resolvedAdminSpecialId,
        status: userData.role === 'admin' ? 'Active' : undefined,
        designation: userData.role === 'admin' ? 'Executive Administrator' : undefined,
      };
      if (userData.role === 'admin') {
        setAdmins((prev) => {
          const exists = prev.some((a) => a.email.toLowerCase() === userWithDonorId.email.toLowerCase());
          return exists ? prev : [userWithDonorId, ...prev];
        });
      } else if (userData.role === 'donor' || userData.role === 'requester') {
        setDonorAccounts((prev) => [
          userWithDonorId,
          ...prev.filter((d) => d.email.toLowerCase() !== normalizedEmail),
        ]);
      }
      setCurrentUser(userWithDonorId);
      setCurrentRole(userWithDonorId.role);

      recordAudit(
        'USER_REGISTER_SUPABASE',
        userWithDonorId.role === 'admin'
          ? `New administrator account registered: ${userWithDonorId.name} (${userWithDonorId.email}, Admin ID: ${userWithDonorId.specialId || 'Assigned'}).`
          : `New ${userWithDonorId.role} account registered: ${userWithDonorId.name} (${userWithDonorId.email}, Donor ID: ${userWithDonorId.donorId || 'Pending Verification'}).`,
        userWithDonorId.id
      );

      if (userWithDonorId.role === 'admin') {
        addNotification({
          title: `New Administrator Registered: ${userWithDonorId.name}`,
          message: `${userWithDonorId.name} (${userWithDonorId.email}) registered for Administrator access with ID ${userWithDonorId.specialId}.`,
          type: 'system',
          category: 'admin_management',
          entityType: 'users',
          targetTab: 'admin-management',
          recipientRole: 'admin',
          actionLink: 'admin',
        });

        if (isValidEmailAddress(userWithDonorId.email)) {
          void dispatchAccountEmail(
            {
              to: userWithDonorId.email,
              subject: `BDS UET Narowal — Administrator Account Created (${userWithDonorId.specialId})`,
              recipientName: userWithDonorId.name,
              roleLabel: userWithDonorId.designation || 'Executive Administrator',
              statusTitle: 'Administrator Portal Access Registered',
              issuedId: userWithDonorId.specialId,
              idLabel: 'Executive Council Admin ID',
              message:
                'Your Administrator account has been registered on the Blood Donors Society (BDS), UET Narowal portal. Use your email, password, and Executive Admin ID below to sign in.',
              notes: `Department: ${userWithDonorId.department || 'UET Narowal Campus'}`,
            },
            userWithDonorId.id
          );
        }

        void dispatchAdminAlertEmails(
          (admName, admRole) => ({
            subject: `BDS Admin Alert — New Administrator Registration (${userWithDonorId.name})`,
            recipientName: admName,
            roleLabel: admRole,
            statusTitle: 'New Administrator Account Registered',
            issuedId: userWithDonorId.specialId,
            idLabel: 'Assigned Admin ID',
            message: `${userWithDonorId.name} (${userWithDonorId.email}, ${userWithDonorId.phone}) registered as an Executive Administrator on the BDS portal.`,
            notes: `Department: ${userWithDonorId.department || 'UET Narowal'} • Campus: ${userWithDonorId.campus || 'UET Narowal Campus'}`,
          }),
          userWithDonorId.id,
          { excludeEmails: [userWithDonorId.email] }
        );
      } else if (isValidEmailAddress(userWithDonorId.email)) {
        void dispatchAccountEmail(
          {
            to: userWithDonorId.email,
            subject: `BDS UET Narowal — Welcome! Your ${userWithDonorId.role === 'requester' ? 'Blood Requester' : 'Donor Portal'} Account Is Ready`,
            recipientName: userWithDonorId.name,
            roleLabel: userWithDonorId.role === 'requester' ? 'Blood Requester' : 'Registered Donor Account',
            statusTitle: 'Account Registration Confirmed',
            issuedId: userWithDonorId.donorId,
            idLabel: userWithDonorId.donorId ? 'Unique Donor ID' : undefined,
            message:
              userWithDonorId.role === 'requester'
                ? 'Your BDS UET Narowal requester account has been created. You can submit and track blood requests anytime from your dashboard.'
                : 'Your BDS UET Narowal donor portal account has been created. Complete your medical donor profile if you have not already; once verified by our clinical team, your Unique Donor ID will be issued and emailed to you.',
            notes: `Campus: ${userWithDonorId.campus || 'UET Narowal Campus'}`,
          },
          userWithDonorId.id
        );
      }

      return { success: true, user: userWithDonorId };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Registration error' };
    }
  };

  const requestPasswordReset = async (
    email: string
  ): Promise<{ success: boolean; error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmailAddress(cleanEmail)) {
      return { success: false, error: 'Please enter a valid registered email address.' };
    }

    const matchedAdmin = admins.find((a) => a.email.toLowerCase() === cleanEmail);
    const matchedTeam = teamAccounts.find((t) => t.email.toLowerCase() === cleanEmail);
    const matchedDonorAcc = donorAccounts.find((d) => d.email.toLowerCase() === cleanEmail);
    const matchedDonorProfile = donors.find((d) => d.email.toLowerCase() === cleanEmail);
    const matchedDb =
      matchedAdmin || matchedTeam || matchedDonorAcc || matchedDonorProfile
        ? null
        : await SupabaseDataService.loginUser(cleanEmail);

    const matchedEntity = matchedAdmin || matchedTeam || matchedDonorAcc || matchedDonorProfile || matchedDb;
    if (!matchedEntity) {
      return {
        success: false,
        error: 'No account found with that email address. Please verify the email or register first.',
      };
    }

    const res = await requestPasswordResetCode(cleanEmail, matchedEntity.name);
    if (!res.sent) {
      return { success: false, error: res.error || 'Could not send reset verification code.' };
    }

    recordAudit(
      'PASSWORD_RESET_REQUESTED',
      `Password reset verification code sent via email to ${cleanEmail}.`,
      matchedEntity.id
    );
    return { success: true };
  };

  const completePasswordReset = async (
    email: string,
    code: string,
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmailAddress(cleanEmail)) {
      return { success: false, error: 'Please enter a valid email address.' };
    }
    if (!/^\d{6}$/.test(code.trim())) {
      return { success: false, error: 'Please enter the 6-digit verification code sent to your email.' };
    }
    if (!newPassword || newPassword.length < 6) {
      return { success: false, error: 'New password must be at least 6 characters long.' };
    }

    const verifyRes = await verifyPasswordResetCode(cleanEmail, code.trim());
    if (!verifyRes.verified) {
      return { success: false, error: verifyRes.error || 'Invalid or expired verification code.' };
    }

    const newHash = await hashCredentialSecret(newPassword);
    let recipientName = 'Member';
    let targetId: string | undefined;

    const matchingAdmin = admins.find((a) => a.email.toLowerCase() === cleanEmail);
    if (matchingAdmin) {
      recipientName = matchingAdmin.name;
      targetId = matchingAdmin.id;
      const updatedAdmin: User = { ...matchingAdmin, passwordHash: newHash };
      setAdmins((prev) => prev.map((a) => (a.id === matchingAdmin.id ? updatedAdmin : a)));
      await SupabaseDataService.upsertAdminUser(updatedAdmin);
    }

    const matchingTeam = teamAccounts.find((t) => t.email.toLowerCase() === cleanEmail);
    if (matchingTeam) {
      recipientName = matchingTeam.name;
      targetId = targetId || matchingTeam.id;
      const updatedTeam: User = { ...matchingTeam, passwordHash: newHash };
      setTeamAccounts((prev) => prev.map((t) => (t.id === matchingTeam.id ? updatedTeam : t)));
      await SupabaseDataService.upsertTeamUser(updatedTeam);
    }

    const matchingDonorAcc = donorAccounts.find((d) => d.email.toLowerCase() === cleanEmail);
    if (matchingDonorAcc) {
      recipientName = matchingDonorAcc.name;
      targetId = targetId || matchingDonorAcc.id;
      const updatedDonorAcc: User = { ...matchingDonorAcc, passwordHash: newHash };
      setDonorAccounts((prev) => prev.map((d) => (d.id === matchingDonorAcc.id ? updatedDonorAcc : d)));
      await SupabaseDataService.upsertDonorUser(updatedDonorAcc);
    } else {
      const matchingDonor = donors.find((d) => d.email.toLowerCase() === cleanEmail);
      if (matchingDonor && !matchingAdmin && !matchingTeam) {
        recipientName = matchingDonor.name;
        targetId = matchingDonor.userId || matchingDonor.id;
        const createdAcc: User & { bloodGroup?: BloodGroup } = {
          id: matchingDonor.userId || `u-${matchingDonor.id}`,
          name: matchingDonor.name,
          email: cleanEmail,
          phone: matchingDonor.phone,
          role: 'donor',
          campus: matchingDonor.campus,
          department: matchingDonor.area,
          donorProfileId: matchingDonor.id,
          donorId: matchingDonor.donorId,
          verificationStatus: matchingDonor.verificationStatus,
          passwordHash: newHash,
          bloodGroup: matchingDonor.bloodGroup,
          createdAt: matchingDonor.createdAt,
        };
        setDonorAccounts((prev) => [createdAcc, ...prev]);
        await SupabaseDataService.upsertDonorUser(createdAcc);
      }
    }

    await SupabaseDataService.updateAccountPasswordHash(cleanEmail, newHash);

    if (currentUser && currentUser.email.toLowerCase() === cleanEmail) {
      setCurrentUser({ ...currentUser, passwordHash: newHash });
    }

    recordAudit(
      'PASSWORD_RESET_COMPLETED',
      `Password updated successfully for ${cleanEmail} after email OTP verification.`,
      targetId
    );

    void dispatchAccountEmail(
      {
        to: cleanEmail,
        subject: 'BDS UET Narowal — Password Changed Successfully',
        recipientName,
        roleLabel: 'Account Security',
        statusTitle: 'Password Updated Successfully',
        message: `Your BDS UET Narowal account password was changed on ${new Date().toLocaleString()}. You can now sign in with your new password.`,
        notes: 'If you did not make this change, contact the BDS Executive Council immediately at bdssuet@gmail.com.',
      },
      targetId
    );

    return { success: true };
  };

  const addAdmin = async (adminData: {
    name: string;
    email: string;
    phone: string;
    campus?: string;
    department?: string;
    designation?: string;
    specialId?: string;
    password?: string;
  }): Promise<{ success: boolean; admin?: User; error?: string }> => {
    const normalizedEmail = adminData.email.trim().toLowerCase();
    const generatedSpecialId =
      adminData.specialId?.trim().toUpperCase() ||
      generateNextSequentialId(
        'BDS-A-',
        admins.map((a) => a.specialId)
      );

    if (!adminData.name.trim() || !normalizedEmail || !adminData.phone.trim()) {
      return { success: false, error: 'Full name, email address, and phone number are required.' };
    }

    if (admins.some((a) => a.email.toLowerCase() === normalizedEmail)) {
      return { success: false, error: `An administrator with email "${normalizedEmail}" already exists.` };
    }

    if (admins.some((a) => a.specialId?.toUpperCase() === generatedSpecialId)) {
      return { success: false, error: `Admin ID "${generatedSpecialId}" is already assigned to another administrator.` };
    }

    const passwordHash = adminData.password
      ? await hashCredentialSecret(adminData.password)
      : undefined;

    const newAdmin: User = {
      id: `u-admin-${Date.now().toString(36)}`,
      name: adminData.name.trim(),
      email: normalizedEmail,
      phone: adminData.phone.trim(),
      role: 'admin',
      campus: adminData.campus?.trim() || 'UET Narowal Campus',
      department: adminData.department?.trim() || 'Executive Council, UET Narowal',
      designation: adminData.designation?.trim() || 'Executive Administrator',
      specialId: generatedSpecialId,
      addedBy: currentUser?.name || 'Primary Administrator',
      status: 'Active',
      passwordHash,
      createdAt: new Date().toISOString(),
    };

    setAdmins((prev) => [newAdmin, ...prev]);
    await SupabaseDataService.upsertAdminUser(newAdmin);

    recordAudit(
      'ADMIN_ADDED',
      `New administrator added by ${currentUser?.name || 'Admin'}: ${newAdmin.name} (${newAdmin.email}, Admin ID: ${newAdmin.specialId}, Designation: ${newAdmin.designation}).`,
      newAdmin.id
    );

    addNotification({
      title: `New Administrator Added: ${newAdmin.name}`,
      message: `${newAdmin.name} (${newAdmin.designation}) was granted Administrator access with ID ${newAdmin.specialId}.`,
      type: 'system',
      category: 'admin_management',
      entityType: 'users',
      targetTab: 'admin-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    const emailRes = await dispatchAccountEmail(
      {
        to: newAdmin.email,
        subject: `BDS UET Narowal — Administrator Account Created (${newAdmin.specialId})`,
        recipientName: newAdmin.name,
        roleLabel: newAdmin.designation || 'Executive Administrator',
        statusTitle: 'Administrator Access Granted',
        issuedId: newAdmin.specialId,
        idLabel: 'Executive Council Admin ID',
        message:
          'An Administrator account has been created for you on the Blood Donors Society (BDS), UET Narowal portal. Use your email, password, and Admin ID below to sign in.',
        reviewer: currentUser?.name || 'Primary Administrator',
        notes: newAdmin.department ? `Department: ${newAdmin.department}` : undefined,
      },
      newAdmin.id
    );

    void dispatchAdminAlertEmails(
      (admName, admRole) => ({
        subject: `BDS Admin Alert — New Administrator Added (${newAdmin.name})`,
        recipientName: admName,
        roleLabel: admRole,
        statusTitle: 'New Executive Administrator Added',
        issuedId: newAdmin.specialId,
        idLabel: 'Issued Admin ID',
        message: `${newAdmin.name} (${newAdmin.email}, ${newAdmin.phone}) was granted Administrator access (${newAdmin.designation || 'Executive Administrator'}) by ${currentUser?.name || 'Primary Administrator'}.`,
        reviewer: currentUser?.name || 'Primary Administrator',
        notes: newAdmin.department ? `Department: ${newAdmin.department}` : undefined,
      }),
      newAdmin.id,
      { excludeEmails: [newAdmin.email] }
    );

    if (emailRes.sent) {
      showToast(
        'New Admin Created & Emailed',
        `${newAdmin.name} added (ID: ${newAdmin.specialId}). Confirmation email sent to ${newAdmin.email}.`,
        'success'
      );
    } else if (emailRes.configured) {
      showToast(
        'New Admin Created (Email Failed)',
        `${newAdmin.name} added (ID: ${newAdmin.specialId}), but email to ${newAdmin.email} failed: ${emailRes.error || 'delivery error'}.`,
        'warning'
      );
    } else {
      showToast(
        'New Admin Account Created',
        `${newAdmin.name} added (ID: ${newAdmin.specialId}). ${getEmailNotSentDetail(emailRes)}`,
        'info'
      );
    }

    return { success: true, admin: newAdmin };
  };

  const updateAdmin = async (
    adminId: string,
    updates: Partial<User> & { password?: string }
  ): Promise<void> => {
    const existing = admins.find((a) => a.id === adminId);
    if (!existing) return;

    const passwordHash = updates.password
      ? await hashCredentialSecret(updates.password)
      : existing.passwordHash;

    const { password: _unusedPassword, ...safeUpdates } = updates;
    const updatedAdmin: User = {
      ...existing,
      ...safeUpdates,
      email: safeUpdates.email ? safeUpdates.email.trim().toLowerCase() : existing.email,
      specialId: safeUpdates.specialId ? safeUpdates.specialId.trim().toUpperCase() : existing.specialId,
      passwordHash,
    };

    setAdmins((prev) => prev.map((a) => (a.id === adminId ? updatedAdmin : a)));

    if (
      currentUser &&
      (currentUser.id === adminId ||
        (existing.email && currentUser.email?.toLowerCase() === existing.email.toLowerCase()))
    ) {
      setCurrentUser((prev) => (prev ? { ...prev, ...updatedAdmin } : updatedAdmin));
    }

    await SupabaseDataService.upsertAdminUser(updatedAdmin);

    recordAudit(
      'ADMIN_UPDATED',
      `Administrator profile updated for ${updatedAdmin.name} (ID: ${updatedAdmin.specialId}, Status: ${updatedAdmin.status || 'Active'}).`,
      adminId
    );

    addNotification({
      title: `Administrator Updated: ${updatedAdmin.name}`,
      message: `${updatedAdmin.name}'s administrator account (${updatedAdmin.specialId}) was updated${updates.status ? ` — Status: ${updates.status}` : ''}.`,
      type: 'system',
      category: 'admin_management',
      entityType: 'users',
      targetTab: 'admin-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    const idChanged = existing.specialId !== updatedAdmin.specialId;
    const statusChanged = (existing.status || 'Active') !== (updatedAdmin.status || 'Active');
    const designationChanged = existing.designation !== updatedAdmin.designation;

    if (idChanged || statusChanged || designationChanged) {
      const nextStatusLabel = updatedAdmin.status || 'Active';
      const statusTitle = statusChanged
        ? `Administrator Account ${nextStatusLabel}`
        : idChanged
        ? 'Administrator ID Updated'
        : 'Administrator Role Updated';

      const emailRes = await dispatchAccountEmail(
        {
          to: updatedAdmin.email,
          subject: `BDS UET Narowal — ${statusTitle}${updatedAdmin.specialId ? ` (${updatedAdmin.specialId})` : ''}`,
          recipientName: updatedAdmin.name,
          roleLabel: updatedAdmin.designation || 'Executive Administrator',
          statusTitle,
          issuedId: nextStatusLabel === 'Active' ? updatedAdmin.specialId : undefined,
          idLabel: 'Executive Council Admin ID',
          message: statusChanged
            ? nextStatusLabel === 'Suspended'
              ? 'Your BDS Administrator portal access has been temporarily suspended. Contact the Executive Council for assistance.'
              : 'Your BDS Administrator portal access has been reactivated. You may sign in with your credentials and Admin ID.'
            : idChanged
            ? 'Your Executive Council Admin ID has been updated on the BDS UET Narowal portal. Use the updated ID below for your next sign-in.'
            : `Your administrator profile (${updatedAdmin.designation || 'Executive Administrator'}) has been updated.`,
          reviewer: currentUser?.name || 'Primary Administrator',
        },
        adminId
      );

      if (emailRes.sent) {
        showToast(
          'Administrator Updated & Emailed',
          `Details saved for ${updatedAdmin.name} and notification emailed to ${updatedAdmin.email}.`,
          'success'
        );
      } else if (emailRes.configured) {
        showToast(
          'Administrator Updated (Email Failed)',
          `Details saved for ${updatedAdmin.name}, but email delivery failed: ${emailRes.error || 'delivery error'}.`,
          'warning'
        );
      } else {
        showToast(
          'Administrator Updated',
          `Details saved for ${updatedAdmin.name}. ${getEmailNotSentDetail(emailRes)}`,
          'info'
        );
      }
      return;
    }

    showToast('Administrator Updated', `Details saved for ${updatedAdmin.name}.`, 'success');
  };

  const removeAdmin = async (adminId: string): Promise<void> => {
    if (currentUser && currentUser.id === adminId) {
      showToast('Action Not Allowed', 'You cannot remove your own active administrator account.', 'error');
      return;
    }
    if (admins.length <= 1) {
      showToast('Action Not Allowed', 'At least one administrator account must remain active.', 'error');
      return;
    }

    const target = admins.find((a) => a.id === adminId);
    setAdmins((prev) => prev.filter((a) => a.id !== adminId));
    await SupabaseDataService.deleteAdminUser(adminId);

    recordAudit(
      'ADMIN_REMOVED',
      `Administrator access revoked for ${target?.name || adminId} (${target?.email || ''}, Admin ID: ${target?.specialId || 'N/A'}).`,
      adminId
    );

    addNotification({
      title: `Administrator Removed: ${target?.name || adminId}`,
      message: `Administrator privileges were revoked for ${target?.name || adminId} (${target?.specialId || 'N/A'}).`,
      type: 'system',
      category: 'admin_management',
      entityType: 'users',
      targetTab: 'admin-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    if (target && isValidEmailAddress(target.email)) {
      void dispatchAccountEmail(
        {
          to: target.email,
          subject: 'BDS UET Narowal — Administrator Access Revoked',
          recipientName: target.name,
          roleLabel: target.designation || 'Former Administrator',
          statusTitle: 'Administrator Access Removed',
          message:
            'Your Administrator access on the Blood Donors Society (BDS), UET Narowal portal has been revoked by the Executive Council.',
          reviewer: currentUser?.name || 'Primary Administrator',
          notes: 'If you believe this was done in error, contact bdssuet@gmail.com.',
        },
        adminId
      );
    }

    showToast('Administrator Removed', `${target?.name || 'Administrator'} no longer has admin access.`, 'info');
  };

  const verifyTeamAccount = async (
    accountId: string,
    status: VerificationStatus,
    customSpecialId?: string,
    notes?: string
  ): Promise<{ success: boolean; specialId?: string; error?: string }> => {
    if (currentRole !== 'admin') {
      showToast('Permission Denied', 'Only an Administrator can verify or assign IDs to team members.', 'error');
      return { success: false, error: 'Only Administrators can verify team members.' };
    }

    const target = teamAccounts.find((t) => t.id === accountId);
    if (!target) {
      return { success: false, error: 'Team member account not found.' };
    }

    const reviewer = currentUser ? `${currentUser.name} (${currentRole})` : 'BDS Administration';
    const nowIso = new Date().toISOString();

    const generateUniqueCoordinatorId = (): string => {
      return generateNextSequentialId(
        'BDS-T-',
        teamAccounts.map((t) => t.specialId)
      );
    };

    let assignedId: string | undefined = target.specialId;
    if (status === 'Verified') {
      const trimmedCustom = customSpecialId?.trim().toUpperCase();
      if (trimmedCustom) {
        const conflict = teamAccounts.some(
          (t) => t.id !== accountId && t.specialId?.trim().toUpperCase() === trimmedCustom
        );
        if (conflict) {
          return {
            success: false,
            error: `Coordinator ID "${trimmedCustom}" is already assigned to another team member.`,
          };
        }
        assignedId = trimmedCustom;
      } else {
        assignedId =
          target.specialId && target.specialId.trim()
            ? target.specialId.trim().toUpperCase()
            : generateUniqueCoordinatorId();
      }
    } else if (status === 'Rejected' || status === 'Unverified') {
      assignedId = undefined;
    }

    const updatedAccount: User = {
      ...target,
      specialId: assignedId,
      verificationStatus: status,
      status: status === 'Verified' ? 'Active' : target.status || 'Active',
      designation: status === 'Verified' ? 'Verified Team Coordinator' : target.designation,
      verifiedBy: reviewer,
      verifiedAt: nowIso,
      verificationNotes: notes,
    };

    setTeamAccounts((prev) => prev.map((t) => (t.id === accountId ? updatedAccount : t)));

    if (currentUser && currentUser.id === accountId) {
      setCurrentUser(updatedAccount);
    }

    await SupabaseDataService.upsertTeamUser(updatedAccount);

    if (status === 'Verified' && assignedId) {
      recordAudit(
        'TEAM_VERIFIED_ID_ISSUED',
        `Team Member ${target.name} (${target.email}) approved by ${reviewer} with Coordinator ID ${assignedId}.${notes ? ` Notes: ${notes}` : ''}`,
        accountId
      );

      const emailRes = await dispatchAccountEmail(
        {
          to: target.email,
          subject: `BDS UET Narowal — Team Account Approved & Coordinator ID Issued (${assignedId})`,
          recipientName: target.name,
          roleLabel: 'Verified Team Coordinator',
          statusTitle: 'Team Member Account Approved',
          issuedId: assignedId,
          idLabel: 'BDS Team Coordinator ID',
          message:
            'Your BDS Team Member registration has been verified and approved. You can now log in to the Team Portal using your registered email, password, and Coordinator ID below.',
          reviewer,
          notes,
        },
        accountId
      );

      addNotification({
        title: `Team Member Verified: ${target.name} (${assignedId})`,
        message: `${target.name} was approved by ${reviewer}. Team Coordinator ID ${assignedId} issued${emailRes.sent ? ` and emailed to ${target.email}` : ''}.`,
        type: 'system',
        category: 'team_verification',
        entityType: 'users',
        targetTab: 'team-management',
        recipientRole: 'admin',
        actionLink: 'admin',
      });

      addNotification({
        title: `Team Account Approved — ID: ${assignedId}`,
        message: `Your BDS Team Member registration has been verified by ${reviewer}. Your unique Coordinator ID is ${assignedId}. You can now log in to access your Team Portal.`,
        type: 'system',
        category: 'team_verification',
        entityType: 'users',
        recipientRole: 'coordinator',
        targetUserId: target.id,
        targetEmail: target.email,
        actionLink: 'team-dashboard',
      });

      if (emailRes.sent) {
        showToast(
          'Team Member Verified & Emailed',
          `${target.name} approved with Coordinator ID ${assignedId}. Email sent to ${target.email}.`,
          'success'
        );
      } else if (emailRes.configured) {
        showToast(
          'Team ID Issued (Email Failed)',
          `${target.name} approved (ID: ${assignedId}), but email delivery failed: ${emailRes.error || 'delivery error'}.`,
          'warning'
        );
      } else {
        showToast(
          'Team Member Verified & ID Issued',
          `${target.name} approved (ID: ${assignedId}). ${getEmailNotSentDetail(emailRes)}`,
          'info'
        );
      }
    } else {
      recordAudit(
        'TEAM_VERIFICATION_UPDATED',
        `Team Member verification for ${target.name} (${target.email}) marked as ${status} by ${reviewer}.${notes ? ` Reason: ${notes}` : ''}`,
        accountId
      );

      const emailRes = await dispatchAccountEmail(
        {
          to: target.email,
          subject: `BDS UET Narowal — Team Member Verification Status: ${status}`,
          recipientName: target.name,
          roleLabel: 'Team Member Applicant',
          statusTitle: `Team Member Status: ${status}`,
          message: `Your BDS Team Member application status has been updated to ${status}. Team Portal access requires an approved account and active Coordinator ID.`,
          reviewer,
          notes,
        },
        accountId
      );

      addNotification({
        title: `Team Application ${status}: ${target.name}`,
        message: `${target.name}'s team member account was marked as ${status} by ${reviewer}.${notes ? ` Details: ${notes}` : ''}`,
        type: 'system',
        category: 'team_verification',
        entityType: 'users',
        targetTab: 'team-management',
        recipientRole: 'admin',
        actionLink: 'admin',
      });

      if (emailRes.sent) {
        showToast(
          `Team Account ${status} & Emailed`,
          `${target.name} marked as ${status} and notified at ${target.email}.`,
          'info'
        );
      } else if (emailRes.configured) {
        showToast(
          `Team Account ${status} (Email Failed)`,
          `${target.name} marked as ${status}, but email failed: ${emailRes.error || 'delivery error'}.`,
          'warning'
        );
      } else {
        showToast(
          `Team Account ${status}`,
          `${target.name} marked as ${status}. ${getEmailNotSentDetail(emailRes)}`,
          'info'
        );
      }
    }

    return { success: true, specialId: assignedId };
  };

  const toggleTeamAccountStatus = async (
    accountId: string,
    nextStatus: 'Active' | 'Suspended'
  ): Promise<void> => {
    if (currentRole !== 'admin') return;
    const target = teamAccounts.find((t) => t.id === accountId);
    if (!target) return;

    const updated: User = { ...target, status: nextStatus };
    setTeamAccounts((prev) => prev.map((t) => (t.id === accountId ? updated : t)));
    await SupabaseDataService.upsertTeamUser(updated);

    recordAudit(
      'TEAM_ACCOUNT_STATUS_CHANGED',
      `Team account for ${target.name} (${target.specialId || 'No ID'}) marked as ${nextStatus} by ${currentUser?.name || 'Admin'}.`,
      accountId
    );

    const emailRes = await dispatchAccountEmail(
      {
        to: target.email,
        subject: `BDS UET Narowal — Team Account ${nextStatus}${target.specialId ? ` (${target.specialId})` : ''}`,
        recipientName: target.name,
        roleLabel: target.designation || 'Team Coordinator',
        statusTitle: `Team Account ${nextStatus}`,
        issuedId: nextStatus === 'Active' ? target.specialId : undefined,
        idLabel: 'BDS Team Coordinator ID',
        message:
          nextStatus === 'Suspended'
            ? 'Your BDS Team Coordinator portal access has been temporarily suspended by Administration. Please contact the BDS Executive Council for details.'
            : 'Your BDS Team Coordinator portal access has been reactivated. You may now sign in with your registered email, password, and Coordinator ID.',
        reviewer: currentUser ? `${currentUser.name} (${currentRole})` : 'BDS Administration',
      },
      accountId
    );

    if (emailRes.sent) {
      showToast(
        `Team Account ${nextStatus} & Emailed`,
        `${target.name} is now ${nextStatus}. Notification emailed to ${target.email}.`,
        nextStatus === 'Active' ? 'success' : 'info'
      );
    } else if (emailRes.configured) {
      showToast(
        `Team Account ${nextStatus} (Email Failed)`,
        `${target.name} is now ${nextStatus}, but email failed: ${emailRes.error || 'delivery error'}.`,
        'warning'
      );
    } else {
      showToast(
        `Team Account ${nextStatus}`,
        `${target.name} is now ${nextStatus}. ${getEmailNotSentDetail(emailRes)}`,
        'info'
      );
    }
  };

  const deleteTeamAccount = async (accountId: string): Promise<void> => {
    if (currentRole !== 'admin') return;
    if (accountId === 'u-coord') {
      showToast('Action Not Allowed', 'Primary demo coordinator account cannot be deleted.', 'error');
      return;
    }
    const target = teamAccounts.find((t) => t.id === accountId);
    setTeamAccounts((prev) => prev.filter((t) => t.id !== accountId));
    await SupabaseDataService.deleteTeamUser(accountId);
    recordAudit(
      'TEAM_ACCOUNT_DELETED',
      `Team account removed for ${target?.name || accountId} (${target?.email || ''}).`,
      accountId
    );
    if (target && isValidEmailAddress(target.email)) {
      void dispatchAccountEmail(
        {
          to: target.email,
          subject: 'BDS UET Narowal — Team Coordinator Account Removed',
          recipientName: target.name,
          roleLabel: target.designation || 'Team Member',
          statusTitle: 'Team Portal Account Removed',
          message:
            'Your Team Coordinator account on the Blood Donors Society (BDS), UET Narowal portal has been removed by Administration.',
          reviewer: currentUser?.name || 'BDS Administration',
          notes: 'Contact bdssuet@gmail.com if you need clarification.',
        },
        accountId
      );
    }
    showToast('Team Account Removed', `${target?.name || 'Team member'} account deleted.`, 'info');
  };

  // Contact Messages
  const submitContactMessage = async (msg: {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
  }): Promise<SupabaseContactMessage> => {
    const savedMsg = await SupabaseDataService.submitContactMessage(msg);
    setContactMessages((prev) => [savedMsg, ...prev]);

    recordAudit('CONTACT_MESSAGE_RECEIVED', `Inquiry received from ${savedMsg.name} regarding "${savedMsg.subject}".`, savedMsg.id);
    
    addNotification({
      title: 'New Contact Inquiry Received',
      message: `${savedMsg.name}: "${savedMsg.subject}"`,
      type: 'system',
      category: 'contact_inquiry',
      entityType: 'contact_messages',
      targetTab: 'contact-inquiries',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    if (isValidEmailAddress(savedMsg.email)) {
      void dispatchAccountEmail(
        {
          to: savedMsg.email,
          subject: `BDS UET Narowal — We Received Your Inquiry (${savedMsg.id})`,
          recipientName: savedMsg.name,
          roleLabel: 'Community Inquiry',
          statusTitle: 'Contact Inquiry Confirmation',
          issuedId: savedMsg.id,
          idLabel: 'Inquiry Reference ID',
          message: `Thank you for contacting Blood Donors Society (BDS), UET Narowal regarding "${savedMsg.subject}". Our coordination desk has received your message and will respond shortly.`,
          notes: savedMsg.message.slice(0, 280),
        },
        savedMsg.id
      );
    }

    void dispatchAdminAlertEmails(
      (admName, admRole) => ({
        subject: `BDS Contact Inquiry: ${savedMsg.subject} (from ${savedMsg.name})`,
        recipientName: admName,
        roleLabel: admRole,
        statusTitle: 'New Contact Inquiry Received',
        issuedId: savedMsg.id,
        idLabel: 'Inquiry ID',
        message: `${savedMsg.name} (${savedMsg.email}${savedMsg.phone ? `, ${savedMsg.phone}` : ''}) sent an inquiry: "${savedMsg.message}"`,
        notes: `Subject: ${savedMsg.subject}`,
      }),
      savedMsg.id
    );

    return savedMsg;
  };

  const updateContactMessageStatus = (id: string, status: 'New' | 'In Review' | 'Resolved') => {
    const resolver = currentUser ? `${currentUser.name} (BDS Coordinator)` : 'BDS Desk Coordinator';
    const targetMsg = contactMessages.find((m) => m.id === id);
    setContactMessages((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              status,
              resolved_by: status === 'Resolved' ? resolver : m.resolved_by,
            }
          : m
      )
    );
    SupabaseDataService.updateContactMessageStatus(id, status, resolver);
    recordAudit('CONTACT_INQUIRY_STATUS', `Inquiry ${id} status updated to ${status}.`, id);

    addNotification({
      title: `Contact Inquiry Marked as ${status}`,
      message: `${targetMsg ? `Inquiry from ${targetMsg.name} ("${targetMsg.subject}")` : `Inquiry ${id}`} updated to ${status}.`,
      type: 'system',
      category: 'contact_inquiry',
      entityType: 'contact_messages',
      targetTab: 'contact-inquiries',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    if (targetMsg && isValidEmailAddress(targetMsg.email) && (status === 'In Review' || status === 'Resolved')) {
      void dispatchAccountEmail(
        {
          to: targetMsg.email,
          subject: `BDS UET Narowal — Inquiry "${targetMsg.subject}" Marked as ${status}`,
          recipientName: targetMsg.name,
          roleLabel: 'Community Inquiry',
          statusTitle: `Contact Inquiry Status: ${status}`,
          issuedId: targetMsg.id,
          idLabel: 'Inquiry Reference ID',
          message:
            status === 'Resolved'
              ? `Your inquiry regarding "${targetMsg.subject}" has been reviewed and marked as Resolved by our coordination team.`
              : `Your inquiry regarding "${targetMsg.subject}" is currently In Review by a BDS Coordinator.`,
          reviewer: resolver,
        },
        id
      );
    }

    showToast('Inquiry Updated', `Status changed to ${status}.`, 'success');
  };

  const deleteContactMessage = async (id: string): Promise<void> => {
    const actor = currentUser ? `${currentUser.name} (BDS Coordinator)` : 'BDS Desk Coordinator';
    const targetMsg = contactMessages.find((m) => m.id === id);
    setContactMessages((prev) => prev.filter((m) => m.id !== id));
    await SupabaseDataService.deleteContactMessage(id);
    recordAudit(
      'CONTACT_INQUIRY_DELETED',
      `Inquiry ${id}${targetMsg ? ` from ${targetMsg.name} ("${targetMsg.subject}")` : ''} deleted by ${actor}.`,
      id
    );
    showToast('Inquiry Deleted', 'The contact inquiry has been permanently removed.', 'success');
  };

  // Add blood request
  const addBloodRequest = async (reqData: Partial<BloodRequest>): Promise<BloodRequest> => {
    const isOfficerOverride =
      (currentRole === 'admin' || currentRole === 'coordinator') && Boolean(reqData.status);
    const initialStatus: RequestStatus = isOfficerOverride
      ? (reqData.status as RequestStatus)
      : 'Submitted';
    const requestCode =
      reqData.requestCode?.trim() ||
      generateNextSequentialId('BDS-R-', [
        ...requests.map((r) => r.requestCode),
        ...donationRecords.map((d) => d.requestCode),
      ]);
    const newReqPayload: Partial<BloodRequest> = {
      id: `req-${Date.now()}`,
      requestCode,
      requesterName: reqData.requesterName || 'Anonymous Requester',
      requesterPhone: reqData.requesterPhone || '',
      alternativePhone: reqData.alternativePhone,
      relationshipToPatient: reqData.relationshipToPatient || 'Relative',
      attendantBloodGroup: reqData.attendantBloodGroup?.trim() || undefined,
      pickAndDropFacility: reqData.pickAndDropFacility?.trim() || undefined,
      patientName: reqData.patientName?.trim() || 'Not Provided',
      patientAge: reqData.patientAge,
      bloodGroup: reqData.bloodGroup || 'O+',
      unitsRequired: reqData.unitsRequired || 1,
      hospitalName: reqData.hospitalName || 'DHQ Hospital Narowal',
      hospitalCity: reqData.hospitalCity || 'Narowal',
      hospitalCampusArea: reqData.hospitalCampusArea,
      urgency: reqData.urgency || 'Urgent',
      requiredDate: reqData.requiredDate || new Date().toISOString().split('T')[0],
      requiredTime: reqData.requiredTime || 'As soon as possible',
      caseDescription: reqData.caseDescription,
      status: initialStatus,
      matchedDonorIds: [],
      statusUpdates: [
        {
          id: `su-${Date.now()}`,
          status: initialStatus,
          timestamp: new Date().toISOString(),
          note:
            initialStatus === 'Submitted'
              ? 'Blood request submitted and logged. Awaiting admin/coordinator verification.'
              : 'Emergency request dispatched by coordinator.',
          updatedBy: 'System Intake',
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const reqEmail = reqData.requesterEmail?.trim() || currentUser?.email || undefined;
    const savedReqRaw = await SupabaseDataService.saveBloodRequest({
      ...newReqPayload,
      requesterEmail: reqEmail,
    });
    const savedReq: BloodRequest = {
      ...savedReqRaw,
      requesterEmail: savedReqRaw.requesterEmail || reqEmail,
      attendantBloodGroup: savedReqRaw.attendantBloodGroup || newReqPayload.attendantBloodGroup,
      pickAndDropFacility: savedReqRaw.pickAndDropFacility || newReqPayload.pickAndDropFacility,
    };

    setRequests((prev) => [savedReq, ...prev]);

    fetch('/api/blood-requests/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request: savedReq }),
    }).catch(() => {});

    // Record audit and notification
    recordAudit(
      'BLOOD_REQUEST_SUBMITTED',
      `New ${savedReq.urgency} request ${savedReq.requestCode} for ${savedReq.bloodGroup} at ${savedReq.hospitalName}`,
      savedReq.id
    );

    addNotification({
      title:
        savedReq.urgency === 'Critical'
          ? `🚨 CRITICAL EMERGENCY: ${savedReq.bloodGroup} Blood Needed`
          : `New Blood Request (${savedReq.urgency}): ${savedReq.bloodGroup}`,
      message: `${savedReq.unitsRequired} unit(s) requested for patient ${savedReq.patientName} at ${savedReq.hospitalName}. (Code: ${savedReq.requestCode})`,
      type: savedReq.urgency === 'Critical' ? 'emergency' : 'system',
      category: savedReq.urgency === 'Critical' ? 'emergency_request' : 'blood_request',
      entityType: 'requests',
      targetTab: savedReq.urgency === 'Critical' ? 'emergency-matching' : 'requests',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    if (savedReq.urgency === 'Critical') {
      addNotification({
        title: `🚨 Urgent ${savedReq.bloodGroup} Blood Needed at ${savedReq.hospitalName}`,
        message: `${savedReq.unitsRequired} unit(s) urgently needed for ${savedReq.patientName} (${savedReq.hospitalCity}). Open Donor Portal if you are available.`,
        type: 'emergency',
        category: 'emergency_request',
        entityType: 'requests',
        recipientRole: 'donor',
        actionLink: 'donor-dashboard',
      });
    }

    // Dispatch automatic emails to Admins, active verified Team, compatible verified Donors, and Requester
    void (async () => {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const sentTargets = new Set<string>();
      const queue: Array<{ payload: TransactionalEmailPayload; tag: string }> = [];

      const enqueueEmail = (
        rawEmail: string | undefined,
        payload: Omit<TransactionalEmailPayload, 'to'>,
        tag: string
      ) => {
        const clean = (rawEmail || '').trim();
        if (!clean || !emailPattern.test(clean)) return;
        const key = clean.toLowerCase();
        if (sentTargets.has(key)) return;
        sentTargets.add(key);
        queue.push({ payload: { ...payload, to: clean }, tag });
      };

      const urgencyTag = savedReq.urgency === 'Critical' ? '🚨 CRITICAL' : savedReq.urgency.toUpperCase();
      const extraDetails = [
        savedReq.attendantBloodGroup ? `Attendant Blood Group: ${savedReq.attendantBloodGroup}` : '',
        savedReq.pickAndDropFacility ? `Pick & Drop / Other Facility: ${savedReq.pickAndDropFacility}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
      const caseSummary = `${savedReq.unitsRequired} unit(s) of ${savedReq.bloodGroup} blood requested for patient ${savedReq.patientName} at ${savedReq.hospitalName} (${savedReq.hospitalCity}). Attendant: ${savedReq.requesterName} (${savedReq.requesterPhone}). Required: ${savedReq.requiredDate} • ${savedReq.requiredTime || 'ASAP'}.${extraDetails ? ` ${extraDetails}.` : ''}`;

      // 1. Admins + official BDS desk inbox
      for (const adm of admins) {
        if (adm.status === 'Suspended') continue;
        enqueueEmail(
          adm.email,
          {
            subject: `[${urgencyTag}] BDS Blood Request ${savedReq.requestCode} — ${savedReq.bloodGroup} at ${savedReq.hospitalName}`,
            recipientName: adm.name,
            roleLabel: adm.designation || 'BDS Administrator',
            statusTitle: `${urgencyTag} Blood Request Logged (${savedReq.requestCode})`,
            issuedId: savedReq.requestCode,
            idLabel: 'Request Tracking Code',
            message: `${caseSummary}${savedReq.caseDescription ? ` Medical note: ${savedReq.caseDescription}` : ''}`,
            reviewer: savedReq.requesterName,
            notes: `Hospital: ${savedReq.hospitalName} • Contact: ${savedReq.requesterPhone}`,
          },
          savedReq.id
        );
      }

      enqueueEmail(
        siteContact.officialEmail || 'bdssuet@gmail.com',
        {
          subject: `[${urgencyTag}] BDS Blood Request ${savedReq.requestCode} — ${savedReq.bloodGroup}`,
          recipientName: 'BDS UET Narowal Desk',
          roleLabel: 'Executive Dispatch Inbox',
          statusTitle: `${urgencyTag} Blood Request Logged (${savedReq.requestCode})`,
          issuedId: savedReq.requestCode,
          idLabel: 'Request Tracking Code',
          message: caseSummary,
          reviewer: savedReq.requesterName,
          notes: `Contact: ${savedReq.requesterPhone}`,
        },
        savedReq.id
      );

      // 2. Active Verified Team Coordinators
      for (const member of teamAccounts) {
        if (member.verificationStatus !== 'Verified' || member.status === 'Suspended') continue;
        enqueueEmail(
          member.email,
          {
            subject: `[${urgencyTag}] Team Dispatch Alert: ${savedReq.bloodGroup} Needed (${savedReq.requestCode})`,
            recipientName: member.name,
            roleLabel: member.designation || 'BDS Coordinator',
            statusTitle: `Team Coordination Required (${savedReq.requestCode})`,
            issuedId: savedReq.requestCode,
            idLabel: 'Request Tracking Code',
            message: `${caseSummary} Please review in the Team Portal and coordinate donor matching immediately.`,
            reviewer: savedReq.requesterName,
            notes: `Contact: ${savedReq.requesterPhone}`,
          },
          savedReq.id
        );
      }

      // 3. Compatible Verified Available Donors (capped at 25 per request)
      const compatDonors = getCompatibleDonorsForRequest(savedReq)
        .filter((d) => d.verificationStatus === 'Verified')
        .slice(0, 25);

      for (const d of compatDonors) {
        enqueueEmail(
          d.email,
          {
            subject: `[${urgencyTag}] Urgent ${savedReq.bloodGroup} Donor Call — ${savedReq.hospitalName}`,
            recipientName: d.name,
            roleLabel: `Verified ${d.bloodGroup} Donor (${d.donorId || d.id})`,
            statusTitle: `Urgent Compatible Donor Call (${savedReq.bloodGroup})`,
            issuedId: savedReq.requestCode,
            idLabel: 'Case Reference',
            message: `Your blood group (${d.bloodGroup}) is compatible for an active patient need: ${caseSummary} If you are healthy and available to donate, please contact the BDS coordinator or the attendant directly.`,
            notes: `Attendant Phone: ${savedReq.requesterPhone}`,
          },
          savedReq.id
        );
      }

      // 4. Requester Confirmation (if email was provided)
      if (savedReq.requesterEmail) {
        enqueueEmail(
          savedReq.requesterEmail,
          {
            subject: `BDS UET Narowal — Blood Request Received (${savedReq.requestCode})`,
            recipientName: savedReq.requesterName,
            roleLabel: 'Blood Request Attendant',
            statusTitle: 'Emergency Blood Request Registered',
            issuedId: savedReq.requestCode,
            idLabel: 'Your Request Tracking Code',
            message: `We have registered your ${savedReq.urgency} request for ${savedReq.unitsRequired} unit(s) of ${savedReq.bloodGroup} blood for ${savedReq.patientName} at ${savedReq.hospitalName}. Our coordinators and compatible verified donors have been alerted.`,
            notes: `Primary contact on file: ${savedReq.requesterPhone}`,
          },
          savedReq.id
        );
      }

      if (queue.length > 0) {
        const results = await Promise.allSettled(
          queue.map((item) => dispatchAccountEmail(item.payload, item.tag))
        );
        const sentCount = results.filter(
          (r) => r.status === 'fulfilled' && r.value.sent
        ).length;
        if (sentCount > 0) {
          showToast(
            'Email Alerts Delivered',
            `Automatic alerts emailed to ${sentCount} recipient(s) (Admins, Team & compatible Donors).`,
            'success'
          );
        }
      }
    })();

    showToast(
      'Request Submitted to Supabase Database',
      `Request ID ${requestCode} saved! Our coordination team is searching for donors.`,
      'success'
    );

    return savedReq;
  };

  // Update request status
  const updateRequestStatus = (requestId: string, newStatus: RequestStatus, note: string) => {
    const existingReq = requests.find((r) => r.id === requestId);
    const updatedRequest: BloodRequest | null = existingReq
      ? {
          ...existingReq,
          status: newStatus,
          updatedAt: new Date().toISOString(),
          statusUpdates: [
            {
              id: `su-${Date.now()}`,
              status: newStatus,
              timestamp: new Date().toISOString(),
              note,
              updatedBy: currentUser ? `${currentUser.name} (${currentRole})` : 'Coordinator',
            },
            ...(existingReq.statusUpdates || []),
          ],
        }
      : null;

    setRequests((prev) =>
      prev.map((r) => (r.id === requestId && updatedRequest ? updatedRequest : r))
    );

    if (updatedRequest) {
      SupabaseDataService.updateBloodRequest(requestId, {
        status: newStatus,
        statusUpdates: updatedRequest.statusUpdates,
      });
      fetch('/api/blood-requests/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request: updatedRequest }),
      }).catch(() => {});
    }

    // Real-time sync: when blood is arranged (Donation Confirmed or Completed), add to Donation Records
    if (newStatus === 'Donation Confirmed' || newStatus === 'Completed') {
      const targetReq = updatedRequest || existingReq;
      if (targetReq) {
        const alreadyExists = donationRecords.some(
          (rec) => rec.requestId === requestId || (rec.requestCode && rec.requestCode === targetReq.requestCode)
        );
        if (!alreadyExists) {
          const donorId = targetReq.confirmedDonorId || targetReq.matchedDonorIds?.[0] || 'donor-101';
          const targetDonor = donors.find((d) => d.id === donorId || d.donorId === donorId);
          const certId = `BDS-CERT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

          const newDonationRecord: DonationRecord = {
            id: `don-rec-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
            donorId: targetDonor?.donorId || targetDonor?.id || donorId,
            donorName: targetDonor?.name || 'Verified BDS Donor',
            donorBloodGroup: targetDonor?.bloodGroup || targetReq.bloodGroup || 'O+',
            donorPhone: targetDonor?.phone || '',
            patientName: targetReq.patientName || 'Emergency Patient',
            requestCode: targetReq.requestCode,
            requestId: targetReq.id,
            donationDate: new Date().toISOString().split('T')[0],
            hospitalOrVenue: targetReq.hospitalName || 'DHQ Hospital Narowal',
            hospitalCity: targetReq.hospitalCity || 'Narowal',
            donationType: 'Whole Blood',
            units: targetReq.unitsRequired || 1,
            verificationStatus: 'Verified',
            verifiedBy: currentUser ? `${currentUser.name} (${currentRole})` : 'BDS Medical Coordinator',
            verifiedAt: new Date().toISOString(),
            certificateId: certId,
            notes:
              note ||
              `Blood arranged & confirmed for patient ${targetReq.patientName} (${targetReq.requestCode}) at ${targetReq.hospitalName}.`,
            createdAt: new Date().toISOString(),
          };

          setDonationRecords((prev) =>
            prev.some(
              (rec) =>
                rec.requestId === requestId ||
                (rec.requestCode && rec.requestCode === targetReq.requestCode)
            )
              ? prev
              : [newDonationRecord, ...prev]
          );

          SupabaseDataService.saveDonationRecord(newDonationRecord);
          fetch('/api/donation-records/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ record: newDonationRecord }),
          }).catch(() => {});

          recordAudit(
            'REALTIME_DONATION_LOGGED',
            `Real-time donation record ${newDonationRecord.certificateId} created for arranged blood request ${targetReq.requestCode} (${targetReq.patientName})`,
            newDonationRecord.id
          );

          if (targetDonor && isValidEmailAddress(targetDonor.email)) {
            void dispatchAccountEmail(
              {
                to: targetDonor.email,
                subject: `BDS UET Narowal — Blood Donation Recorded & Certificate Issued (${newDonationRecord.certificateId})`,
                recipientName: targetDonor.name,
                roleLabel: `Verified ${targetDonor.bloodGroup} Donor (${targetDonor.donorId || targetDonor.id})`,
                statusTitle: 'Donation Recorded & Certificate Issued',
                issuedId: newDonationRecord.certificateId,
                idLabel: 'Official BDS Certificate ID',
                message: `Thank you for donating ${newDonationRecord.units} unit(s) of blood for patient ${targetReq.patientName} at ${targetReq.hospitalName} (${targetReq.requestCode}). Your donation has been verified in your donor history.`,
                reviewer: newDonationRecord.verifiedBy,
              },
              newDonationRecord.id
            );
          }
        }
      }
    }

    recordAudit('REQUEST_STATUS_UPDATED', `Request ${requestId} status updated to ${newStatus}. Note: ${note}`, requestId);

    const statusReq = updatedRequest || requests.find((r) => r.id === requestId);
    const reqCode = (statusReq as BloodRequest | undefined)?.requestCode || requestId;
    const reqBlood = (statusReq as BloodRequest | undefined)?.bloodGroup || '';
    const reqPatient = (statusReq as BloodRequest | undefined)?.patientName || 'Patient';
    const reqHospital = (statusReq as BloodRequest | undefined)?.hospitalName || 'Hospital';

    addNotification({
      title: `Blood Request ${newStatus}: ${reqCode}`,
      message: `${reqBlood ? `${reqBlood} ` : ''}request for ${reqPatient} at ${reqHospital} moved to "${newStatus}".${note ? ` Note: ${note}` : ''}`,
      type: newStatus === 'Donor Search Active' ? 'emergency' : 'system',
      category: 'request_status',
      entityType: 'requests',
      targetTab: 'requests',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    addNotification({
      title: `Your Blood Request Update (${reqCode})`,
      message: `Status for ${reqPatient} (${reqBlood || 'Blood'}) at ${reqHospital} is now "${newStatus}".${note ? ` ${note}` : ''}`,
      type: newStatus === 'Completed' || newStatus === 'Donation Confirmed' ? 'match' : 'system',
      category: 'request_status',
      entityType: 'requests',
      recipientRole: 'requester',
      actionLink: 'requester-dashboard',
    });

    if (newStatus === 'Donor Search Active') {
      addNotification({
        title: `Urgent Donor Search Active (${reqBlood || 'Blood'})`,
        message: `${reqPatient} needs ${reqBlood || 'compatible'} blood at ${reqHospital} (${reqCode}). Check Donor Portal if you can help.`,
        type: 'emergency',
        category: 'emergency_request',
        entityType: 'requests',
        recipientRole: 'donor',
        actionLink: 'donor-dashboard',
      });
    }

    if (statusReq?.requesterEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(statusReq.requesterEmail.trim())) {
      void dispatchAccountEmail(
        {
          to: statusReq.requesterEmail.trim(),
          subject: `BDS UET Narowal — Request ${reqCode} Status: ${newStatus}`,
          recipientName: statusReq.requesterName || 'Attendant',
          roleLabel: 'Blood Request Attendant',
          statusTitle: `Blood Request Status: ${newStatus}`,
          issuedId: reqCode,
          idLabel: 'Request Tracking Code',
          message: `Update for ${reqPatient} (${reqBlood || 'Blood'} • ${reqHospital}): your blood request status has changed to "${newStatus}".`,
          reviewer: currentUser ? currentUser.name : 'BDS Coordinator',
          notes: note || undefined,
        },
        requestId
      );
    }

    showToast('Status Updated', `Request status changed to ${newStatus} in Supabase`, 'success');
  };

  // Assign coordinator
  const assignCoordinator = (requestId: string, coordinatorId: string, coordinatorName: string) => {
    const targetReq = requests.find((r) => r.id === requestId);
    const updatedTarget = targetReq
      ? {
          ...targetReq,
          assignedCoordinatorId: coordinatorId,
          assignedCoordinatorName: coordinatorName,
          updatedAt: new Date().toISOString(),
        }
      : null;
    setRequests((prev) =>
      prev.map((r) => (r.id === requestId && updatedTarget ? updatedTarget : r))
    );
    SupabaseDataService.updateBloodRequest(requestId, {
      assignedCoordinatorId: coordinatorId,
      assignedCoordinatorName: coordinatorName,
    });
    if (updatedTarget) {
      fetch('/api/blood-requests/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request: updatedTarget }),
      }).catch(() => {});
    }
    recordAudit('COORDINATOR_ASSIGNED', `Assigned ${coordinatorName} to request ${requestId}`, requestId);

    addNotification({
      title: `Coordinator Assigned to ${targetReq?.requestCode || requestId}`,
      message: `${coordinatorName} was assigned to lead ${targetReq ? `${targetReq.bloodGroup} request for ${targetReq.patientName}` : 'this blood request'}.`,
      type: 'system',
      category: 'request_status',
      entityType: 'requests',
      targetTab: 'requests',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    const assignedMember =
      teamAccounts.find((t) => t.id === coordinatorId || t.name === coordinatorName) ||
      admins.find((a) => a.id === coordinatorId || a.name === coordinatorName);
    if (assignedMember?.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(assignedMember.email.trim())) {
      void dispatchAccountEmail(
        {
          to: assignedMember.email.trim(),
          subject: `BDS UET Narowal — Assigned to Case ${targetReq?.requestCode || requestId}`,
          recipientName: assignedMember.name || coordinatorName,
          roleLabel: assignedMember.designation || 'BDS Coordinator',
          statusTitle: 'New Blood Case Assignment',
          issuedId: targetReq?.requestCode || requestId,
          idLabel: 'Request Tracking Code',
          message: targetReq
            ? `You have been assigned to coordinate ${targetReq.unitsRequired} unit(s) of ${targetReq.bloodGroup} blood for ${targetReq.patientName} at ${targetReq.hospitalName}.`
            : `You have been assigned to lead blood request ${requestId}.`,
          reviewer: currentUser?.name || 'BDS Admin',
          notes: targetReq ? `Attendant: ${targetReq.requesterName} (${targetReq.requesterPhone})` : undefined,
        },
        requestId
      );
    }

    showToast('Coordinator Assigned', `${coordinatorName} is now leading this blood case.`, 'info');
  };

  // Match donors
  const matchDonorsToRequest = (requestId: string, donorIds: string[]) => {
    const targetReq = requests.find((r) => r.id === requestId);
    const newMatched: string[] = targetReq
      ? Array.from(new Set([...(targetReq.matchedDonorIds || []), ...donorIds]))
      : Array.from(new Set(donorIds));
    const updatedMatchedReq = targetReq
      ? {
          ...targetReq,
          matchedDonorIds: newMatched,
          status: 'Donor Search Active' as RequestStatus,
          updatedAt: new Date().toISOString(),
        }
      : null;

    setRequests((prev) =>
      prev.map((r) => (r.id === requestId && updatedMatchedReq ? updatedMatchedReq : r))
    );
    SupabaseDataService.updateBloodRequest(requestId, {
      matchedDonorIds: newMatched,
      status: 'Donor Search Active',
    });
    if (updatedMatchedReq) {
      fetch('/api/blood-requests/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request: updatedMatchedReq }),
      }).catch(() => {});
    }
    recordAudit('DONORS_DISPATCHED', `Dispatched notification to ${donorIds.length} eligible donors for request ${requestId}`, requestId);

    addNotification({
      title: `${donorIds.length} Compatible Donor(s) Dispatched`,
      message: `Emergency match alert sent for ${targetReq ? `${targetReq.requestCode} (${targetReq.bloodGroup}) at ${targetReq.hospitalName}` : requestId}.`,
      type: 'match',
      category: 'request_status',
      entityType: 'requests',
      targetTab: 'emergency-matching',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    const emailPromises: Array<Promise<EmailSendResult>> = [];

    donorIds.forEach((dId) => {
      const matchedDonor = donors.find((d) => d.id === dId || d.donorId === dId);
      addNotification({
        title: `Urgent Blood Match Alert (${targetReq?.bloodGroup || 'Compatible'})`,
        message: `You were matched for patient ${targetReq?.patientName || 'in need'} at ${targetReq?.hospitalName || 'Narowal Hospital'} (${targetReq?.requestCode || requestId}).`,
        type: 'match',
        category: 'emergency_request',
        entityType: 'requests',
        recipientRole: 'donor',
        targetDonorId: matchedDonor?.id || dId,
        targetUserId: matchedDonor?.userId,
        targetEmail: matchedDonor?.email,
        actionLink: 'donor-dashboard',
      });

      if (matchedDonor?.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(matchedDonor.email.trim())) {
        emailPromises.push(
          dispatchAccountEmail(
            {
              to: matchedDonor.email.trim(),
              subject: `URGENT BDS Donor Match — ${targetReq?.bloodGroup || 'Compatible'} Blood Needed at ${targetReq?.hospitalName || 'Hospital'}`,
              recipientName: matchedDonor.name,
              roleLabel: `Verified ${matchedDonor.bloodGroup} Donor (${matchedDonor.donorId || matchedDonor.id})`,
              statusTitle: `Urgent Blood Match Dispatch (${targetReq?.requestCode || requestId})`,
              issuedId: targetReq?.requestCode || requestId,
              idLabel: 'Case Reference',
              message: targetReq
                ? `You have been matched as an eligible ${matchedDonor.bloodGroup} donor for patient ${targetReq.patientName} needing ${targetReq.unitsRequired} unit(s) of ${targetReq.bloodGroup} blood at ${targetReq.hospitalName} (${targetReq.hospitalCity}). Urgency: ${targetReq.urgency}.`
                : `You have been matched for an urgent blood request (${requestId}). Please check your Donor Portal immediately.`,
              reviewer: currentUser?.name || 'BDS Emergency Coordinator',
              notes: targetReq
                ? `Attendant: ${targetReq.requesterName} • Phone: ${targetReq.requesterPhone}`
                : undefined,
            },
            requestId
          )
        );
      }
    });

    if (emailPromises.length > 0) {
      void Promise.allSettled(emailPromises).then((results) => {
        const sentCount = results.filter(
          (r) => r.status === 'fulfilled' && r.value.sent
        ).length;
        if (sentCount > 0) {
          showToast(
            'Donors Dispatched & Emailed',
            `Match alert emailed to ${sentCount} compatible donor(s).`,
            'success'
          );
        }
      });
    }

    showToast('Donors Alerted', `${donorIds.length} donors contacted via live dispatch queue.`, 'success');
  };

  // Confirm donation
  const confirmDonation = (requestId: string, donorId: string, note?: string) => {
    const existingTargetReq = requests.find((r) => r.id === requestId);
    const updatedReq: BloodRequest | null = existingTargetReq
      ? {
          ...existingTargetReq,
          status: 'Completed',
          confirmedDonorId: donorId,
          updatedAt: new Date().toISOString(),
          statusUpdates: [
            {
              id: `su-${Date.now()}`,
              status: 'Completed',
              timestamp: new Date().toISOString(),
              note: note || `Donation successfully completed by verified donor.`,
              updatedBy: currentUser ? `${currentUser.name} (${currentRole})` : 'Coordinator',
            },
            ...(existingTargetReq.statusUpdates || []),
          ],
        }
      : null;

    setRequests((prev) =>
      prev.map((r) => (r.id === requestId && updatedReq ? updatedReq : r))
    );

    if (updatedReq) {
      SupabaseDataService.updateBloodRequest(requestId, {
        status: 'Completed',
        confirmedDonorId: donorId,
        statusUpdates: updatedReq.statusUpdates,
      });
      fetch('/api/blood-requests/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request: updatedReq }),
      }).catch(() => {});
    }

    // Update donor donation count & last donation date
    setDonors((prev) =>
      prev.map((d) => {
        if (d.id === donorId) {
          const nextCount = d.donationCount + 1;
          const todayStr = new Date().toISOString().split('T')[0];
          SupabaseDataService.updateDonor(donorId, {
            donationCount: nextCount,
            lastDonationDate: todayStr,
            availabilityStatus: 'Temporarily Ineligible',
          });
          return {
            ...d,
            donationCount: nextCount,
            lastDonationDate: todayStr,
            availabilityStatus: 'Temporarily Ineligible',
          };
        }
        return d;
      })
    );

    // Real-time addition to Donation Records when donation is arranged/confirmed
    const targetReq = requests.find((r) => r.id === requestId);
    const targetDonor = donors.find((d) => d.id === donorId || d.donorId === donorId);
    const certNum = `BDS-CERT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const confirmedRecord: DonationRecord = {
      id: `don-rec-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      donorId: targetDonor?.donorId || targetDonor?.id || donorId,
      donorName: targetDonor?.name || 'Verified BDS Donor',
      donorBloodGroup: targetDonor?.bloodGroup || targetReq?.bloodGroup || 'O+',
      donorPhone: targetDonor?.phone || '',
      patientName: targetReq?.patientName || 'Emergency Patient',
      requestCode: targetReq?.requestCode || 'BDS-R-0001',
      requestId: requestId,
      donationDate: new Date().toISOString().split('T')[0],
      hospitalOrVenue: targetReq?.hospitalName || 'DHQ Hospital Narowal',
      hospitalCity: targetReq?.hospitalCity || 'Narowal',
      donationType: 'Whole Blood',
      units: targetReq?.unitsRequired || 1,
      verificationStatus: 'Verified',
      verifiedBy: currentUser ? `${currentUser.name} (${currentRole})` : 'BDS Medical Coordinator',
      verifiedAt: new Date().toISOString(),
      certificateId: certNum,
      notes: note || `Blood arranged and successfully delivered for ${targetReq?.patientName || 'patient'} (${targetReq?.requestCode || 'BDS-R-0001'}) at ${targetReq?.hospitalName || 'DHQ Hospital Narowal'}.`,
      createdAt: new Date().toISOString(),
    };

    setDonationRecords((prev) => {
      const exists = prev.some((r) => r.requestId === requestId || (targetReq && r.requestCode === targetReq.requestCode));
      if (exists) {
        return prev.map((r) =>
          r.requestId === requestId || (targetReq && r.requestCode === targetReq.requestCode)
            ? { ...r, verificationStatus: 'Verified', verifiedAt: new Date().toISOString(), notes: confirmedRecord.notes }
            : r
        );
      }
      return [confirmedRecord, ...prev];
    });

    SupabaseDataService.saveDonationRecord(confirmedRecord);
    fetch('/api/donation-records/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ record: confirmedRecord }),
    }).catch(() => {});

    recordAudit('DONATION_CONFIRMED', `Donation completed for request ${requestId} by donor ${donorId}. Certificate ${certNum} generated.`, requestId);

    addNotification({
      title: `Donation Completed: ${targetReq?.requestCode || requestId}`,
      message: `${targetDonor?.name || 'Donor'} completed donation for ${targetReq?.patientName || 'patient'} (${certNum}).`,
      type: 'match',
      category: 'donation_verification',
      entityType: 'requests',
      targetTab: 'requests',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    addNotification({
      title: `Donation Confirmed for ${targetReq?.patientName || 'Your Request'}`,
      message: `Blood request ${targetReq?.requestCode || requestId} at ${targetReq?.hospitalName || 'hospital'} has been fulfilled (${certNum}).`,
      type: 'match',
      category: 'request_status',
      entityType: 'requests',
      recipientRole: 'requester',
      actionLink: 'requester-dashboard',
    });

    addNotification({
      title: 'Your Blood Donation Was Confirmed!',
      message: `Thank you ${targetDonor?.name || ''}! Certificate ${certNum} has been issued for your donation at ${targetReq?.hospitalName || 'hospital'}.`,
      type: 'match',
      category: 'donation_verification',
      entityType: 'donations',
      recipientRole: 'donor',
      targetDonorId: targetDonor?.id || donorId,
      targetUserId: targetDonor?.userId,
      targetEmail: targetDonor?.email,
      actionLink: 'donor-dashboard',
    });

    if (targetDonor && isValidEmailAddress(targetDonor.email)) {
      void dispatchAccountEmail(
        {
          to: targetDonor.email,
          subject: `BDS UET Narowal — Thank You! Donation Verified (${certNum})`,
          recipientName: targetDonor.name,
          roleLabel: `Verified ${targetDonor.bloodGroup} Donor (${targetDonor.donorId || targetDonor.id})`,
          statusTitle: 'Donation Completed & Official Certificate Issued',
          issuedId: certNum,
          idLabel: 'Official BDS Certificate ID',
          message: `Thank you for saving a life! Your blood donation for patient ${targetReq?.patientName || 'Emergency Patient'} at ${targetReq?.hospitalName || 'DHQ Hospital Narowal'} (${targetReq?.requestCode || requestId}) has been completed and logged in your donor history. Your status is now set to a 90-day recovery window.`,
          reviewer: confirmedRecord.verifiedBy,
          notes: confirmedRecord.notes,
        },
        confirmedRecord.id
      );
    }

    if (targetReq?.requesterEmail && isValidEmailAddress(targetReq.requesterEmail)) {
      void dispatchAccountEmail(
        {
          to: targetReq.requesterEmail,
          subject: `BDS UET Narowal — Request ${targetReq.requestCode} Completed (${certNum})`,
          recipientName: targetReq.requesterName,
          roleLabel: 'Blood Request Attendant',
          statusTitle: 'Blood Donation Fulfilled',
          issuedId: targetReq.requestCode,
          idLabel: 'Request Tracking Code',
          message: `Your blood request for patient ${targetReq.patientName} at ${targetReq.hospitalName} has been fulfilled (Certificate: ${certNum}). Wishing the patient a speedy recovery.`,
          reviewer: confirmedRecord.verifiedBy,
        },
        requestId
      );
    }

    showToast('Donation Completed & Logged!', 'Arranged blood donation registered in real-time to Donation History.', 'success');
  };

  // Add donor
  const addDonor = async (donorData: Partial<Donor>): Promise<Donor> => {
    const assignedDonorId =
      donorData.donorId?.trim().toUpperCase() ||
      (donorData.verificationStatus === 'Verified'
        ? currentUser?.donorId ||
          generateNextSequentialId('BDS-D-', [
            ...donors.map((d) => d.donorId),
            ...donorAccounts.map((a) => a.donorId),
          ])
        : undefined);

    const newDonorPayload: Partial<Donor> = {
      id: donorData.id || `donor-${Date.now()}`,
      donorId: assignedDonorId,
      userId: donorData.userId || (currentUser ? currentUser.id : `u-${Date.now()}`),
      name: donorData.name || 'Anonymous Donor',
      email: donorData.email || '',
      phone: donorData.phone || '',
      bloodGroup: donorData.bloodGroup || 'O+',
      city: donorData.city || 'Narowal',
      campus: donorData.campus || 'UET Narowal Campus',
      department: donorData.department || (donorData.affiliation === 'Student' ? 'UET Narowal' : 'General Public'),
      area: donorData.area || 'Narowal City / District',
      age: donorData.age || 21,
      gender: donorData.gender || 'Male',
      lastDonationDate: donorData.lastDonationDate,
      availabilityStatus: 'Available',
      emergencyAvailable: donorData.emergencyAvailable ?? true,
      verificationStatus: donorData.verificationStatus || 'Pending',
      donationCount: donorData.donationCount ?? (donorData.hasDonatedBefore ? 1 : 0),
      willingToTravelKm: donorData.willingToTravelKm || 15,
      studentBatch: donorData.studentBatch,
      affiliation: donorData.affiliation || 'Student',
      occupation: donorData.occupation,
      hasDiseases: donorData.hasDiseases ?? false,
      diseaseDetails: donorData.diseaseDetails,
      hasDonatedBefore: donorData.hasDonatedBefore ?? false,
      isPublic: donorData.isPublic ?? true,
      notificationsEnabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Save to Supabase
    const savedDonor = await SupabaseDataService.saveDonor(newDonorPayload);
    unrecordRemovedDonor({
      id: savedDonor.id,
      userId: savedDonor.userId,
      donorId: savedDonor.donorId,
      email: savedDonor.email,
    });

    setDonors((prev) => [savedDonor, ...prev]);
    if (savedDonor.userId || savedDonor.email) {
      setDonorAccounts((prev) =>
        prev.map((acc) =>
          acc.id === savedDonor.userId ||
          (savedDonor.email && acc.email.toLowerCase() === savedDonor.email.toLowerCase())
            ? {
                ...acc,
                donorProfileId: savedDonor.id,
                donorId: savedDonor.donorId || acc.donorId,
                verificationStatus: savedDonor.verificationStatus,
              }
            : acc
        )
      );
      SupabaseDataService.updateDonorUserVerification(
        { userId: savedDonor.userId, email: savedDonor.email },
        {
          donorProfileId: savedDonor.id,
          donorId: savedDonor.donorId,
          verificationStatus: savedDonor.verificationStatus,
        }
      ).catch(() => {});
    }
    recordAudit(
      'DONOR_APPLICATION_SUBMITTED',
      `New voluntary donor registration submitted by ${savedDonor.name} (${savedDonor.bloodGroup}, Email: ${savedDonor.email}). Application placed in pending review for admin/team verification.`,
      savedDonor.id
    );
    
    addNotification({
      title: `New Donor Application: ${savedDonor.name} (${savedDonor.bloodGroup})`,
      message: `${savedDonor.name} (${savedDonor.bloodGroup}) registered from ${savedDonor.campus || savedDonor.city}. Application is pending administrative review and verification.`,
      type: 'system',
      category: 'donor_registration',
      entityType: 'donors',
      targetTab: 'donor-verification',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    if (isValidEmailAddress(savedDonor.email)) {
      const isAlreadyVerified = savedDonor.verificationStatus === 'Verified' && savedDonor.donorId;
      void dispatchAccountEmail(
        {
          to: savedDonor.email,
          subject: isAlreadyVerified
            ? `BDS UET Narowal — Donor Profile Registered & Verified (${savedDonor.donorId})`
            : `BDS UET Narowal — Donor Registration & Profile Submitted (${savedDonor.bloodGroup})`,
          recipientName: savedDonor.name,
          roleLabel: `Voluntary Donor (${savedDonor.bloodGroup})`,
          statusTitle: isAlreadyVerified
            ? 'Voluntary Donor Profile Active'
            : 'Donor Profile Submitted — Verification Pending',
          issuedId: isAlreadyVerified ? savedDonor.donorId : undefined,
          idLabel: isAlreadyVerified ? 'Unique Donor ID' : undefined,
          message: isAlreadyVerified
            ? `Your voluntary blood donor profile (${savedDonor.bloodGroup}) has been registered and verified on the BDS UET Narowal network.`
            : `Thank you for registering as a voluntary ${savedDonor.bloodGroup} blood donor with Blood Donors Society (BDS), UET Narowal. Your donor profile has been submitted for clinical screening and your Unique Donor ID will be emailed once verified.`,
          notes: `Campus / City: ${savedDonor.campus || savedDonor.city}`,
        },
        savedDonor.id
      );
    }

    if (savedDonor.verificationStatus !== 'Verified') {
      void dispatchAdminAlertEmails(
        (admName, admRole) => ({
          subject: `BDS Admin Alert — New ${savedDonor.bloodGroup} Donor Application (${savedDonor.name})`,
          recipientName: admName,
          roleLabel: admRole,
          statusTitle: 'New Donor Profile Pending Verification',
          message: `${savedDonor.name} (${savedDonor.bloodGroup}, ${savedDonor.phone}, ${savedDonor.email || 'no email'}) submitted a voluntary donor registration from ${savedDonor.campus || savedDonor.city} and awaits clinical verification.`,
          notes: 'Review and approve in the Admin Console -> Donor Verification tab.',
        }),
        savedDonor.id
      );
    }

    showToast(
      'Registration Submitted for Review',
      `Application received for ${savedDonor.name}. It will be reviewed by the BDS clinical team, and a confirmation email has been sent to ${savedDonor.email}.`,
      'success'
    );
    return savedDonor;
  };

  const updateDonorAvailability = async (donorId: string, status: DonorAvailability, emergencyAvailable?: boolean) => {
    setDonors((prev) => {
      const exists = prev.some((d) => d.id === donorId);
      if (exists) {
        return prev.map((d) => {
          if (d.id === donorId) {
            return {
              ...d,
              availabilityStatus: status,
              ...(typeof emergencyAvailable === 'boolean' ? { emergencyAvailable } : {}),
              updatedAt: new Date().toISOString(),
            };
          }
          return d;
        });
      }

      // Upsert fallback donor into list if not already in memory
      const newDonorEntry: Donor = {
        id: donorId,
        userId: currentUser?.id || 'u-donor-1',
        name: currentUser?.name || 'Zain Ul Abideen',
        email: currentUser?.email || 'donor@bds.uet.edu.pk',
        phone: currentUser?.phone || '+92 312 9901842',
        bloodGroup: ((currentUser as any)?.bloodGroup || 'O-') as BloodGroup,
        city: 'Narowal',
        campus: currentUser?.campus || 'UET Narowal Campus',
        area: 'UET Campus',
        age: 22,
        gender: 'Male',
        willingToTravelKm: 15,
        availabilityStatus: status,
        emergencyAvailable: typeof emergencyAvailable === 'boolean' ? emergencyAvailable : true,
        verificationStatus: (currentUser?.verificationStatus || 'Verified') as VerificationStatus,
        donationCount:
          donorId === 'donor-101' ||
          currentUser?.id === 'u-donor-1' ||
          currentUser?.email?.toLowerCase() === 'zain.abideen@student.uet.edu.pk'
            ? 4
            : 0,
        notificationsEnabled: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return [newDonorEntry, ...prev];
    });

    // Also sync currentUser.donorProfileId if not set
    if (currentUser && (!currentUser.donorProfileId || currentUser.donorProfileId !== donorId)) {
      const updatedUser: User = { ...currentUser, donorProfileId: donorId };
      setCurrentUser(updatedUser);
    }

    try {
      await SupabaseDataService.updateDonor(donorId, {
        availabilityStatus: status,
        ...(typeof emergencyAvailable === 'boolean' ? { emergencyAvailable } : {}),
      });
    } catch (err) {
      console.warn('Network sync notice for updateDonor:', err);
    }

    recordAudit('DONOR_AVAILABILITY_CHANGE', `Donor ${donorId} availability set to ${status}`, donorId);

    const targetDonorAvail = donors.find((d) => d.id === donorId || d.donorId === donorId);
    addNotification({
      title: `Donor Availability Updated: ${targetDonorAvail?.name || donorId}`,
      message: `Donation status set to "${status}"${typeof emergencyAvailable === 'boolean' ? ` (Emergency alerts: ${emergencyAvailable ? 'On' : 'Paused'})` : ''}.`,
      type: 'system',
      category: 'donor_update',
      entityType: 'donors',
      targetTab: 'donor-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    if (currentRole === 'admin' || currentRole === 'coordinator') {
      addNotification({
        title: 'Your Donor Availability Was Updated',
        message: `Your status was updated to "${status}" by the BDS team.`,
        type: 'system',
        category: 'donor_update',
        entityType: 'donors',
        recipientRole: 'donor',
        targetDonorId: targetDonorAvail?.id || donorId,
        targetUserId: targetDonorAvail?.userId,
        targetEmail: targetDonorAvail?.email,
        actionLink: 'donor-dashboard',
      });
    }

    const availEmail = targetDonorAvail?.email || currentUser?.email;
    if (isValidEmailAddress(availEmail)) {
      void dispatchAccountEmail(
        {
          to: availEmail!,
          subject: `BDS UET Narowal — Donor Status Updated (${status})`,
          recipientName: targetDonorAvail?.name || currentUser?.name || 'Donor',
          roleLabel: `Voluntary Donor${targetDonorAvail?.bloodGroup ? ` (${targetDonorAvail.bloodGroup})` : ''}`,
          statusTitle: 'Donor Availability Status Updated',
          issuedId: targetDonorAvail?.donorId || currentUser?.donorId,
          idLabel: targetDonorAvail?.donorId || currentUser?.donorId ? 'Unique Donor ID' : undefined,
          message: `Your donor availability status has been updated to "${status}"${typeof emergencyAvailable === 'boolean' ? ` with emergency dispatch alerts ${emergencyAvailable ? 'enabled' : 'paused'}` : ''}.`,
          reviewer: currentRole === 'admin' || currentRole === 'coordinator' ? currentUser?.name : undefined,
        },
        donorId
      );
    }

    showToast(
      'Availability Saved',
      `Your donation status was updated to ${status}${typeof emergencyAvailable === 'boolean' ? ` (Emergency alerts: ${emergencyAvailable ? 'Enabled' : 'Paused'})` : ''}.`,
      'success'
    );
  };

  const updateDonorProfile = async (donorId: string, updates: Partial<Donor>): Promise<void> => {
    const targetDonor = donors.find((d) => d.id === donorId || d.donorId === donorId);
    const resolvedUpdates: Partial<Donor> = {
      ...updates,
      ...(targetDonor?.additionalInfoRequested ? { additionalInfoRequested: undefined } : {}),
    };
    if (targetDonor?.additionalInfoRequested) {
      saveDonorMetaEntry([targetDonor.id, targetDonor.email], {
        additionalInfoRequested: undefined,
        additionalInfoRequestedAt: undefined,
      });
    }
    setDonors((prev) =>
      prev.map((d) => (d.id === donorId ? { ...d, ...resolvedUpdates, updatedAt: new Date().toISOString() } : d))
    );
    if (
      currentUser &&
      (currentUser.donorProfileId === donorId ||
        (targetDonor?.email && currentUser.email?.toLowerCase() === targetDonor.email.toLowerCase()))
    ) {
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              ...(resolvedUpdates.name ? { name: resolvedUpdates.name } : {}),
              ...(resolvedUpdates.email ? { email: resolvedUpdates.email } : {}),
              ...(resolvedUpdates.phone ? { phone: resolvedUpdates.phone } : {}),
              ...(resolvedUpdates.campus ? { campus: resolvedUpdates.campus } : {}),
              ...(resolvedUpdates.department ? { department: resolvedUpdates.department } : {}),
            }
          : prev
      );
    }
    await SupabaseDataService.updateDonor(donorId, resolvedUpdates);
    recordAudit('DONOR_PROFILE_UPDATED', `Donor ${donorId} updated their contact and profile information.`, donorId);

    addNotification({
      title: `Donor Profile Updated: ${updates.name || targetDonor?.name || donorId}`,
      message: `Profile details for ${updates.name || targetDonor?.name || donorId} (${updates.bloodGroup || targetDonor?.bloodGroup || ''}) were modified.`,
      type: 'system',
      category: 'donor_update',
      entityType: 'donors',
      targetTab: 'donor-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    if (currentRole === 'admin' || currentRole === 'coordinator') {
      addNotification({
        title: 'Your Donor Profile Was Updated',
        message: 'Your donor registry details were updated by a BDS coordinator.',
        type: 'system',
        category: 'donor_update',
        entityType: 'donors',
        recipientRole: 'donor',
        targetDonorId: targetDonor?.id || donorId,
        targetUserId: targetDonor?.userId,
        targetEmail: targetDonor?.email,
        actionLink: 'donor-dashboard',
      });
    }

    const profileEmail = updates.email || targetDonor?.email;
    if (isValidEmailAddress(profileEmail)) {
      void dispatchAccountEmail(
        {
          to: profileEmail!,
          subject: 'BDS UET Narowal — Donor Profile Updated',
          recipientName: updates.name || targetDonor?.name || 'Donor',
          roleLabel: `Voluntary Donor (${updates.bloodGroup || targetDonor?.bloodGroup || 'Registered'})`,
          statusTitle: 'Donor Profile Details Saved',
          issuedId: targetDonor?.donorId,
          idLabel: targetDonor?.donorId ? 'Unique Donor ID' : undefined,
          message:
            'Your Blood Donors Society (BDS) UET Narowal donor registry profile and contact details have been updated.',
          reviewer: currentRole === 'admin' || currentRole === 'coordinator' ? currentUser?.name : undefined,
        },
        donorId
      );
    }

    showToast('Profile Updated', 'Your profile details have been saved successfully.', 'success');
  };

  const addDonationRecord = async (record: Partial<DonationRecord>): Promise<DonationRecord> => {
    const saved = await SupabaseDataService.saveDonationRecord(record);
    setDonationRecords((prev) => {
      const exists = prev.some((r) => r.id === saved.id);
      return exists ? prev.map((r) => (r.id === saved.id ? saved : r)) : [saved, ...prev];
    });
    fetch('/api/donation-records/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ record: saved }),
    }).catch(() => {});

    const matchedDonor = donors.find(
      (d) =>
        d.id === saved.donorId ||
        d.donorId === saved.donorId ||
        (saved.donorId && d.donorId?.toUpperCase() === saved.donorId.toUpperCase())
    );

    if (saved.verificationStatus === 'Verified' && saved.donorId) {
      setDonors((prev) =>
        prev.map((d) => {
          if (d.id === saved.donorId || d.donorId === saved.donorId) {
            return {
              ...d,
              donationCount: (d.donationCount || 0) + (saved.units || 1),
              lastDonationDate: saved.donationDate,
            };
          }
          return d;
        })
      );
    }

    recordAudit('DONATION_LOGGED', `Donation of ${saved.units} unit(s) recorded at ${saved.hospitalOrVenue}`, saved.donorId);

    const donorEmail = matchedDonor?.email || (currentUser?.donorId === saved.donorId ? currentUser?.email : undefined);

    if (saved.verificationStatus === 'Verified') {
      addNotification({
        title: `Donation Verified (${saved.certificateId || saved.donorId})`,
        message: `${saved.donorName || matchedDonor?.name || saved.donorId}'s donation of ${saved.units} unit(s) at ${saved.hospitalOrVenue} was verified.`,
        type: 'match',
        category: 'donation_verification',
        entityType: 'donations',
        targetTab: 'donation-records',
        recipientRole: 'admin',
        actionLink: 'admin',
      });

      addNotification({
        title: 'Your Donation Record Was Verified!',
        message: `Certificate ${saved.certificateId || ''} issued for your ${saved.units} unit donation at ${saved.hospitalOrVenue}.`,
        type: 'match',
        category: 'donation_verification',
        entityType: 'donations',
        recipientRole: 'donor',
        targetDonorId: matchedDonor?.id || saved.donorId,
        targetUserId: matchedDonor?.userId,
        targetEmail: matchedDonor?.email,
        actionLink: 'donor-dashboard',
      });

      if (isValidEmailAddress(donorEmail)) {
        void dispatchAccountEmail(
          {
            to: donorEmail!,
            subject: `BDS UET Narowal — Donation Verified & Certificate Issued (${saved.certificateId || 'BDS'})`,
            recipientName: saved.donorName || matchedDonor?.name || 'Donor',
            roleLabel: `Verified Donor (${saved.donorBloodGroup || matchedDonor?.bloodGroup || 'BDS'})`,
            statusTitle: 'Donation Record Verified',
            issuedId: saved.certificateId,
            idLabel: 'Official BDS Certificate ID',
            message: `Your blood donation of ${saved.units} unit(s) at ${saved.hospitalOrVenue} on ${saved.donationDate} has been clinically verified and added to your donation history.`,
            reviewer: saved.verifiedBy,
            notes: saved.notes,
          },
          saved.id
        );
      }
    } else {
      addNotification({
        title: `New Donation Record Submitted (${saved.donorBloodGroup})`,
        message: `${saved.donorName || saved.donorId} logged ${saved.units} unit(s) at ${saved.hospitalOrVenue} for clinical verification.`,
        type: 'system',
        category: 'donation_verification',
        entityType: 'donations',
        targetTab: 'donation-records',
        recipientRole: 'admin',
        actionLink: 'admin',
      });

      if (isValidEmailAddress(donorEmail)) {
        void dispatchAccountEmail(
          {
            to: donorEmail!,
            subject: 'BDS UET Narowal — Donation Record Submitted for Verification',
            recipientName: saved.donorName || matchedDonor?.name || 'Donor',
            roleLabel: `Registered Donor (${saved.donorBloodGroup || matchedDonor?.bloodGroup || 'BDS'})`,
            statusTitle: 'Donation Record Pending Verification',
            message: `Your donation record (${saved.units} unit(s) at ${saved.hospitalOrVenue} on ${saved.donationDate}) has been submitted for clinical verification. Your official certificate will be issued after confirmation.`,
          },
          saved.id
        );
      }

      void dispatchAdminAlertEmails(
        (admName, admRole) => ({
          subject: `BDS Admin Alert — Donation Verification Pending (${saved.donorName || saved.donorId})`,
          recipientName: admName,
          roleLabel: admRole,
          statusTitle: 'Donation Record Awaiting Verification',
          message: `${saved.donorName || saved.donorId} (${saved.donorBloodGroup || 'Donor'}) logged ${saved.units} unit(s) at ${saved.hospitalOrVenue} on ${saved.donationDate}. Please verify in Donation Records.`,
        }),
        saved.id
      );
    }

    showToast('Donation Submitted', 'Your donation record was submitted for clinical verification review.', 'success');
    return saved;
  };

  const logDonationForDonor = (donorId: string, donationDate: string, hospital: string) => {
    const targetDonor = donors.find((d) => d.id === donorId || d.donorId === donorId);
    setDonors((prev) =>
      prev.map((d) => {
        if (d.id === donorId) {
          const nextCount = d.donationCount + 1;
          SupabaseDataService.updateDonor(donorId, {
            donationCount: nextCount,
            lastDonationDate: donationDate,
            availabilityStatus: 'Temporarily Ineligible',
          });
          return {
            ...d,
            donationCount: nextCount,
            lastDonationDate: donationDate,
            availabilityStatus: 'Temporarily Ineligible',
          };
        }
        return d;
      })
    );
    recordAudit('DONATION_LOGGED_MANUALLY', `Logged donation for donor ${donorId} at ${hospital}`, donorId);

    if (targetDonor) {
      addNotification({
        title: 'Donation History Updated',
        message: `Your blood donation on ${donationDate} at ${hospital} has been recorded in your donation history.`,
        type: 'match',
        category: 'donation_verification',
        entityType: 'donations',
        recipientRole: 'donor',
        targetDonorId: targetDonor.id,
        targetUserId: targetDonor.userId,
        targetEmail: targetDonor.email,
        actionLink: 'donor-dashboard',
      });
    }

    if (targetDonor && isValidEmailAddress(targetDonor.email)) {
      void dispatchAccountEmail(
        {
          to: targetDonor.email,
          subject: 'BDS UET Narowal — Blood Donation Recorded & History Updated',
          recipientName: targetDonor.name,
          roleLabel: `Registered ${targetDonor.bloodGroup} Donor (${targetDonor.donorId || targetDonor.id})`,
          statusTitle: 'Donation Recorded & History Updated',
          message: `Thank you for your donation at ${hospital} on ${donationDate}. Your donation has been successfully recorded, your donation history has been updated, and your donor status has been placed on a 90-day recovery window.`,
        },
        donorId
      );
    }

    showToast('Donation Logged', `Donation recorded at ${hospital}. Thank you for your service!`, 'success');
  };

  const toggleDonorAvailability = (donorId: string, status: DonorAvailability) => {
    const targetDonor = donors.find((d) => d.id === donorId || d.donorId === donorId);
    setDonors((prev) => prev.map((d) => (d.id === donorId ? { ...d, availabilityStatus: status } : d)));
    SupabaseDataService.updateDonor(donorId, { availabilityStatus: status });

    addNotification({
      title: `Donor Availability Changed: ${targetDonor?.name || donorId}`,
      message: `${targetDonor?.name || donorId} (${targetDonor?.bloodGroup || ''}) availability set to "${status}".`,
      type: 'system',
      category: 'donor_update',
      entityType: 'donors',
      targetTab: 'donor-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    if (targetDonor && isValidEmailAddress(targetDonor.email)) {
      void dispatchAccountEmail(
        {
          to: targetDonor.email,
          subject: `BDS UET Narowal — Donor Status Changed to ${status}`,
          recipientName: targetDonor.name,
          roleLabel: `Voluntary Donor (${targetDonor.bloodGroup})`,
          statusTitle: `Donor Availability: ${status}`,
          issuedId: targetDonor.donorId,
          idLabel: targetDonor.donorId ? 'Unique Donor ID' : undefined,
          message: `Your donor availability status on BDS UET Narowal has been updated to "${status}".`,
          reviewer: currentRole === 'admin' || currentRole === 'coordinator' ? currentUser?.name : undefined,
        },
        donorId
      );
    }

    showToast('Status Updated', `Donor availability changed to ${status}`, 'info');
  };

  const toggleDonorEmergency = (donorId: string, emergencyAvailable: boolean) => {
    const targetDonor = donors.find((d) => d.id === donorId || d.donorId === donorId);
    setDonors((prev) => prev.map((d) => (d.id === donorId ? { ...d, emergencyAvailable } : d)));
    SupabaseDataService.updateDonor(donorId, { emergencyAvailable });

    addNotification({
      title: `Donor Emergency Status Updated: ${targetDonor?.name || donorId}`,
      message: `Emergency alerts ${emergencyAvailable ? 'enabled' : 'paused'} for ${targetDonor?.name || donorId}.`,
      type: 'system',
      category: 'donor_update',
      entityType: 'donors',
      targetTab: 'donor-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    if (targetDonor && isValidEmailAddress(targetDonor.email)) {
      void dispatchAccountEmail(
        {
          to: targetDonor.email,
          subject: `BDS UET Narowal — Emergency Blood Alerts ${emergencyAvailable ? 'Enabled' : 'Paused'}`,
          recipientName: targetDonor.name,
          roleLabel: `Voluntary Donor (${targetDonor.bloodGroup})`,
          statusTitle: `Emergency Dispatch Alerts ${emergencyAvailable ? 'Enabled' : 'Paused'}`,
          message: emergencyAvailable
            ? 'Emergency blood match notifications are now enabled for your donor profile.'
            : 'Emergency blood match notifications have been paused on your donor profile.',
        },
        donorId
      );
    }

    showToast('Emergency Alerts', emergencyAvailable ? 'Emergency notifications enabled.' : 'Emergency alerts paused.', 'info');
  };

  const verifyDonor = (donorId: string, status: VerificationStatus, reasonOrNotes?: string) => {
    const target = donors.find((d) => d.id === donorId || d.donorId === donorId);
    const donorName = target?.name || 'Voluntary Donor';
    const donorEmail =
      target?.email || `${donorName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@narowal.uet.edu.pk`;
    const reviewer = currentUser ? `${currentUser.name} (${currentRole})` : 'BDS Medical Board';
    const nowIso = new Date().toISOString();

    const generateUniqueDonorId = (): string => {
      return generateNextSequentialId('BDS-D-', [
        ...donors.map((d) => d.donorId),
        ...donorAccounts.map((a) => a.donorId),
      ]);
    };

    const assignedDonorId =
      status === 'Verified'
        ? target?.donorId && target.donorId.trim() && target.donorId !== 'PENDING'
          ? target.donorId
          : generateUniqueDonorId()
        : target?.donorId;

    if (status === 'Verified') {
      saveDonorMetaEntry([target?.id || donorId, target?.email], {
        additionalInfoRequested: undefined,
        additionalInfoRequestedAt: undefined,
      });
    }

    setDonors((prev) =>
      prev.map((d) =>
        d.id === donorId || d.donorId === donorId
          ? {
              ...d,
              ...(assignedDonorId ? { donorId: assignedDonorId } : {}),
              verificationStatus: status,
              verificationNotes: reasonOrNotes,
              verifiedBy: reviewer,
              verifiedAt: nowIso,
              ...(status === 'Verified' ? { additionalInfoRequested: undefined } : {}),
            }
          : d
      )
    );

    // If current user is this donor, update session with verified status and unique Donor ID
    if (
      currentUser &&
      (currentUser.donorProfileId === donorId ||
        (target?.donorId && currentUser.donorId === target.donorId) ||
        (target?.userId && currentUser.id === target.userId) ||
        (target?.email && currentUser.email.toLowerCase() === target.email.toLowerCase()))
    ) {
      const updatedUser: User = {
        ...currentUser,
        donorProfileId: target?.id || currentUser.donorProfileId,
        ...(assignedDonorId ? { donorId: assignedDonorId } : {}),
        verificationStatus: status,
      };
      setCurrentUser(updatedUser);
    }

    SupabaseDataService.updateDonor(target?.id || donorId, {
      ...(assignedDonorId ? { donorId: assignedDonorId } : {}),
      verificationStatus: status,
      verificationNotes: reasonOrNotes,
      verifiedBy: reviewer,
      verifiedAt: nowIso,
    });

    setDonorAccounts((prev) =>
      prev.map((acc) =>
        acc.donorProfileId === (target?.id || donorId) ||
        (target?.userId && acc.id === target.userId) ||
        (target?.email && acc.email.toLowerCase() === target.email.toLowerCase())
          ? {
              ...acc,
              donorProfileId: target?.id || acc.donorProfileId,
              ...(assignedDonorId ? { donorId: assignedDonorId } : {}),
              verificationStatus: status,
            }
          : acc
      )
    );

    SupabaseDataService.updateDonorUserVerification(
      { userId: target?.userId, email: target?.email },
      {
        donorProfileId: target?.id || donorId,
        ...(assignedDonorId ? { donorId: assignedDonorId } : {}),
        verificationStatus: status,
      }
    );

    const rawDonorEmail = target?.email?.trim() || '';

    if (status === 'Verified') {
      recordAudit(
        'DONOR_VERIFIED',
        `Voluntary donor ${donorName} verified by ${reviewer} with Unique Donor ID ${assignedDonorId} (Blood Group: ${target?.bloodGroup || 'N/A'}).${reasonOrNotes ? ` Notes: ${reasonOrNotes}` : ''}`,
        donorId
      );

      addNotification({
        title: `Donor Verified: ${donorName} (${assignedDonorId})`,
        message: `${donorName} was verified by ${reviewer}. Unique Donor ID ${assignedDonorId} issued.`,
        type: 'match',
        category: 'donor_verification',
        entityType: 'donors',
        targetTab: 'donor-verification',
        recipientRole: 'admin',
        actionLink: 'admin',
      });

      addNotification({
        title: `Donor Profile Verified — ID: ${assignedDonorId}`,
        message: `Congratulations ${donorName}! Your donor profile (${target?.bloodGroup || ''}) is verified. Your Unique Donor ID is ${assignedDonorId}.${reasonOrNotes ? ` Notes: ${reasonOrNotes}` : ''}`,
        type: 'match',
        category: 'donor_verification',
        entityType: 'donors',
        recipientRole: 'donor',
        targetDonorId: target?.id || donorId,
        targetUserId: target?.userId,
        targetEmail: rawDonorEmail || donorEmail,
        actionLink: 'donor-dashboard',
      });

      if (!rawDonorEmail) {
        showToast(
          'Donor Verified & ID Issued',
          `Unique Donor ID (${assignedDonorId}) issued. No email address on file for ${donorName}.`,
          'info'
        );
      } else {
        void dispatchAccountEmail(
          {
            to: rawDonorEmail,
            subject: `BDS UET Narowal — Donor Profile Approved & Donor ID Issued (${assignedDonorId})`,
            recipientName: donorName,
            roleLabel: `Voluntary Donor (${target?.bloodGroup || 'Registered'})`,
            statusTitle: 'Voluntary Donor Profile Verified',
            issuedId: assignedDonorId,
            idLabel: 'Unique Donor ID',
            message: `Your voluntary blood donor profile${target?.bloodGroup ? ` (Blood Group: ${target.bloodGroup})` : ''} has been verified and approved. Keep your Unique Donor ID below safe for portal sign-in and donor verification.`,
            reviewer,
            notes: reasonOrNotes || 'Clinical eligibility confirmed.',
          },
          donorId
        ).then((emailRes) => {
          if (emailRes.sent) {
            showToast(
              'Donor Verified & ID Emailed',
              `Unique Donor ID (${assignedDonorId}) issued and emailed to ${rawDonorEmail}.`,
              'success'
            );
          } else if (emailRes.configured) {
            showToast(
              'Donor ID Issued (Email Failed)',
              `Unique Donor ID (${assignedDonorId}) issued, but email to ${rawDonorEmail} failed: ${emailRes.error || 'delivery error'}.`,
              'warning'
            );
          } else {
            showToast(
              'Donor Verified & ID Issued',
              `Unique Donor ID (${assignedDonorId}) issued. ${getEmailNotSentDetail(emailRes)}`,
              'info'
            );
          }
        });
      }

      void dispatchAdminAlertEmails(
        (admName, admRole) => ({
          subject: `BDS Admin Alert — Donor Application Approved (${donorName} • ${assignedDonorId})`,
          recipientName: admName,
          roleLabel: admRole,
          statusTitle: 'Donor Verification Approved',
          issuedId: assignedDonorId,
          idLabel: 'Issued Donor ID',
          message: `${donorName} (${target?.bloodGroup || 'Donor'}, ${rawDonorEmail || 'no email'}) has been approved and verified by ${reviewer}.`,
          notes: reasonOrNotes || 'Clinical eligibility confirmed.',
        }),
        donorId,
        { excludeEmails: currentUser?.email ? [currentUser.email] : undefined }
      );
    } else {
      recordAudit(
        'DONOR_VERIFICATION_UPDATED',
        `Donor application for ${donorName} marked as ${status} by ${reviewer}.${reasonOrNotes ? ` Reason: ${reasonOrNotes}` : ''}`,
        donorId
      );

      addNotification({
        title: `Donor Marked as ${status}: ${donorName}`,
        message: `${donorName} was marked as ${status} by ${reviewer}.${reasonOrNotes ? ` Reason: ${reasonOrNotes}` : ''}`,
        type: 'system',
        category: 'donor_verification',
        entityType: 'donors',
        targetTab: 'donor-verification',
        recipientRole: 'admin',
        actionLink: 'admin',
      });

      addNotification({
        title: `Donor Application Status: ${status}`,
        message: `Your donor verification status was updated to "${status}" by ${reviewer}.${reasonOrNotes ? ` Details: ${reasonOrNotes}` : ''}`,
        type: 'system',
        category: 'donor_verification',
        entityType: 'donors',
        recipientRole: 'donor',
        targetDonorId: target?.id || donorId,
        targetUserId: target?.userId,
        targetEmail: rawDonorEmail || donorEmail,
        actionLink: 'donor-dashboard',
      });

      if (!rawDonorEmail) {
        showToast(
          `Donor ${status}`,
          `${donorName} marked as ${status}. No email address on file.`,
          'info'
        );
      } else {
        void dispatchAccountEmail(
          {
            to: rawDonorEmail,
            subject: `BDS UET Narowal — Donor Application Status Update (${status})`,
            recipientName: donorName,
            roleLabel: `Voluntary Donor (${target?.bloodGroup || 'Applicant'})`,
            statusTitle: `Donor Verification Status: ${status}`,
            message: `Your voluntary donor application status has been updated to "${status}".`,
            reviewer,
            notes:
              reasonOrNotes ||
              'Verification deferred or updated by BDS Medical Board. Contact BDS coordinator for details.',
          },
          donorId
        ).then((emailRes) => {
          if (emailRes.sent) {
            showToast(
              `Donor ${status} & Emailed`,
              `Notification email delivered to ${rawDonorEmail}.`,
              'info'
            );
          } else if (emailRes.configured) {
            showToast(
              `Donor ${status} (Email Failed)`,
              `Status updated to ${status}, but email to ${rawDonorEmail} failed: ${emailRes.error || 'delivery error'}.`,
              'warning'
            );
          } else {
            showToast(
              `Donor ${status}`,
              `${donorName} marked as ${status}. ${getEmailNotSentDetail(emailRes)}`,
              'info'
            );
          }
        });
      }

      void dispatchAdminAlertEmails(
        (admName, admRole) => ({
          subject: `BDS Admin Alert — Donor Application ${status} (${donorName})`,
          recipientName: admName,
          roleLabel: admRole,
          statusTitle: `Donor Verification ${status}`,
          message: `${donorName} (${target?.bloodGroup || 'Applicant'}, ${rawDonorEmail || 'no email'}) verification status was updated to "${status}" by ${reviewer}.`,
          notes: reasonOrNotes || 'Updated via Admin / Team Verification Desk.',
        }),
        donorId,
        { excludeEmails: currentUser?.email ? [currentUser.email] : undefined }
      );
    }
  };

  const requestDonorAdditionalInfo = async (
    donorId: string,
    requestedDetails: string
  ): Promise<void> => {
    const cleanRequest = requestedDetails.trim();
    if (!cleanRequest) return;
    const target = donors.find((d) => d.id === donorId || d.donorId === donorId);
    if (!target) return;
    const reviewer = currentUser ? `${currentUser.name} (${currentRole})` : 'BDS Clinical Review Board';
    const nowIso = new Date().toISOString();
    const noteText = `Additional information requested: ${cleanRequest}`;

    saveDonorMetaEntry([target.id, target.email], {
      additionalInfoRequested: cleanRequest,
      additionalInfoRequestedAt: nowIso,
    });

    setDonors((prev) =>
      prev.map((d) =>
        d.id === target.id
          ? {
              ...d,
              additionalInfoRequested: cleanRequest,
              additionalInfoRequestedAt: nowIso,
              verificationNotes: noteText,
              verifiedBy: reviewer,
              updatedAt: nowIso,
            }
          : d
      )
    );

    await SupabaseDataService.updateDonor(target.id, {
      verificationNotes: noteText,
      verifiedBy: reviewer,
    });

    recordAudit(
      'DONOR_ADDITIONAL_INFO_REQUESTED',
      `Additional information requested from donor ${target.name} (${target.email}) by ${reviewer}: ${cleanRequest}`,
      target.id
    );

    addNotification({
      title: 'Additional Verification Details Requested',
      message: `BDS Administration requested additional information for your donor application: ${cleanRequest}`,
      type: 'reminder',
      category: 'donor_verification',
      entityType: 'donors',
      recipientRole: 'donor',
      targetDonorId: target.id,
      targetUserId: target.userId,
      targetEmail: target.email,
      actionLink: 'donor-dashboard',
    });

    addNotification({
      title: `Info Requested: ${target.name}`,
      message: `Requested additional details from ${target.name}: ${cleanRequest}`,
      type: 'system',
      category: 'donor_verification',
      entityType: 'donors',
      targetTab: 'donor-verification',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    if (isValidEmailAddress(target.email)) {
      const emailRes = await dispatchAccountEmail(
        {
          to: target.email,
          subject: 'BDS UET Narowal — Additional Information Requested for Donor Verification',
          recipientName: target.name,
          roleLabel: `Voluntary Donor (${target.bloodGroup})`,
          statusTitle: 'Additional Verification Information Needed',
          issuedId: target.donorId,
          idLabel: target.donorId ? 'Donor ID' : undefined,
          message: `Our clinical verification team needs the following additional information before completing your donor approval: ${cleanRequest}. Please update your profile or reply with these details.`,
          reviewer,
          notes: 'You can update your profile directly in the Donor Portal or reply to bdssuet@gmail.com.',
        },
        target.id
      );

      if (emailRes.sent) {
        showToast(
          'Information Request Emailed',
          `Verification information request sent to ${target.email}.`,
          'success'
        );
      } else if (emailRes.configured) {
        showToast(
          'Request Saved (Email Failed)',
          `Saved note, but email to ${target.email} failed: ${emailRes.error || 'delivery error'}.`,
          'warning'
        );
      } else {
        showToast(
          'Information Request Saved',
          `Saved request for ${target.name}. ${getEmailNotSentDetail(emailRes)}`,
          'info'
        );
      }
    } else {
      showToast('Information Request Saved', `Saved request note for ${target.name}.`, 'info');
    }
  };

  const toggleDonorAccountStatus = async (
    donorId: string,
    nextStatus: 'Active' | 'Suspended',
    reason?: string
  ): Promise<void> => {
    const target = donors.find((d) => d.id === donorId || d.donorId === donorId);
    if (!target) return;
    const reviewer = currentUser ? `${currentUser.name} (${currentRole})` : 'BDS Administration';
    const cleanReason =
      reason?.trim() ||
      (nextStatus === 'Suspended'
        ? 'Temporarily suspended by BDS Administration pending review.'
        : 'Account access restored by BDS Administration.');
    const nowIso = new Date().toISOString();

    saveDonorMetaEntry([target.id, target.email], {
      accountStatus: nextStatus,
      suspensionReason: nextStatus === 'Suspended' ? cleanReason : undefined,
    });

    setDonors((prev) =>
      prev.map((d) =>
        d.id === target.id
          ? {
              ...d,
              accountStatus: nextStatus,
              suspensionReason: nextStatus === 'Suspended' ? cleanReason : undefined,
              availabilityStatus:
                nextStatus === 'Suspended'
                  ? 'Unavailable'
                  : d.availabilityStatus === 'Unavailable'
                  ? 'Available'
                  : d.availabilityStatus,
              updatedAt: nowIso,
            }
          : d
      )
    );

    setDonorAccounts((prev) =>
      prev.map((acc) =>
        acc.donorProfileId === target.id ||
        acc.id === target.userId ||
        (target.email && acc.email.toLowerCase() === target.email.toLowerCase())
          ? { ...acc, status: nextStatus }
          : acc
      )
    );

    if (
      currentUser &&
      (currentUser.donorProfileId === target.id ||
        currentUser.id === target.userId ||
        (target.email && currentUser.email.toLowerCase() === target.email.toLowerCase()))
    ) {
      const updatedUser: User = { ...currentUser, status: nextStatus };
      setCurrentUser(updatedUser);
    }

    await SupabaseDataService.updateDonor(target.id, {
      availabilityStatus:
        nextStatus === 'Suspended'
          ? 'Unavailable'
          : target.availabilityStatus === 'Unavailable'
          ? 'Available'
          : target.availabilityStatus,
      verificationNotes:
        nextStatus === 'Suspended'
          ? `Account Suspended: ${cleanReason}`
          : target.verificationNotes?.startsWith('Account Suspended:')
          ? 'Account Reactivated by BDS Administration.'
          : target.verificationNotes,
    });

    recordAudit(
      'DONOR_ACCOUNT_STATUS_CHANGED',
      `Donor ${target.name} (${target.donorId || target.id}) account set to ${nextStatus} by ${reviewer}. Reason: ${cleanReason}`,
      target.id
    );

    addNotification({
      title: `Donor ${nextStatus}: ${target.name}`,
      message: `${target.name}'s donor account was ${nextStatus === 'Suspended' ? 'suspended' : 'reactivated'} by ${reviewer}.`,
      type: 'system',
      category: 'donor_update',
      entityType: 'donors',
      targetTab: 'donor-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    addNotification({
      title: `Donor Account ${nextStatus}`,
      message:
        nextStatus === 'Suspended'
          ? `Your BDS donor account has been suspended. Reason: ${cleanReason}`
          : 'Your BDS donor account has been reactivated and is ready for community dispatch.',
      type: 'system',
      category: 'donor_update',
      entityType: 'donors',
      recipientRole: 'donor',
      targetDonorId: target.id,
      targetUserId: target.userId,
      targetEmail: target.email,
      actionLink: 'donor-dashboard',
    });

    if (isValidEmailAddress(target.email)) {
      const emailRes = await dispatchAccountEmail(
        {
          to: target.email,
          subject: `BDS UET Narowal — Donor Account ${nextStatus}${target.donorId ? ` (${target.donorId})` : ''}`,
          recipientName: target.name,
          roleLabel: `Voluntary Donor (${target.bloodGroup})`,
          statusTitle: `Donor Account ${nextStatus}`,
          issuedId: target.donorId,
          idLabel: target.donorId ? 'Unique Donor ID' : undefined,
          message:
            nextStatus === 'Suspended'
              ? `Your Blood Donors Society (BDS), UET Narowal donor account has been temporarily suspended. You will not receive emergency blood dispatch calls during suspension.`
              : `Your Blood Donors Society (BDS), UET Narowal donor account has been reactivated. You can now access your Donor Dashboard and participate in community blood coordination.`,
          reviewer,
          notes: cleanReason,
        },
        target.id
      );

      if (emailRes.sent) {
        showToast(
          `Donor ${nextStatus} & Emailed`,
          `${target.name} marked as ${nextStatus} and notified at ${target.email}.`,
          nextStatus === 'Suspended' ? 'warning' : 'success'
        );
      } else if (emailRes.configured) {
        showToast(
          `Donor ${nextStatus} (Email Failed)`,
          `${target.name} marked as ${nextStatus}, but email failed: ${emailRes.error || 'delivery error'}.`,
          'warning'
        );
      } else {
        showToast(
          `Donor ${nextStatus}`,
          `${target.name} marked as ${nextStatus}. ${getEmailNotSentDetail(emailRes)}`,
          'info'
        );
      }
    } else {
      showToast(`Donor ${nextStatus}`, `${target.name} account set to ${nextStatus}.`, 'info');
    }
  };

  const deleteDonor = async (donorId: string): Promise<void> => {
    const target = donors.find((d) => d.id === donorId || d.donorId === donorId);
    const resolvedDonorId = target?.id || donorId;

    const matchingAccounts = donorAccounts.filter(
      (acc) =>
        acc.donorProfileId === resolvedDonorId ||
        (target?.userId && acc.id === target.userId) ||
        (target?.donorId && acc.donorId === target.donorId) ||
        (target?.email && acc.email.toLowerCase() === target.email.toLowerCase())
    );

    recordRemovedDonor({
      id: resolvedDonorId,
      userId: target?.userId,
      donorProfileId: resolvedDonorId,
      donorId: target?.donorId,
      email: target?.email,
    });
    for (const acc of matchingAccounts) {
      recordRemovedDonor(acc);
    }

    setDonors((prev) => prev.filter((d) => d.id !== resolvedDonorId && d.donorId !== donorId));
    setDonorAccounts((prev) =>
      prev.filter(
        (acc) =>
          acc.donorProfileId !== resolvedDonorId &&
          (!target?.userId || acc.id !== target.userId) &&
          (!target?.donorId || acc.donorId !== target.donorId) &&
          (!target?.email || acc.email.toLowerCase() !== target.email.toLowerCase())
      )
    );

    if (
      currentUser &&
      currentUser.role === 'donor' &&
      (currentUser.donorProfileId === resolvedDonorId ||
        currentUser.id === target?.userId ||
        (target?.donorId && currentUser.donorId === target.donorId) ||
        (target?.email && currentUser.email.toLowerCase() === target.email.toLowerCase()))
    ) {
      setCurrentUser(null);
      setCurrentRole('guest');
      clearPersistedAuthSession();
    }

    await SupabaseDataService.deleteDonor(resolvedDonorId);
    if (target?.userId) {
      await SupabaseDataService.deleteDonorUser(target.userId);
    }
    for (const acc of matchingAccounts) {
      await SupabaseDataService.deleteDonorUser(acc.id);
    }

    recordAudit(
      'DONOR_DELETED',
      `Donor "${target?.name || resolvedDonorId}" (${target?.bloodGroup || 'Unknown'}) removed from registry.`,
      resolvedDonorId
    );

    addNotification({
      title: `Donor Removed: ${target?.name || resolvedDonorId}`,
      message: `${target?.name || resolvedDonorId} (${target?.bloodGroup || 'Unknown'}) was removed from the donor registry.`,
      type: 'system',
      category: 'donor_update',
      entityType: 'donors',
      targetTab: 'donor-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    if (target && isValidEmailAddress(target.email)) {
      void dispatchAccountEmail(
        {
          to: target.email,
          subject: 'BDS UET Narowal — Donor Registry Profile Removed',
          recipientName: target.name,
          roleLabel: `Voluntary Donor (${target.bloodGroup})`,
          statusTitle: 'Donor Registry Profile Removed',
          message:
            'Your donor profile has been removed from the Blood Donors Society (BDS), UET Narowal registry.',
          reviewer: currentUser?.name || 'BDS Administration',
          notes: 'You can re-register anytime or contact bdssuet@gmail.com with questions.',
        },
        resolvedDonorId
      );
    }

    showToast('Donor Deleted', `${target?.name || 'Donor'} has been removed from the donor registry.`, 'info');
  };

  // Campaign registrations
  const registerForCampaign = async (regData: Partial<CampaignRegistration>): Promise<CampaignRegistration> => {
    const regCode = `CAMP-${Math.floor(10000 + Math.random() * 90000)}`;
    const targetCamp = campaigns.find((c) => c.id === regData.campaignId);
    const newRegPayload: Partial<CampaignRegistration> = {
      id: `reg-${Date.now()}`,
      registrationCode: regCode,
      campaignId: regData.campaignId || 'camp-1',
      campaignTitle: regData.campaignTitle || targetCamp?.title || 'UET Narowal Blood Drive',
      userName: regData.userName || 'Donor',
      userEmail: regData.userEmail || '',
      userPhone: regData.userPhone || '',
      bloodGroup: regData.bloodGroup || 'O+',
      timeSlot: regData.timeSlot || '10:00 AM - 12:00 PM',
      userCategory: regData.userCategory || 'UET Student',
      department: regData.department,
      batch: regData.batch,
      status: 'Registered',
      createdAt: new Date().toISOString(),
    };

    const savedReg = await SupabaseDataService.registerForCampaign(newRegPayload);
    setCampaignRegistrations((prev) => [savedReg, ...prev]);

    // Update campaign registered count
    setCampaigns((prev) =>
      prev.map((c) => (c.id === savedReg.campaignId ? { ...c, registeredCount: c.registeredCount + 1 } : c))
    );

    recordAudit(
      'CAMPAIGN_REGISTRATION',
      `User ${savedReg.userName} registered for ${savedReg.campaignTitle} (Slot: ${savedReg.timeSlot})`,
      savedReg.id
    );

    if (isValidEmailAddress(savedReg.userEmail)) {
      void dispatchAccountEmail(
        {
          to: savedReg.userEmail,
          subject: `BDS UET Narowal — Event Registration Confirmed (${regCode})`,
          recipientName: savedReg.userName,
          roleLabel: `${savedReg.userCategory} (${savedReg.bloodGroup})`,
          statusTitle: `Slot Confirmed: ${savedReg.campaignTitle}`,
          issuedId: regCode,
          idLabel: 'Event Registration Code',
          message: `You are registered for "${savedReg.campaignTitle}"${targetCamp ? ` on ${targetCamp.date} at ${targetCamp.venue}` : ''}. Your selected time slot is ${savedReg.timeSlot}. Please present your registration code at the check-in desk.`,
          notes: 'Eat a balanced meal, hydrate well, and bring your CNIC / Student ID card.',
        },
        savedReg.id
      );
    }

    void dispatchAdminAlertEmails(
      (admName, admRole) => ({
        subject: `BDS Event Registration — ${savedReg.userName} (${savedReg.campaignTitle})`,
        recipientName: admName,
        roleLabel: admRole,
        statusTitle: 'New Blood Camp Slot Registered',
        issuedId: regCode,
        idLabel: 'Registration Code',
        message: `${savedReg.userName} (${savedReg.bloodGroup}, ${savedReg.userEmail || savedReg.userPhone}) booked "${savedReg.timeSlot}" for "${savedReg.campaignTitle}".`,
      }),
      savedReg.id
    );

    showToast('Campaign Slot Booked!', `Your slot is confirmed (Code: ${regCode}). Confirmation emailed & saved.`, 'success');
    return savedReg;
  };

  const createCampaign = async (campData: Partial<Campaign>): Promise<Campaign> => {
    const slug = (campData.title || 'blood-drive')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const newCampPayload: Partial<Campaign> = {
      id: `camp-${Date.now()}`,
      slug,
      title: campData.title || 'New Blood Donation Camp',
      subtitle: campData.subtitle || 'UET Narowal Community Drive',
      description: campData.description || 'Blood donation drive organized by BDS UET Narowal.',
      date: campData.date || new Date().toISOString().split('T')[0],
      startTime: campData.startTime || '09:00 AM',
      endTime: campData.endTime || '05:00 PM',
      venue: campData.venue || 'UET Narowal Student Center',
      campus: campData.campus || 'UET Narowal Campus',
      city: campData.city || 'Narowal',
      targetUnits: campData.targetUnits || 100,
      collectedUnits: 0,
      registeredCount: 0,
      capacity: campData.capacity || 200,
      status: 'Upcoming',
      featuredImage: campData.featuredImage || '/images/events/blood-drive-cs-dept-2026.jpeg',
      organizer: campData.organizer || 'BDS UET Narowal Executive Council',
      eligibilityNotes: campData.eligibilityNotes || [
        'Age 18-60',
        'Minimum weight 50 kg',
        'Healthy condition',
      ],
      timeSlots: campData.timeSlots || ['09:00 AM - 11:00 AM', '11:00 AM - 01:00 PM', '02:00 PM - 04:00 PM'],
      createdAt: new Date().toISOString(),
    };

    const savedCamp = await SupabaseDataService.saveCampaign(newCampPayload);
    setCampaigns((prev) => [savedCamp, ...prev]);

    recordAudit('CAMPAIGN_CREATED', `New campaign "${savedCamp.title}" created in Supabase for ${savedCamp.date}`, savedCamp.id);

    addNotification({
      title: `New Blood Camp Published: ${savedCamp.title}`,
      message: `Scheduled for ${savedCamp.date} at ${savedCamp.venue}.`,
      type: 'campaign',
      category: 'campaign',
      entityType: 'campaigns',
      targetTab: 'drives',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    addNotification({
      title: `Upcoming Blood Drive: ${savedCamp.title}`,
      message: `Join us on ${savedCamp.date} (${savedCamp.startTime} - ${savedCamp.endTime}) at ${savedCamp.venue}.`,
      type: 'campaign',
      category: 'campaign',
      entityType: 'campaigns',
      recipientRole: 'donor',
      actionLink: 'campaigns',
    });

    void dispatchAdminAlertEmails(
      (admName, admRole) => ({
        subject: `BDS Event Published — ${savedCamp.title} (${savedCamp.date})`,
        recipientName: admName,
        roleLabel: admRole,
        statusTitle: 'New Campus Blood Drive Published',
        message: `"${savedCamp.title}" is now scheduled for ${savedCamp.date} (${savedCamp.startTime} – ${savedCamp.endTime}) at ${savedCamp.venue} (Target: ${savedCamp.targetUnits} units).`,
      }),
      savedCamp.id
    );

    const notifiedCampEmails = new Set<string>();
    const verifiedDonors = donors
      .filter((d) => d.verificationStatus === 'Verified' && d.notificationsEnabled !== false && isValidEmailAddress(d.email))
      .slice(0, 25);
    for (const d of verifiedDonors) {
      const key = d.email.trim().toLowerCase();
      if (notifiedCampEmails.has(key)) continue;
      notifiedCampEmails.add(key);
      void dispatchAccountEmail(
        {
          to: d.email.trim(),
          subject: `BDS Announcement — Upcoming Blood Drive: ${savedCamp.title} (${savedCamp.date})`,
          recipientName: d.name,
          roleLabel: `Verified ${d.bloodGroup} Donor`,
          statusTitle: `Join Our Blood Drive: ${savedCamp.title}`,
          message: `BDS UET Narowal invites you to "${savedCamp.title}" on ${savedCamp.date} (${savedCamp.startTime} – ${savedCamp.endTime}) at ${savedCamp.venue}. Reserve your preferred time slot on the Events page.`,
          notes: savedCamp.subtitle,
        },
        savedCamp.id
      );
    }

    showToast('Campaign Created', 'New blood drive published to Supabase community calendar.', 'success');
    return savedCamp;
  };

  const updateCampaign = async (campaignId: string, updates: Partial<Campaign>): Promise<Campaign> => {
    const existingCamp = campaigns.find((c) => c.id === campaignId);
    let updatedCampaign: Campaign | null = null;
    setCampaigns((prev) =>
      prev.map((c) => {
        if (c.id === campaignId) {
          updatedCampaign = { ...c, ...updates };
          return updatedCampaign;
        }
        return c;
      })
    );
    await SupabaseDataService.updateCampaign(campaignId, updates);
    recordAudit('CAMPAIGN_UPDATED', `Campaign ${campaignId} updated.`, campaignId);

    const finalTitle = updates.title || existingCamp?.title || campaignId;
    const finalDate = updates.date || existingCamp?.date || '';
    const finalVenue = updates.venue || existingCamp?.venue || '';
    const finalTime = `${updates.startTime || existingCamp?.startTime || ''} – ${updates.endTime || existingCamp?.endTime || ''}`;

    addNotification({
      title: `Blood Camp Updated: ${finalTitle}`,
      message: `Event schedule or details were updated${updates.status ? ` (Status: ${updates.status})` : ''}.`,
      type: 'campaign',
      category: 'campaign',
      entityType: 'campaigns',
      targetTab: 'drives',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    const sentRegEmails = new Set<string>();
    const campRegs = campaignRegistrations.filter((r) => r.campaignId === campaignId && isValidEmailAddress(r.userEmail));
    for (const reg of campRegs) {
      const key = reg.userEmail.trim().toLowerCase();
      if (sentRegEmails.has(key)) continue;
      sentRegEmails.add(key);
      void dispatchAccountEmail(
        {
          to: reg.userEmail.trim(),
          subject: `BDS Event Update — ${finalTitle}${updates.status ? ` (${updates.status})` : ''}`,
          recipientName: reg.userName,
          roleLabel: 'Registered Event Participant',
          statusTitle: updates.status ? `Event Update: ${updates.status}` : 'Event Schedule Updated',
          issuedId: reg.registrationCode,
          idLabel: 'Your Registration Code',
          message: `The schedule or details for "${finalTitle}" have been updated.${finalDate ? ` Date: ${finalDate}.` : ''}${finalVenue ? ` Venue: ${finalVenue}.` : ''}${finalTime.trim() !== '–' ? ` Hours: ${finalTime}.` : ''}`,
          reviewer: currentUser?.name || 'BDS Event Organizer',
        },
        campaignId
      );
    }

    showToast('Event Updated', 'Blood drive details saved successfully.', 'success');
    return updatedCampaign || (updates as Campaign);
  };

  const deleteCampaign = async (campaignId: string): Promise<void> => {
    const target = campaigns.find((c) => c.id === campaignId);
    const campRegs = campaignRegistrations.filter((r) => r.campaignId === campaignId && isValidEmailAddress(r.userEmail));
    setCampaigns((prev) => prev.filter((c) => c.id !== campaignId));
    await SupabaseDataService.deleteCampaign(campaignId);
    recordAudit('CAMPAIGN_DELETED', `Campaign "${target?.title || campaignId}" deleted.`, campaignId);

    addNotification({
      title: `Blood Camp Removed: ${target?.title || campaignId}`,
      message: `The blood drive "${target?.title || campaignId}" was deleted from the schedule.`,
      type: 'campaign',
      category: 'campaign',
      entityType: 'campaigns',
      targetTab: 'drives',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    const sentRegEmails = new Set<string>();
    for (const reg of campRegs) {
      const key = reg.userEmail.trim().toLowerCase();
      if (sentRegEmails.has(key)) continue;
      sentRegEmails.add(key);
      void dispatchAccountEmail(
        {
          to: reg.userEmail.trim(),
          subject: `BDS UET Narowal — Event Cancelled: ${target?.title || 'Blood Drive'}`,
          recipientName: reg.userName,
          roleLabel: 'Registered Event Participant',
          statusTitle: 'Blood Drive Cancelled / Removed',
          issuedId: reg.registrationCode,
          idLabel: 'Previous Registration Code',
          message: `Please note that "${target?.title || 'the scheduled blood drive'}"${target?.date ? ` (${target.date})` : ''} has been cancelled or removed from our active calendar. We will notify you when rescheduled.`,
          reviewer: currentUser?.name || 'BDS Event Organizer',
        },
        campaignId
      );
    }

    showToast('Event Removed', 'Blood drive was deleted from the schedule.', 'info');
  };

  // Volunteer
  const applyAsVolunteer = async (volData: Partial<Volunteer>): Promise<Volunteer> => {
    const newVolPayload: Partial<Volunteer> = {
      id: `vol-${Date.now()}`,
      name: volData.name || 'Volunteer Applicant',
      email: volData.email || '',
      phone: volData.phone || '',
      campus: volData.campus || 'UET Narowal Campus',
      department: volData.department || 'Engineering',
      batch: volData.batch || '2024',
      skills: volData.skills || ['Communication', 'Hospital Liaison'],
      preferredRole: volData.preferredRole || 'Emergency Coordination',
      statement: volData.statement || 'Eager to serve the BDS UET Narowal community.',
      status: 'Pending Review',
      appliedAt: new Date().toISOString(),
    };

    const savedVol = await SupabaseDataService.applyVolunteer(newVolPayload);
    setVolunteers((prev) => [savedVol, ...prev]);

    recordAudit('VOLUNTEER_APPLIED', `New volunteer application from ${savedVol.name} in Supabase`, savedVol.id);

    addNotification({
      title: `New Volunteer Application: ${savedVol.name}`,
      message: `${savedVol.name} applied for "${savedVol.preferredRole}" (${savedVol.department}, Batch ${savedVol.batch}). Awaiting review.`,
      type: 'system',
      category: 'volunteer_application',
      entityType: 'volunteers',
      targetTab: 'volunteers',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    if (isValidEmailAddress(savedVol.email)) {
      void dispatchAccountEmail(
        {
          to: savedVol.email,
          subject: 'BDS UET Narowal — Volunteer Application Received',
          recipientName: savedVol.name,
          roleLabel: `Volunteer Applicant (${savedVol.preferredRole})`,
          statusTitle: 'Volunteer Application Received',
          issuedId: savedVol.id,
          idLabel: 'Application Reference ID',
          message: `Thank you for applying to join the Blood Donors Society (BDS), UET Narowal volunteer wing as "${savedVol.preferredRole}". Our executive team has received your application and will email you once reviewed.`,
          notes: `Department: ${savedVol.department} • Batch: ${savedVol.batch}`,
        },
        savedVol.id
      );
    }

    void dispatchAdminAlertEmails(
      (admName, admRole) => ({
        subject: `BDS Admin Alert — New Volunteer Application (${savedVol.name})`,
        recipientName: admName,
        roleLabel: admRole,
        statusTitle: 'New Volunteer Application Submitted',
        message: `${savedVol.name} (${savedVol.email || savedVol.phone}) applied for "${savedVol.preferredRole}" (${savedVol.department}, Batch ${savedVol.batch}). Review and approve/decline in the Admin Console.`,
      }),
      savedVol.id
    );

    showToast('Application Submitted!', 'Thank you! Confirmation sent and the BDS team will review your application soon.', 'success');
    return savedVol;
  };

  const updateVolunteerStatus = (volId: string, status: Volunteer['status']) => {
    const target = volunteers.find((v) => v.id === volId);
    setVolunteers((prev) => prev.map((v) => (v.id === volId ? { ...v, status } : v)));
    SupabaseDataService.updateVolunteerStatus(volId, status);
    recordAudit('VOLUNTEER_STATUS_CHANGED', `Volunteer ${volId} status changed to ${status}`, volId);

    addNotification({
      title: `Volunteer Status Updated: ${target?.name || volId}`,
      message: `${target?.name || volId}'s volunteer status was changed to "${status}".`,
      type: 'system',
      category: 'volunteer_decision',
      entityType: 'volunteers',
      targetTab: 'volunteers',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    if (target && isValidEmailAddress(target.email)) {
      void dispatchAccountEmail(
        {
          to: target.email,
          subject: `BDS UET Narowal — Volunteer Application Status: ${status}`,
          recipientName: target.name,
          roleLabel: target.preferredRole || 'Volunteer Member',
          statusTitle: `Volunteer Status Updated: ${status}`,
          message: `Your BDS UET Narowal volunteer application/membership status has been updated to "${status}".`,
          reviewer: currentUser?.name || 'BDS Administration',
        },
        volId
      );
    }

    showToast('Volunteer Updated', `Application status changed to ${status}`, 'info');
  };

  const approveVolunteer = (volId: string, reviewerNotes?: string) => {
    const reviewer = currentUser ? `${currentUser.name} (${currentRole})` : 'BDS Executive Council';
    const target = volunteers.find((v) => v.id === volId);
    const targetName = target?.name || 'Volunteer Applicant';
    const rawEmail = target?.email?.trim() || '';

    setVolunteers((prev) =>
      prev.map((v) => {
        if (v.id === volId) {
          return {
            ...v,
            status: 'Approved',
            reviewedBy: reviewer,
            reviewedAt: new Date().toISOString(),
          };
        }
        return v;
      })
    );

    SupabaseDataService.updateVolunteerStatus(volId, 'Approved', undefined, reviewer);

    recordAudit(
      'VOLUNTEER_APPROVED',
      `Approved volunteer application for ${targetName} (${rawEmail || 'no email'}). Role: ${target?.preferredRole || 'Team Volunteer'}. Reviewer: ${reviewer}.`,
      volId
    );

    addNotification({
      title: `Volunteer Approved: ${targetName}`,
      message: `Application for ${targetName} (${target?.preferredRole || 'Volunteer'}) was approved by ${reviewer}.`,
      type: 'match',
      category: 'volunteer_decision',
      entityType: 'volunteers',
      targetTab: 'volunteers',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    if (!isValidEmailAddress(rawEmail)) {
      showToast(
        'Volunteer Approved',
        `${targetName} was approved (no valid email address on file).`,
        'success'
      );
      return;
    }

    void dispatchAccountEmail(
      {
        to: rawEmail,
        subject: 'BDS UET Narowal — Welcome to the Team! Your Volunteer Application Is Approved',
        recipientName: targetName,
        roleLabel: target?.preferredRole || 'Team Volunteer',
        statusTitle: 'Volunteer Application Approved',
        issuedId: volId,
        idLabel: 'Volunteer Reference ID',
        message: `Congratulations ${targetName}! Your volunteer application with Blood Donors Society (BDS), UET Narowal for "${target?.preferredRole || 'Team Volunteer'}" has been approved.`,
        reviewer,
        notes: reviewerNotes || 'Approved for upcoming semester drives and emergency coordination.',
      },
      volId
    ).then((emailRes) => {
      if (emailRes.sent) {
        showToast(
          'Volunteer Approved & Emailed',
          `Welcome email delivered to ${rawEmail} for ${targetName}.`,
          'success'
        );
      } else if (emailRes.configured) {
        showToast(
          'Volunteer Approved (Email Failed)',
          `${targetName} approved, but email to ${rawEmail} failed: ${emailRes.error || 'delivery error'}.`,
          'warning'
        );
      } else {
        showToast(
          'Volunteer Approved',
          `${targetName} approved. ${getEmailNotSentDetail(emailRes)}`,
          'info'
        );
      }
    });
  };

  const rejectVolunteer = (volId: string, reason: string) => {
    const target = volunteers.find((v) => v.id === volId);
    const targetName = target?.name || 'Volunteer Applicant';
    const rawEmail = target?.email?.trim() || '';
    const reviewer = currentUser ? currentUser.name : 'BDS Volunteer Incharge';

    setVolunteers((prev) =>
      prev.map((v) => {
        if (v.id === volId) {
          return {
            ...v,
            status: 'Rejected',
            rejectionReason: reason,
            reviewedBy: reviewer,
            reviewedAt: new Date().toISOString(),
          };
        }
        return v;
      })
    );

    SupabaseDataService.updateVolunteerStatus(volId, 'Rejected', reason, reviewer);

    recordAudit(
      'VOLUNTEER_REJECTED',
      `Declined volunteer application for ${targetName} (${rawEmail || 'no email'}). Reason: "${reason}". Reviewer: ${reviewer}.`,
      volId
    );

    addNotification({
      title: `Volunteer Rejected: ${targetName}`,
      message: `Application for ${targetName} was rejected by ${reviewer}. Reason: "${reason}".`,
      type: 'system',
      category: 'volunteer_decision',
      entityType: 'volunteers',
      targetTab: 'volunteers',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    if (!isValidEmailAddress(rawEmail)) {
      showToast(
        'Application Rejected',
        `${targetName}'s application was declined (no valid email address on file).`,
        'info'
      );
      return;
    }

    void dispatchAccountEmail(
      {
        to: rawEmail,
        subject: 'BDS UET Narowal — Volunteer Application Status Update',
        recipientName: targetName,
        roleLabel: target?.preferredRole || 'Volunteer Applicant',
        statusTitle: 'Volunteer Application Not Approved',
        message: `Thank you for applying to Blood Donors Society (BDS), UET Narowal. After review, your volunteer application for "${target?.preferredRole || 'Team Volunteer'}" could not be approved at this time.`,
        reviewer,
        notes: reason,
      },
      volId
    ).then((emailRes) => {
      if (emailRes.sent) {
        showToast(
          'Application Rejected & Emailed',
          `Status update email delivered to ${rawEmail}.`,
          'info'
        );
      } else if (emailRes.configured) {
        showToast(
          'Application Rejected (Email Failed)',
          `Status updated, but email to ${rawEmail} failed: ${emailRes.error || 'delivery error'}.`,
          'warning'
        );
      } else {
        showToast(
          'Application Rejected',
          `${targetName} was rejected. ${getEmailNotSentDetail(emailRes)}`,
          'info'
        );
      }
    });
  };

  // Article submission & review management
  const submitArticle = async (
    articleData: Partial<Article>,
    options?: { priorityPosition?: number }
  ): Promise<Article> => {
    const isOfficer = currentRole === 'admin' || currentRole === 'coordinator';
    const requestedStatus =
      isOfficer && articleData.approvalStatus ? articleData.approvalStatus : 'pending';
    const officerReviewer = currentUser
      ? `${currentUser.name} (${currentRole})`
      : 'BDS Medical Administrator';

    const baseSlug = (articleData.title || 'community-guide')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const slug = `${baseSlug || 'guide'}-${Date.now().toString().slice(-4)}`;
    const today = new Date().toISOString().split('T')[0];
    const nowIso = new Date().toISOString();

    const newArticlePayload: Partial<Article> = {
      id: `art-${Date.now()}`,
      slug,
      title: articleData.title || 'Untitled Community Guide',
      category: articleData.category || 'Health & Safety',
      summary: articleData.summary || '',
      content: articleData.content || '',
      readTime: articleData.readTime || '4 min read',
      author: articleData.author || (currentUser ? currentUser.name : 'Community Contributor'),
      authorRole:
        articleData.authorRole ||
        (isOfficer ? 'BDS Official Editorial Desk' : 'Community Health Contributor'),
      authorEmail: articleData.authorEmail || (currentUser ? currentUser.email : ''),
      authorPhone: articleData.authorPhone || (currentUser ? currentUser.phone : ''),
      authorAffiliation: articleData.authorAffiliation || 'UET Blood Donor Society',
      authorVerificationNotes: articleData.authorVerificationNotes || '',
      authorCnicOrRoll: articleData.authorCnicOrRoll || '',
      publishedDate: today,
      updatedDate: today,
      tags: articleData.tags && articleData.tags.length > 0 ? articleData.tags : ['Health Literacy', 'Community Guide'],
      featuredImage: articleData.featuredImage || '/images/guide/why-donate-blood.jpeg',
      approvalStatus: requestedStatus,
      rejectionReason: requestedStatus === 'rejected' ? articleData.rejectionReason : undefined,
      isCommunitySubmission:
        isOfficer && typeof articleData.isCommunitySubmission === 'boolean'
          ? articleData.isCommunitySubmission
          : !isOfficer || requestedStatus === 'pending',
      submittedAt: nowIso,
      reviewedBy: isOfficer && requestedStatus !== 'pending' ? officerReviewer : undefined,
      reviewedAt: isOfficer && requestedStatus !== 'pending' ? nowIso : undefined,
    };

    const savedArt = await SupabaseDataService.saveArticle(newArticlePayload);
    const requestedPos =
      currentRole === 'admin' &&
      typeof options?.priorityPosition === 'number' &&
      options.priorityPosition >= 1
        ? options.priorityPosition - 1
        : 0;
    setArticles((prev) => {
      const insertAt = Math.max(0, Math.min(prev.length, requestedPos));
      const next = [...prev];
      next.splice(insertAt, 0, savedArt);
      saveArticleOrderList(next);
      return next;
    });

    addNotification({
      title:
        requestedStatus === 'approved'
          ? `New Guide Published: "${savedArt.title}"`
          : 'New Guide / Article Submitted for Review',
      message:
        requestedStatus === 'approved'
          ? `"${savedArt.title}" was published directly by ${officerReviewer} (${savedArt.category}).`
          : `"${savedArt.title}" submitted by ${savedArt.author} (${savedArt.category}). Clinical review pending.`,
      type: requestedStatus === 'approved' ? 'match' : 'system',
      category: requestedStatus === 'approved' ? 'article_decision' : 'article_submission',
      entityType: 'articles',
      targetTab: 'guide-approvals',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    recordAudit(
      requestedStatus === 'approved' ? 'OFFICIAL_ARTICLE_PUBLISHED' : 'COMMUNITY_ARTICLE_SUBMITTED',
      `Guide "${savedArt.title}" (${requestedStatus}) created by ${savedArt.author}. Saved to Supabase.`,
      savedArt.id
    );

    showToast(
      requestedStatus === 'approved' ? 'Guide Published Live!' : 'Guide Submitted to Database!',
      requestedStatus === 'approved'
        ? `"${savedArt.title}" is now live in the Educational Library.`
        : 'Your article has been received. BDS UET medical coordinators will verify your information and review content.',
      'success'
    );

    return savedArt;
  };

  const updateArticle = async (
    articleId: string,
    updates: Partial<Article>,
    options?: { notifyAuthor?: boolean }
  ): Promise<Article | null> => {
    if (currentRole !== 'admin' && currentRole !== 'coordinator') {
      showToast(
        'Permission Required',
        'Only authorized administrators or coordinators can edit articles.',
        'warning'
      );
      return null;
    }

    const existing = articles.find((a) => a.id === articleId);
    if (!existing) {
      showToast('Article Not Found', 'The selected guide could not be found.', 'error');
      return null;
    }

    const editor = currentUser ? `${currentUser.name} (${currentRole})` : 'BDS Medical Administrator';
    const today = new Date().toISOString().split('T')[0];
    const nowIso = new Date().toISOString();
    const nextStatus = updates.approvalStatus ?? existing.approvalStatus ?? 'approved';

    const mergedArticle: Article = {
      ...existing,
      ...updates,
      id: existing.id,
      slug: existing.slug,
      approvalStatus: nextStatus,
      rejectionReason:
        nextStatus === 'rejected'
          ? updates.rejectionReason ?? existing.rejectionReason
          : undefined,
      tags:
        Array.isArray(updates.tags)
          ? updates.tags.map((t) => t.trim()).filter(Boolean)
          : existing.tags,
      updatedDate: today,
      reviewedBy: editor,
      reviewedAt: nowIso,
    };

    setArticles((prev) => prev.map((art) => (art.id === articleId ? mergedArticle : art)));

    await SupabaseDataService.updateArticle(mergedArticle);

    recordAudit(
      'ARTICLE_UPDATED',
      `Article "${mergedArticle.title}" (${nextStatus}) edited by ${editor}.`,
      articleId
    );

    addNotification({
      title: `Guide Edited: "${mergedArticle.title}"`,
      message: `"${mergedArticle.title}" (${nextStatus}) was updated by ${editor}.`,
      type: 'system',
      category: 'article_decision',
      entityType: 'articles',
      targetTab: 'guide-approvals',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    const targetAuthorEmail = mergedArticle.authorEmail?.trim() || '';
    if (options?.notifyAuthor && targetAuthorEmail.includes('@')) {
      const emailRes = await dispatchAccountEmail(
        {
          to: targetAuthorEmail,
          subject: `BDS UET Narowal — Your Guide "${mergedArticle.title}" Has Been Updated`,
          recipientName: mergedArticle.author || 'Contributor',
          roleLabel: mergedArticle.authorRole || 'Contributor',
          statusTitle: 'Educational Guide Updated by Editorial Team',
          message: `An editorial update has been saved to your guide "${mergedArticle.title}" (current status: ${nextStatus}) on the Blood Donors Society (BDS), UET Narowal portal.`,
          reviewer: editor,
          notes:
            nextStatus === 'rejected' && mergedArticle.rejectionReason
              ? mergedArticle.rejectionReason
              : `Category: ${mergedArticle.category} • Updated on ${today}`,
        },
        articleId
      );

      if (emailRes.sent) {
        showToast(
          'Article Updated & Author Notified',
          `"${mergedArticle.title}" saved and update email sent to ${targetAuthorEmail}.`,
          'success'
        );
        return mergedArticle;
      }
    }

    showToast(
      'Article Updated',
      `"${mergedArticle.title}" (${nextStatus}) has been saved.`,
      'success'
    );
    return mergedArticle;
  };

  const approveArticle = (articleId: string, reviewerNotes?: string) => {
    const reviewer = currentUser ? `${currentUser.name} (${currentRole})` : 'BDS Medical Administrator';
    const target = articles.find((a) => a.id === articleId);
    const targetTitle = target?.title || 'Educational Guide';
    const targetAuthor = target?.author || 'Contributor';
    const rawAuthorEmail = target?.authorEmail?.trim() || '';
    const targetAuthorEmail =
      rawAuthorEmail ||
      (target?.author
        ? `${target.author.toLowerCase().replace(/[^a-z0-9]/g, '.')}@narowal.uet.edu.pk`
        : 'author@narowal.uet.edu.pk');

    setArticles((prev) =>
      prev.map((art) => {
        if (art.id === articleId) {
          return {
            ...art,
            approvalStatus: 'approved',
            reviewedBy: reviewer,
            reviewedAt: new Date().toISOString(),
            updatedDate: new Date().toISOString().split('T')[0],
          };
        }
        return art;
      })
    );

    SupabaseDataService.updateArticleStatus(articleId, 'approved', reviewerNotes, reviewer);

    recordAudit(
      'ARTICLE_APPROVED',
      `Article "${targetTitle}" approved by ${reviewer} for author ${targetAuthor} (${targetAuthorEmail}).`,
      articleId
    );

    addNotification({
      title: `Guide Approved & Published: "${targetTitle}"`,
      message: `"${targetTitle}" was approved by ${reviewer} and published live.`,
      type: 'match',
      category: 'article_decision',
      entityType: 'articles',
      targetTab: 'guide-approvals',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    void dispatchAccountEmail(
      {
        to: targetAuthorEmail,
        subject: `BDS UET Narowal — Your Guide "${targetTitle}" Has Been Approved & Published`,
        recipientName: targetAuthor,
        roleLabel: target?.authorRole || 'Community Health Contributor',
        statusTitle: 'Educational Guide Approved & Published',
        message: `Congratulations! Your educational guide "${targetTitle}" has been reviewed by our editorial desk and is now published live on the Blood Donors Society (BDS), UET Narowal portal.`,
        reviewer,
        notes: reviewerNotes || 'Clinical and community standards verified.',
      },
      articleId
    ).then((emailRes) => {
      if (emailRes.sent) {
        showToast(
          'Article Approved & Email Sent',
          `"${targetTitle}" is live! Confirmation email delivered to ${targetAuthorEmail}.`,
          'success'
        );
      } else if (emailRes.configured) {
        showToast(
          'Article Approved (Email Failed)',
          `"${targetTitle}" is live, but email to ${targetAuthorEmail} failed: ${emailRes.error || 'delivery error'}.`,
          'warning'
        );
      } else {
        showToast(
          'Article Approved & Published',
          `"${targetTitle}" is live! ${getEmailNotSentDetail(emailRes)}`,
          'info'
        );
      }
    });
  };

  const rejectArticle = (articleId: string, reason: string) => {
    const target = articles.find((a) => a.id === articleId);
    const targetTitle = target?.title || 'Educational Guide';
    const targetAuthor = target?.author || 'Contributor';
    const rawAuthorEmail = target?.authorEmail?.trim() || '';
    const targetAuthorEmail =
      rawAuthorEmail ||
      (target?.author
        ? `${target.author.toLowerCase().replace(/[^a-z0-9]/g, '.')}@narowal.uet.edu.pk`
        : 'author@narowal.uet.edu.pk');
    const reviewer = currentUser ? currentUser.name : 'BDS Medical Reviewer';

    setArticles((prev) =>
      prev.map((art) => {
        if (art.id === articleId) {
          return {
            ...art,
            approvalStatus: 'rejected',
            rejectionReason: reason,
            reviewedBy: reviewer,
            reviewedAt: new Date().toISOString(),
          };
        }
        return art;
      })
    );

    SupabaseDataService.updateArticleStatus(articleId, 'rejected', reason);

    recordAudit(
      'ARTICLE_REJECTED',
      `Article "${targetTitle}" rejected by ${reviewer} for author ${targetAuthor} (${targetAuthorEmail}). Reason: ${reason || 'Editorial revision required.'}`,
      articleId
    );

    addNotification({
      title: `Guide Rejected: "${targetTitle}"`,
      message: `"${targetTitle}" was rejected by ${reviewer}. Reason: "${reason}".`,
      type: 'system',
      category: 'article_decision',
      entityType: 'articles',
      targetTab: 'guide-approvals',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    void dispatchAccountEmail(
      {
        to: targetAuthorEmail,
        subject: `BDS UET Narowal — Editorial Review Decision: "${targetTitle}"`,
        recipientName: targetAuthor,
        roleLabel: target?.authorRole || 'Community Health Contributor',
        statusTitle: 'Educational Guide Submission Update',
        message: `Thank you for submitting "${targetTitle}" to the Blood Donors Society (BDS), UET Narowal portal. After editorial review, this submission was not approved for publication at this time.`,
        reviewer,
        notes: reason?.trim() || 'Editorial revisions or clinical references are required before publication.',
      },
      articleId
    ).then((emailRes) => {
      if (emailRes.sent) {
        showToast(
          'Article Rejected & Email Sent',
          `Rejection feedback emailed to ${targetAuthorEmail}.`,
          'info'
        );
      } else if (emailRes.configured) {
        showToast(
          'Article Rejected (Email Failed)',
          `Article rejected, but email to ${targetAuthorEmail} failed: ${emailRes.error || 'delivery error'}.`,
          'warning'
        );
      } else {
        showToast(
          'Article Rejected',
          `Article rejected. ${getEmailNotSentDetail(emailRes)}`,
          'info'
        );
      }
    });
  };

  const deleteArticle = (articleId: string) => {
    const target = articles.find((a) => a.id === articleId);
    setArticles((prev) => {
      const next = prev.filter((a) => a.id !== articleId);
      saveArticleOrderList(next);
      return next;
    });
    SupabaseDataService.deleteArticle(articleId);
    recordAudit('ARTICLE_DELETED', `Deleted article ${articleId} from Supabase`, articleId);

    addNotification({
      title: `Guide Deleted: "${target?.title || articleId}"`,
      message: `Article "${target?.title || articleId}" was removed from the educational library.`,
      type: 'system',
      category: 'article_decision',
      entityType: 'articles',
      targetTab: 'guide-approvals',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    showToast('Article Removed', 'The article has been deleted.', 'info');
  };

  const moveArticle = (articleId: string, target: 'up' | 'down' | number) => {
    if (currentRole !== 'admin') {
      showToast(
        'Admin Authority Required',
        'Only Executive Administrators can change the display position of Educational Guides.',
        'warning'
      );
      return;
    }
    const currentIndex = articles.findIndex((a) => a.id === articleId);
    if (currentIndex === -1) return;

    const targetIndex =
      target === 'up'
        ? currentIndex - 1
        : target === 'down'
        ? currentIndex + 1
        : target;

    if (
      targetIndex < 0 ||
      targetIndex >= articles.length ||
      targetIndex === currentIndex
    ) {
      return;
    }

    const next = [...articles];
    const [moved] = next.splice(currentIndex, 1);
    next.splice(targetIndex, 0, moved);
    saveArticleOrderList(next);
    setArticles(next);

    recordAudit(
      'ARTICLE_REORDERED',
      `Moved guide "${moved.title}" from position #${currentIndex + 1} to #${targetIndex + 1}.`,
      articleId
    );
    showToast(
      'Guide Position Updated',
      `"${moved.title}" moved to position #${targetIndex + 1}.`,
      'success'
    );
  };

  // Gallery Management (Admin & Coordinator Authority)
  const ensureGalleryAuthority = (): boolean => {
    if (currentRole === 'admin' || currentRole === 'coordinator') {
      return true;
    }
    showToast(
      'Permission Required',
      'Only authorized administrators or coordinators can modify the gallery.',
      'warning'
    );
    return false;
  };

  const submitGalleryMoment = async (data: {
    title: string;
    category: GalleryItem['category'];
    categoryLabel: string;
    image: string;
    location: string;
    description: string;
    submittedBy?: string;
    submitterEmail?: string;
    stats?: string;
  }): Promise<GallerySubmission> => {
    const contributorName =
      data.submittedBy?.trim() || currentUser?.name || 'Campus Visitor';
    const contributorEmail =
      data.submitterEmail?.trim() || currentUser?.email || undefined;

    const newSubmission: GallerySubmission = {
      id: `gsub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      title: data.title.trim(),
      category: data.category,
      categoryLabel: data.categoryLabel.trim() || 'Campus Moment',
      image: data.image.trim(),
      location: data.location.trim() || 'UET Narowal Campus',
      date: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      description: data.description.trim() || data.title.trim(),
      stats: data.stats?.trim() || 'Community Moment',
      submittedBy: contributorName,
      submitterEmail: contributorEmail,
      submitterRole: currentRole,
      status: 'pending',
      submittedAt: new Date().toISOString(),
    };

    setGallerySubmissions((prev) => mergeGallerySubmissions(prev, [newSubmission]));

    try {
      await fetch('/api/gallery-submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSubmission),
      });
    } catch {
      // local state + WebSocket notification still fire
    }

    recordAudit(
      'GALLERY_MOMENT_SUBMITTED',
      `${contributorName} submitted gallery moment "${newSubmission.title}" (${newSubmission.categoryLabel}) for verification.`,
      newSubmission.id
    );

    addNotification({
      title: `New Gallery Moment Pending Verification: "${newSubmission.title}"`,
      message: `${contributorName} submitted a photo in "${newSubmission.categoryLabel}" (${newSubmission.location}) awaiting Admin approval.`,
      type: 'system',
      category: 'gallery_update',
      entityType: 'gallery',
      targetTab: 'gallery-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    showToast(
      'Moment Submitted for Verification',
      'Thank you! Your photo and story have been sent to the BDS Admin desk for review.',
      'success'
    );

    return newSubmission;
  };

  const approveGallerySubmission = (submissionId: string, reviewerNotes?: string) => {
    if (!ensureGalleryAuthority()) return;
    const target = gallerySubmissions.find((s) => s.id === submissionId);
    if (!target || target.status === 'approved') return;

    const reviewer = currentUser
      ? `${currentUser.name} (${currentRole})`
      : 'BDS Admin';
    const reviewedAt = new Date().toISOString();
    const newItem: GalleryItem = {
      id:
        target.publishedItemId ||
        `gal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      title: target.title,
      category: target.category,
      categoryLabel: target.categoryLabel,
      image: target.image,
      location: target.location,
      date: target.date,
      description: target.description,
      stats: target.stats || 'Community Moment',
      aspect: 'wide',
    };

    setGalleryItems((prev) =>
      prev.some((i) => i.id === newItem.id) ? prev : [newItem, ...prev]
    );
    setGallerySubmissions((prev) =>
      prev.map((s) =>
        s.id === submissionId
          ? {
              ...s,
              status: 'approved',
              reviewedBy: reviewer,
              reviewedAt,
              publishedItemId: newItem.id,
            }
          : s
      )
    );

    fetch(`/api/gallery-submissions/${encodeURIComponent(submissionId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'approved',
        reviewedBy: reviewer,
        reviewedAt,
        publishedItemId: newItem.id,
        publishedItem: newItem,
        submissionSnapshot: target,
      }),
    }).catch(() => {});

    recordAudit(
      'GALLERY_SUBMISSION_APPROVED',
      `Approved and published submitted moment "${target.title}" from ${target.submittedBy}.`,
      submissionId
    );

    addNotification({
      title: `Gallery Moment Approved: "${target.title}"`,
      message: `${reviewer} verified and published "${target.title}" to the live gallery.`,
      type: 'match',
      category: 'gallery_update',
      entityType: 'gallery',
      targetTab: 'gallery-management',
      recipientRole: 'admin',
      targetEmail: target.submitterEmail,
      actionLink: 'gallery',
    });

    const emailValid =
      target.submitterEmail &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target.submitterEmail.trim());
    if (emailValid) {
      void dispatchAccountEmail(
        {
          to: target.submitterEmail!.trim(),
          subject: `BDS UET Narowal — Your Gallery Moment "${target.title}" Is Live!`,
          recipientName: target.submittedBy,
          roleLabel: 'Campus Gallery Contributor',
          statusTitle: 'Gallery Moment Approved & Published',
          message: `Great news! Your submitted moment "${target.title}" (${target.categoryLabel} • ${target.location}) has been verified and published to the official BDS UET Narowal gallery.`,
          reviewer,
          notes: reviewerNotes || 'Moment verified and approved for public display.',
        },
        submissionId
      ).then((emailRes) => {
        if (emailRes.sent) {
          showToast(
            'Moment Approved & Email Sent',
            `"${target.title}" is live! Email confirmation delivered to ${target.submitterEmail}.`,
            'success'
          );
        } else if (emailRes.configured) {
          showToast(
            'Moment Approved (Email Failed)',
            `"${target.title}" is live, but email to ${target.submitterEmail} failed: ${emailRes.error || 'delivery error'}.`,
            'warning'
          );
        } else {
          showToast(
            'Moment Approved (Email Not Sent)',
            `"${target.title}" is live! ${getEmailNotSentDetail(emailRes)}`,
            'info'
          );
        }
      });
    } else {
      showToast(
        'Moment Approved & Published',
        `"${target.title}" is live in the public gallery (no contributor email was provided).`,
        'success'
      );
    }
  };

  const rejectGallerySubmission = (submissionId: string, reason: string) => {
    if (!ensureGalleryAuthority()) return;
    const target = gallerySubmissions.find((s) => s.id === submissionId);
    if (!target) return;

    const reviewer = currentUser
      ? `${currentUser.name} (${currentRole})`
      : 'BDS Admin';
    const reviewedAt = new Date().toISOString();
    const finalReason =
      reason.trim() || 'Moment could not be verified for public gallery display.';

    setGallerySubmissions((prev) =>
      prev.map((s) =>
        s.id === submissionId
          ? {
              ...s,
              status: 'rejected',
              rejectionReason: finalReason,
              reviewedBy: reviewer,
              reviewedAt,
            }
          : s
      )
    );

    fetch(`/api/gallery-submissions/${encodeURIComponent(submissionId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'rejected',
        rejectionReason: finalReason,
        reviewedBy: reviewer,
        reviewedAt,
        submissionSnapshot: target,
      }),
    }).catch(() => {});

    recordAudit(
      'GALLERY_SUBMISSION_REJECTED',
      `Rejected submitted moment "${target.title}" from ${target.submittedBy}. Reason: ${finalReason}`,
      submissionId
    );

    addNotification({
      title: `Gallery Moment Rejected: "${target.title}"`,
      message: `${reviewer} declined "${target.title}" submitted by ${target.submittedBy}. Reason: "${finalReason}".`,
      type: 'system',
      category: 'gallery_update',
      entityType: 'gallery',
      targetTab: 'gallery-management',
      recipientRole: 'admin',
      targetEmail: target.submitterEmail,
      actionLink: 'admin',
    });

    const emailValid =
      target.submitterEmail &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target.submitterEmail.trim());
    if (emailValid) {
      void dispatchAccountEmail(
        {
          to: target.submitterEmail!.trim(),
          subject: `BDS UET Narowal — Gallery Submission Review: "${target.title}"`,
          recipientName: target.submittedBy,
          roleLabel: 'Campus Gallery Contributor',
          statusTitle: 'Gallery Moment Submission Update',
          message: `Thank you for sharing "${target.title}" with Blood Donors Society (BDS), UET Narowal. After review by our editorial team, this photo was not approved for gallery publication.`,
          reviewer,
          notes: finalReason,
        },
        submissionId
      ).then((emailRes) => {
        if (emailRes.sent) {
          showToast(
            'Moment Rejected & Email Sent',
            `Rejection feedback emailed to ${target.submitterEmail}.`,
            'info'
          );
        } else if (emailRes.configured) {
          showToast(
            'Moment Rejected (Email Failed)',
            `Moment rejected, but email to ${target.submitterEmail} failed: ${emailRes.error || 'delivery error'}.`,
            'warning'
          );
        } else {
          showToast(
            'Moment Rejected (Email Not Sent)',
            `Moment rejected. ${getEmailNotSentDetail(emailRes)}`,
            'info'
          );
        }
      });
    } else {
      showToast(
        'Moment Rejected',
        `"${target.title}" has been declined (no contributor email was provided).`,
        'info'
      );
    }
  };

  const addGalleryItem = (
    itemData: Omit<GalleryItem, 'id'>,
    options?: { priorityPosition?: number }
  ): GalleryItem | null => {
    if (!ensureGalleryAuthority()) return null;
    const newItem: GalleryItem = {
      ...itemData,
      id: `gal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    };
    const requestedPos =
      currentRole === 'admin' &&
      typeof options?.priorityPosition === 'number' &&
      options.priorityPosition >= 1
        ? options.priorityPosition - 1
        : 0;
    setGalleryItems((prev) => {
      const insertAt = Math.max(0, Math.min(prev.length, requestedPos));
      const next = [...prev];
      next.splice(insertAt, 0, newItem);
      return next;
    });
    recordAudit('GALLERY_PHOTO_ADDED', `Added gallery photo "${newItem.title}" (${newItem.categoryLabel}).`, newItem.id);
    addNotification({
      title: `Gallery Photo Added: ${newItem.title}`,
      message: `${currentUser?.name || 'Authorized Officer'} added a new photo in "${newItem.categoryLabel}".`,
      type: 'system',
      category: 'gallery_update',
      entityType: 'gallery',
      targetTab: 'gallery-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });
    showToast('Photo Added to Gallery', `"${newItem.title}" is now live in the public gallery.`, 'success');
    return newItem;
  };

  const updateGalleryItem = (itemId: string, updates: Partial<GalleryItem>) => {
    if (!ensureGalleryAuthority()) return;
    const existing = galleryItems.find((g) => g.id === itemId);
    if (!existing) return;
    const updatedTitle = updates.title || existing.title;
    setGalleryItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, ...updates } : item))
    );
    recordAudit('GALLERY_PHOTO_UPDATED', `Updated/replaced gallery photo "${updatedTitle}".`, itemId);
    addNotification({
      title: `Gallery Photo Updated: ${updatedTitle}`,
      message: `${currentUser?.name || 'Authorized Officer'} edited or replaced "${updatedTitle}".`,
      type: 'system',
      category: 'gallery_update',
      entityType: 'gallery',
      targetTab: 'gallery-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });
    showToast('Gallery Photo Updated', `"${updatedTitle}" has been updated across the site.`, 'success');
  };

  const deleteGalleryItem = (itemId: string) => {
    if (!ensureGalleryAuthority()) return;
    const existing = galleryItems.find((g) => g.id === itemId);
    setGalleryItems((prev) => prev.filter((item) => item.id !== itemId));
    recordAudit('GALLERY_PHOTO_DELETED', `Deleted gallery photo "${existing?.title || itemId}".`, itemId);
    addNotification({
      title: `Gallery Photo Removed: ${existing?.title || itemId}`,
      message: `${currentUser?.name || 'Authorized Officer'} removed a photo from the gallery.`,
      type: 'system',
      category: 'gallery_update',
      entityType: 'gallery',
      targetTab: 'gallery-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });
    showToast('Photo Deleted', 'The photo has been removed from the gallery.', 'info');
  };

  const moveGalleryItem = (itemId: string, target: 'up' | 'down' | number) => {
    if (currentRole !== 'admin') {
      showToast(
        'Admin Authority Required',
        'Only Executive Administrators can change the display priority of Gallery photos.',
        'warning'
      );
      return;
    }
    const currentIndex = galleryItems.findIndex((g) => g.id === itemId);
    if (currentIndex === -1) return;

    const targetIndex =
      target === 'up'
        ? currentIndex - 1
        : target === 'down'
        ? currentIndex + 1
        : target;

    if (
      targetIndex < 0 ||
      targetIndex >= galleryItems.length ||
      targetIndex === currentIndex
    ) {
      return;
    }

    const next = [...galleryItems];
    const [moved] = next.splice(currentIndex, 1);
    next.splice(targetIndex, 0, moved);
    setGalleryItems(next);

    recordAudit(
      'GALLERY_ITEM_REORDERED',
      `Moved gallery photo "${moved.title}" from priority #${currentIndex + 1} to #${targetIndex + 1}.`,
      itemId
    );
    showToast(
      'Photo Priority Updated',
      `"${moved.title}" moved to position #${targetIndex + 1}.`,
      'success'
    );
  };

  const addGalleryAlbum = (
    albumData: Omit<GalleryAlbum, 'id'>,
    options?: { priorityPosition?: number }
  ): GalleryAlbum | null => {
    if (!ensureGalleryAuthority()) return null;
    const newAlbum = syncAlbumPreviewFields({
      ...albumData,
      id: `album-${Date.now().toString(36)}`,
    });
    const requestedPos =
      currentRole === 'admin' &&
      typeof options?.priorityPosition === 'number' &&
      options.priorityPosition >= 1
        ? options.priorityPosition - 1
        : 0;
    setGalleryAlbums((prev) => {
      const insertAt = Math.max(0, Math.min(prev.length, requestedPos));
      const next = [...prev];
      next.splice(insertAt, 0, newAlbum);
      return next;
    });
    recordAudit('GALLERY_ALBUM_ADDED', `Created gallery story album "${newAlbum.title}".`, newAlbum.id);
    addNotification({
      title: `New Story Album: ${newAlbum.title}`,
      message: `${currentUser?.name || 'Authorized Officer'} published a new gallery story stack (${newAlbum.allImages.length} photo(s)).`,
      type: 'system',
      category: 'gallery_update',
      entityType: 'gallery',
      targetTab: 'gallery-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });
    showToast('Story Album Created', `"${newAlbum.title}" is now visible in Our Gallery.`, 'success');
    return newAlbum;
  };

  const updateGalleryAlbum = (albumId: string, updates: Partial<GalleryAlbum>) => {
    if (!ensureGalleryAuthority()) return;
    const existing = galleryAlbums.find((a) => a.id === albumId);
    if (!existing) return;
    setGalleryAlbums((prev) =>
      prev.map((album) =>
        album.id === albumId ? syncAlbumPreviewFields({ ...album, ...updates }) : album
      )
    );
    const updatedTitle = updates.title || existing.title;
    recordAudit('GALLERY_ALBUM_UPDATED', `Updated gallery story album "${updatedTitle}".`, albumId);
    addNotification({
      title: `Album Updated: ${updatedTitle}`,
      message: `${currentUser?.name || 'Authorized Officer'} updated gallery story stack "${updatedTitle}".`,
      type: 'system',
      category: 'gallery_update',
      entityType: 'gallery',
      targetTab: 'gallery-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });
    showToast('Album Updated', `"${updatedTitle}" details have been saved.`, 'success');
  };

  const deleteGalleryAlbum = (albumId: string) => {
    if (!ensureGalleryAuthority()) return;
    const existing = galleryAlbums.find((a) => a.id === albumId);
    setGalleryAlbums((prev) => prev.filter((album) => album.id !== albumId));
    recordAudit('GALLERY_ALBUM_DELETED', `Deleted gallery album "${existing?.title || albumId}".`, albumId);
    addNotification({
      title: `Album Deleted: ${existing?.title || albumId}`,
      message: `${currentUser?.name || 'Authorized Officer'} removed story album "${existing?.title || albumId}".`,
      type: 'system',
      category: 'gallery_update',
      entityType: 'gallery',
      targetTab: 'gallery-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });
    showToast('Album Removed', 'The story stack album has been deleted.', 'info');
  };

  const moveGalleryAlbum = (albumId: string, target: 'up' | 'down' | number) => {
    if (currentRole !== 'admin') {
      showToast(
        'Admin Authority Required',
        'Only Executive Administrators can change the display position of Story Stack Albums.',
        'warning'
      );
      return;
    }
    const currentIndex = galleryAlbums.findIndex((a) => a.id === albumId);
    if (currentIndex === -1) return;

    const targetIndex =
      target === 'up'
        ? currentIndex - 1
        : target === 'down'
        ? currentIndex + 1
        : target;

    if (
      targetIndex < 0 ||
      targetIndex >= galleryAlbums.length ||
      targetIndex === currentIndex
    ) {
      return;
    }

    const next = [...galleryAlbums];
    const [moved] = next.splice(currentIndex, 1);
    next.splice(targetIndex, 0, moved);
    setGalleryAlbums(next);

    recordAudit(
      'GALLERY_ALBUM_REORDERED',
      `Moved gallery story album "${moved.title}" from position #${currentIndex + 1} to #${targetIndex + 1}.`,
      albumId
    );
    showToast(
      'Album Position Updated',
      `"${moved.title}" moved to position #${targetIndex + 1}.`,
      'success'
    );
  };

  const addPhotoToAlbum = (
    albumId: string,
    photo: { url: string; title: string; caption: string }
  ) => {
    if (!ensureGalleryAuthority()) return;
    const existing = galleryAlbums.find((a) => a.id === albumId);
    if (!existing) return;
    setGalleryAlbums((prev) =>
      prev.map((album) =>
        album.id === albumId
          ? syncAlbumPreviewFields({
              ...album,
              allImages: [...album.allImages, photo],
            })
          : album
      )
    );
    recordAudit('GALLERY_ALBUM_PHOTO_ADDED', `Added photo "${photo.title}" to album "${existing.title}".`, albumId);
    addNotification({
      title: `Photo Added to ${existing.title}`,
      message: `${currentUser?.name || 'Authorized Officer'} added "${photo.title}" to story stack "${existing.title}".`,
      type: 'system',
      category: 'gallery_update',
      entityType: 'gallery',
      targetTab: 'gallery-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });
    showToast('Photo Added to Album', `"${photo.title}" added to "${existing.title}".`, 'success');
  };

  const replaceAlbumPhoto = (
    albumId: string,
    photoIndex: number,
    updates: Partial<{ url: string; title: string; caption: string }>
  ) => {
    if (!ensureGalleryAuthority()) return;
    const existing = galleryAlbums.find((a) => a.id === albumId);
    if (!existing || photoIndex < 0 || photoIndex >= existing.allImages.length) return;
    setGalleryAlbums((prev) =>
      prev.map((album) => {
        if (album.id !== albumId) return album;
        const nextImages = album.allImages.map((img, idx) =>
          idx === photoIndex ? { ...img, ...updates } : img
        );
        return syncAlbumPreviewFields({ ...album, allImages: nextImages });
      })
    );
    const photoTitle = updates.title || existing.allImages[photoIndex]?.title || `Photo #${photoIndex + 1}`;
    recordAudit('GALLERY_ALBUM_PHOTO_REPLACED', `Replaced/edited photo "${photoTitle}" in album "${existing.title}".`, albumId);
    addNotification({
      title: `Album Photo Updated: ${photoTitle}`,
      message: `${currentUser?.name || 'Authorized Officer'} replaced/edited a photo inside "${existing.title}".`,
      type: 'system',
      category: 'gallery_update',
      entityType: 'gallery',
      targetTab: 'gallery-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });
    showToast('Album Photo Updated', `"${photoTitle}" in "${existing.title}" has been updated.`, 'success');
  };

  const moveAlbumPhoto = (albumId: string, photoIndex: number, targetIndex: number) => {
    if (currentRole !== 'admin') {
      showToast(
        'Admin Authority Required',
        'Only Executive Administrators can reorder photos inside Story Stack Albums.',
        'warning'
      );
      return;
    }
    const existing = galleryAlbums.find((a) => a.id === albumId);
    if (
      !existing ||
      photoIndex < 0 ||
      photoIndex >= existing.allImages.length ||
      targetIndex < 0 ||
      targetIndex >= existing.allImages.length ||
      photoIndex === targetIndex
    ) {
      return;
    }
    const movedPhoto = existing.allImages[photoIndex];
    setGalleryAlbums((prev) =>
      prev.map((album) => {
        if (album.id !== albumId) return album;
        const nextImages = [...album.allImages];
        const [item] = nextImages.splice(photoIndex, 1);
        nextImages.splice(targetIndex, 0, item);
        return syncAlbumPreviewFields({ ...album, allImages: nextImages });
      })
    );
    recordAudit(
      'GALLERY_ALBUM_PHOTO_REORDERED',
      `Moved photo "${movedPhoto?.title || `#${photoIndex + 1}`}" in album "${existing.title}" to position #${targetIndex + 1}.`,
      albumId
    );
    showToast(
      targetIndex === 0 ? 'Album Cover Updated' : 'Album Photo Position Updated',
      `"${movedPhoto?.title || `Photo #${photoIndex + 1}`}" moved to position #${targetIndex + 1}${targetIndex === 0 ? ' (Cover)' : ''}.`,
      'success'
    );
  };

  const deleteAlbumPhoto = (albumId: string, photoIndex: number) => {
    if (!ensureGalleryAuthority()) return;
    const existing = galleryAlbums.find((a) => a.id === albumId);
    if (!existing) return;
    if (existing.allImages.length <= 1) {
      showToast(
        'Cannot Remove Last Photo',
        'Every album must keep at least 1 photo. Replace it or delete the album instead.',
        'warning'
      );
      return;
    }
    const removedTitle = existing.allImages[photoIndex]?.title || `Photo #${photoIndex + 1}`;
    setGalleryAlbums((prev) =>
      prev.map((album) => {
        if (album.id !== albumId) return album;
        const nextImages = album.allImages.filter((_, idx) => idx !== photoIndex);
        return syncAlbumPreviewFields({ ...album, allImages: nextImages });
      })
    );
    recordAudit('GALLERY_ALBUM_PHOTO_DELETED', `Deleted photo "${removedTitle}" from album "${existing.title}".`, albumId);
    addNotification({
      title: `Photo Removed from ${existing.title}`,
      message: `${currentUser?.name || 'Authorized Officer'} deleted "${removedTitle}" from "${existing.title}".`,
      type: 'system',
      category: 'gallery_update',
      entityType: 'gallery',
      targetTab: 'gallery-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });
    showToast('Photo Removed from Album', `"${removedTitle}" was removed from "${existing.title}".`, 'info');
  };

  const resetGalleryToDefaults = () => {
    if (!ensureGalleryAuthority()) return;
    setGalleryItems(GALLERY_ITEMS);
    setGalleryAlbums(GALLERY_ALBUMS);
    recordAudit('GALLERY_RESET_DEFAULTS', 'Restored default BDS UET Narowal gallery photos and story albums.');
    addNotification({
      title: 'Gallery Restored to Defaults',
      message: `${currentUser?.name || 'Authorized Officer'} restored default BDS gallery photos and story albums.`,
      type: 'system',
      category: 'gallery_update',
      entityType: 'gallery',
      targetTab: 'gallery-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });
    showToast('Gallery Restored', 'Default society photos and story albums restored.', 'info');
  };

  // ========================================================
  // PUBLIC CORE TEAM MANAGEMENT (ADMIN CONSOLE ONLY)
  // ========================================================
  const ensureCoreTeamAuthority = (): boolean => {
    if (currentRole !== 'admin') {
      showToast(
        'Admin Authority Required',
        'Only Executive Administrators can modify the public Core Team roster and portraits.',
        'warning'
      );
      return false;
    }
    return true;
  };

  const broadcastCoreTeamSnapshot = (nextMembers: CoreTeamMember[]) => {
    fetch('/api/core-team', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ members: nextMembers, updatedAt: new Date().toISOString() }),
    }).catch(() => {});
  };

  const addCoreTeamMember = (memberData: Omit<CoreTeamMember, 'id'>): CoreTeamMember | null => {
    if (!ensureCoreTeamAuthority()) return null;
    const slugBase = memberData.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const newMember: CoreTeamMember = {
      ...memberData,
      id: `${slugBase || 'member'}-${Date.now().toString(36)}`,
      doodleType: memberData.doodleType || 'rays',
      haloColor: memberData.haloColor || 'bg-red-200/80',
    };
    const nextMembers = [...coreTeamMembers, newMember];
    setCoreTeamMembers(nextMembers);
    broadcastCoreTeamSnapshot(nextMembers);
    recordAudit(
      'CORE_TEAM_MEMBER_ADDED',
      `Added "${newMember.name}" (${newMember.role}) to public Core Team (${newMember.section}).`,
      newMember.id
    );
    addNotification({
      title: `Core Team Member Added: ${newMember.name}`,
      message: `${currentUser?.name || 'Administrator'} added ${newMember.name} (${newMember.role}) to the public Team page.`,
      type: 'system',
      category: 'team_verification',
      entityType: 'team',
      targetTab: 'team-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });
    showToast('Core Team Member Added', `${newMember.name} is now live on the Team page.`, 'success');
    return newMember;
  };

  const updateCoreTeamMember = (memberId: string, updates: Partial<CoreTeamMember>) => {
    if (!ensureCoreTeamAuthority()) return;
    const existing = coreTeamMembers.find((m) => m.id === memberId);
    if (!existing) return;
    const nextName = updates.name || existing.name;
    const nextMembers = coreTeamMembers.map((m) => (m.id === memberId ? { ...m, ...updates } : m));
    setCoreTeamMembers(nextMembers);
    broadcastCoreTeamSnapshot(nextMembers);
    recordAudit(
      'CORE_TEAM_MEMBER_UPDATED',
      `Updated Core Team profile/portrait for "${nextName}".`,
      memberId
    );
    addNotification({
      title: `Core Team Updated: ${nextName}`,
      message: `${currentUser?.name || 'Administrator'} updated profile details or portrait for ${nextName}.`,
      type: 'system',
      category: 'team_verification',
      entityType: 'team',
      targetTab: 'team-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });
    showToast('Core Team Updated', `${nextName}'s Team page card and photo have been saved.`, 'success');
  };

  const deleteCoreTeamMember = (memberId: string) => {
    if (!ensureCoreTeamAuthority()) return;
    const existing = coreTeamMembers.find((m) => m.id === memberId);
    if (!existing) return;
    const nextMembers = coreTeamMembers.filter((m) => m.id !== memberId);
    setCoreTeamMembers(nextMembers);
    broadcastCoreTeamSnapshot(nextMembers);
    recordAudit(
      'CORE_TEAM_MEMBER_DELETED',
      `Removed "${existing.name}" (${existing.role}) from the public Core Team.`,
      memberId
    );
    showToast('Member Removed', `${existing.name} was removed from the public Team page.`, 'info');
  };

  const resetCoreTeamToDefaults = () => {
    if (!ensureCoreTeamAuthority()) return;
    setCoreTeamMembers(INITIAL_CORE_TEAM_MEMBERS);
    broadcastCoreTeamSnapshot(INITIAL_CORE_TEAM_MEMBERS);
    recordAudit(
      'CORE_TEAM_RESET_DEFAULTS',
      'Restored default BDS UET Narowal Executive Leadership, Core Team, and Secretariat roster.'
    );
    showToast('Core Team Restored', 'Default leadership & core team roster restored.', 'info');
  };

  const updateSiteContact = async (updates: Partial<SiteContactSettings>): Promise<void> => {
    const nextContact: SiteContactSettings = {
      ...siteContact,
      ...(updates.officialEmail !== undefined
        ? { officialEmail: updates.officialEmail.trim() || DEFAULT_SITE_CONTACT.officialEmail }
        : {}),
      ...(updates.primaryPhone !== undefined
        ? { primaryPhone: updates.primaryPhone.trim() || DEFAULT_SITE_CONTACT.primaryPhone }
        : {}),
      ...(updates.secondaryPhone !== undefined ? { secondaryPhone: updates.secondaryPhone.trim() } : {}),
      ...(updates.tertiaryPhone !== undefined ? { tertiaryPhone: updates.tertiaryPhone.trim() } : {}),
      ...(updates.campusLocation !== undefined
        ? { campusLocation: updates.campusLocation.trim() || DEFAULT_SITE_CONTACT.campusLocation }
        : {}),
      updatedAt: new Date().toISOString(),
      updatedBy: currentUser?.name || 'BDS Admin',
    };

    setSiteContact(nextContact);
    try {
      localStorage.setItem(STORAGE_KEYS.SITE_CONTACT, JSON.stringify(nextContact));
    } catch {
      // ignore storage error
    }

    try {
      await fetch('/api/site-contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextContact),
      });
    } catch {
      // non-blocking network fallback
    }

    recordAudit(
      'SITE_CONTACT_UPDATED',
      `Updated public website contact details (Email: ${nextContact.officialEmail}, Primary Hotline: ${nextContact.primaryPhone}).`
    );
    showToast(
      'Website Contact Updated Live',
      `Email (${nextContact.officialEmail}) & hotline (${nextContact.primaryPhone}) are now live across the website.`,
      'success'
    );
  };

  const resetSiteContactToDefaults = async (): Promise<void> => {
    await updateSiteContact({
      officialEmail: DEFAULT_SITE_CONTACT.officialEmail,
      primaryPhone: DEFAULT_SITE_CONTACT.primaryPhone,
      secondaryPhone: DEFAULT_SITE_CONTACT.secondaryPhone,
      tertiaryPhone: DEFAULT_SITE_CONTACT.tertiaryPhone,
      campusLocation: DEFAULT_SITE_CONTACT.campusLocation,
    });
  };

  const updateCurrentUserProfile = async (
    updates: Partial<User> & {
      syncToSiteContact?: boolean;
      secondaryPhone?: string;
      tertiaryPhone?: string;
    }
  ): Promise<void> => {
    const { syncToSiteContact, secondaryPhone, tertiaryPhone, ...userUpdates } = updates;
    const prevUser = currentUser;
    const nextEmail = userUpdates.email ? userUpdates.email.trim().toLowerCase() : prevUser?.email || '';
    const nextPhone = userUpdates.phone ? userUpdates.phone.trim() : prevUser?.phone || '';
    const nextName = userUpdates.name ? userUpdates.name.trim() : prevUser?.name || '';

    const mergedUser: User | null = prevUser
      ? {
          ...prevUser,
          ...userUpdates,
          name: nextName || prevUser.name,
          email: nextEmail || prevUser.email,
          phone: nextPhone || prevUser.phone,
        }
      : null;

    if (mergedUser) {
      setCurrentUser(mergedUser);

      if (mergedUser.role === 'admin' || currentRole === 'admin') {
        const matchedAdmin =
          admins.find(
            (a) =>
              a.id === mergedUser.id ||
              (prevUser?.email && a.email.toLowerCase() === prevUser.email.toLowerCase())
          ) || admins[0];
        if (matchedAdmin) {
          const updatedAdmin: User = {
            ...matchedAdmin,
            name: mergedUser.name,
            email: mergedUser.email,
            phone: mergedUser.phone,
            campus: mergedUser.campus || matchedAdmin.campus,
            department: mergedUser.department || matchedAdmin.department,
            city: mergedUser.city || matchedAdmin.city,
            altPhone: mergedUser.altPhone || matchedAdmin.altPhone,
            socialLink: mergedUser.socialLink || matchedAdmin.socialLink,
            station: mergedUser.station || matchedAdmin.station,
          };
          setAdmins((prev) => prev.map((a) => (a.id === matchedAdmin.id ? updatedAdmin : a)));
          await SupabaseDataService.upsertAdminUser(updatedAdmin);
        }
      } else if (mergedUser.role === 'coordinator' || currentRole === 'coordinator') {
        const matchedTeam = teamAccounts.find(
          (t) =>
            t.id === mergedUser.id ||
            (prevUser?.email && t.email.toLowerCase() === prevUser.email.toLowerCase())
        );
        if (matchedTeam) {
          const updatedTeam: User = {
            ...matchedTeam,
            name: mergedUser.name,
            email: mergedUser.email,
            phone: mergedUser.phone,
            campus: mergedUser.campus || matchedTeam.campus,
            department: mergedUser.department || matchedTeam.department,
            city: mergedUser.city || matchedTeam.city,
            altPhone: mergedUser.altPhone || matchedTeam.altPhone,
            socialLink: mergedUser.socialLink || matchedTeam.socialLink,
            station: mergedUser.station || matchedTeam.station,
          };
          setTeamAccounts((prev) => prev.map((t) => (t.id === matchedTeam.id ? updatedTeam : t)));
          await SupabaseDataService.upsertTeamUser(updatedTeam);
        }
      }
    }

    if (syncToSiteContact) {
      await updateSiteContact({
        ...(nextEmail ? { officialEmail: nextEmail } : {}),
        ...(nextPhone ? { primaryPhone: nextPhone } : {}),
        ...(secondaryPhone !== undefined
          ? { secondaryPhone }
          : userUpdates.altPhone !== undefined
          ? { secondaryPhone: userUpdates.altPhone }
          : {}),
        ...(tertiaryPhone !== undefined ? { tertiaryPhone } : {}),
      });
    } else {
      recordAudit(
        'PROFILE_UPDATED',
        `Updated portal profile details (${nextName || 'Coordinator'} • ${nextEmail} • ${nextPhone}).`
      );
      showToast(
        'Profile Updated',
        `Profile details saved for ${nextName || 'your account'} (${nextEmail}).`,
        'success'
      );
    }
  };

  // Get compatible donors for a blood request
  const getCompatibleDonorsForRequest = (req: BloodRequest): Donor[] => {
    const compat = COMPATIBILITY_DATA[req.bloodGroup];
    if (!compat) return [];

    const allowedGroups = compat.canReceiveFrom;
    return donors.filter((d) => {
      const isGroupMatch = allowedGroups.includes(d.bloodGroup);
      const isAvailable = d.availabilityStatus === 'Available';
      return isGroupMatch && isAvailable;
    });
  };

  // Calculated overall statistics
  const stats = useMemo(() => {
    const totalDonors = donors.length;
    const activeRequests = requests.filter(
      (r) => r.status === 'Submitted' || r.status === 'Under Review' || r.status === 'Donor Search Active'
    ).length;
    const completedDonations = requests.filter((r) => r.status === 'Completed').length;
    const upcomingCampaigns = campaigns.filter((c) => !isCampaignPast(c)).length;
    const criticalRequestsCount = requests.filter((r) => r.urgency === 'Critical' && r.status !== 'Completed').length;
    const verifiedDonorsCount = donors.filter((d) => d.verificationStatus === 'Verified').length;

    return {
      totalDonors,
      activeRequests,
      completedDonations,
      upcomingCampaigns,
      criticalRequestsCount,
      verifiedDonorsCount,
    };
  }, [donors, requests, campaigns]);

  return (
    <AppContext.Provider
      value={{
        currentUser,
        currentRole,
        currentPage,
        selectedRequestId,
        selectedCampaignSlug,
        selectedArticleSlug,
        donors,
        requests,
        campaigns,
        campaignRegistrations,
        volunteers,
        articles,
        stories,
        faqs,
        notifications: visibleNotifications,
        auditLogs,
        contactMessages,
        emergencyAlerts,
        toasts,
        unreadNotificationCount,
        supabaseStatus,
        donationRecords,
        navigate,
        switchUserRole,
        setCurrentUser,
        logout,
        showToast,
        dismissToast,
        refreshFromSupabase,
        loginWithSupabase,
        registerWithSupabase,
        requestPasswordReset,
        completePasswordReset,
        submitContactMessage,
        updateContactMessageStatus,
        deleteContactMessage,
        addBloodRequest,
        updateRequestStatus,
        assignCoordinator,
        matchDonorsToRequest,
        confirmDonation,
        addDonor,
        updateDonorAvailability,
        updateDonorProfile,
        addDonationRecord,
        logDonationForDonor,
        toggleDonorAvailability,
        toggleDonorEmergency,
        verifyDonor,
        requestDonorAdditionalInfo,
        toggleDonorAccountStatus,
        requestDonorEmailVerification,
        confirmDonorEmailVerification,
        deleteDonor,
        registerForCampaign,
        createCampaign,
        updateCampaign,
        deleteCampaign,
        applyAsVolunteer,
        updateVolunteerStatus,
        approveVolunteer,
        rejectVolunteer,
        submitArticle,
        updateArticle,
        approveArticle,
        rejectArticle,
        deleteArticle,
        moveArticle,
        admins,
        addAdmin,
        updateAdmin,
        removeAdmin,
        donorAccounts,
        teamAccounts,
        verifyTeamAccount,
        toggleTeamAccountStatus,
        deleteTeamAccount,
        galleryItems,
        galleryAlbums,
        gallerySubmissions,
        submitGalleryMoment,
        approveGallerySubmission,
        rejectGallerySubmission,
        addGalleryItem,
        updateGalleryItem,
        deleteGalleryItem,
        moveGalleryItem,
        addGalleryAlbum,
        updateGalleryAlbum,
        deleteGalleryAlbum,
        moveGalleryAlbum,
        addPhotoToAlbum,
        replaceAlbumPhoto,
        moveAlbumPhoto,
        deleteAlbumPhoto,
        resetGalleryToDefaults,
        coreTeamMembers,
        addCoreTeamMember,
        updateCoreTeamMember,
        deleteCoreTeamMember,
        resetCoreTeamToDefaults,
        siteContact,
        updateSiteContact,
        resetSiteContactToDefaults,
        updateCurrentUserProfile,
        markNotificationRead,
        markAllNotificationsRead,
        addNotification,
        getCompatibleDonorsForRequest,
        stats,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
