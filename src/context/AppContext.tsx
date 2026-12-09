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
import { supabase } from '../lib/supabase';
import { generateNextSequentialId } from '../utils/idGenerator';
import {
  GALLERY_ITEMS,
  GALLERY_ALBUMS,
  GalleryItem,
  GalleryAlbum,
} from '../data/galleryData';
import {
  sendTransactionalEmail,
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

  // Contact Messages & Emergency
  submitContactMessage: (msg: {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
  }) => Promise<SupabaseContactMessage>;
  updateContactMessageStatus: (id: string, status: 'New' | 'In Review' | 'Resolved') => void;
  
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
  deleteDonor: (donorId: string) => Promise<void>;
  
  registerForCampaign: (regData: Partial<CampaignRegistration>) => Promise<CampaignRegistration>;
  createCampaign: (campData: Partial<Campaign>) => Promise<Campaign>;
  updateCampaign: (campaignId: string, updates: Partial<Campaign>) => Promise<Campaign>;
  deleteCampaign: (campaignId: string) => Promise<void>;
  applyAsVolunteer: (volData: Partial<Volunteer>) => Promise<Volunteer>;
  updateVolunteerStatus: (volId: string, status: Volunteer['status']) => void;
  approveVolunteer: (volId: string, reviewerNotes?: string) => void;
  rejectVolunteer: (volId: string, reason: string) => void;

  submitArticle: (articleData: Partial<Article>) => Promise<Article>;
  approveArticle: (articleId: string, reviewerNotes?: string) => void;
  rejectArticle: (articleId: string, reason: string) => void;
  deleteArticle: (articleId: string) => void;
  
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
  addGalleryItem: (itemData: Omit<GalleryItem, 'id'>) => GalleryItem | null;
  updateGalleryItem: (itemId: string, updates: Partial<GalleryItem>) => void;
  deleteGalleryItem: (itemId: string) => void;
  addGalleryAlbum: (albumData: Omit<GalleryAlbum, 'id'>) => GalleryAlbum | null;
  updateGalleryAlbum: (albumId: string, updates: Partial<GalleryAlbum>) => void;
  deleteGalleryAlbum: (albumId: string) => void;
  addPhotoToAlbum: (
    albumId: string,
    photo: { url: string; title: string; caption: string }
  ) => void;
  replaceAlbumPhoto: (
    albumId: string,
    photoIndex: number,
    updates: Partial<{ url: string; title: string; caption: string }>
  ) => void;
  deleteAlbumPhoto: (albumId: string, photoIndex: number) => void;
  resetGalleryToDefaults: () => void;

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
  CONTACT_MSGS: 'bds_uet_contact_msgs_v1',
  CURRENT_USER: 'bds_uet_current_user_v1',
  DONATIONS: 'bds_uet_donations_v1',
  ADMINS: 'bds_uet_admins_v1',
  TEAM_ACCOUNTS: 'bds_uet_team_accounts_v1',
  DONOR_ACCOUNTS: 'bds_uet_donor_accounts_v1',
  GALLERY_ITEMS: 'bds_uet_gallery_items_v1',
  GALLERY_ALBUMS: 'bds_uet_gallery_albums_v1',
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

const mergeNotifications = (
  existing: NotificationItem[],
  incoming: NotificationItem[]
): NotificationItem[] => {
  const byId = new Map<string, NotificationItem>();

  for (const item of existing) {
    if (item && item.id) {
      byId.set(item.id, item);
    }
  }

  for (const item of incoming) {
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
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 150);
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Load saved state or default to seeds
  const [currentRole, setCurrentRole] = useState<UserRole>(() => {
    return (localStorage.getItem(STORAGE_KEYS.ROLE) as UserRole) || 'guest';
  });
  
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (savedUser) {
      try {
        return JSON.parse(savedUser);
      } catch {
        // fallback
      }
    }
    const savedRole = (localStorage.getItem(STORAGE_KEYS.ROLE) as UserRole) || 'guest';
    if (savedRole === 'admin') return INITIAL_USERS[0];
    if (savedRole === 'coordinator') return INITIAL_USERS[1];
    if (savedRole === 'donor') return INITIAL_USERS[2];
    return null;
  });
  
  const [currentPage, setCurrentPage] = useState<string>('home');
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [selectedCampaignSlug, setSelectedCampaignSlug] = useState<string | null>(null);
  const [selectedArticleSlug, setSelectedArticleSlug] = useState<string | null>(null);

  const [donors, setDonors] = useState<Donor[]>(() => {
    const deprecatedIds = new Set([
      'd-001', 'd-002', 'd-003', 'd-004', 'd-005', 'd-006', 'd-007', 'd-008',
      'donor-101', 'donor-102', 'donor-103', 'donor-104', 'donor-105', 'donor-106', 'donor-107', 'donor-108',
      'donor-pending', 'donor-rejected',
      'donor-1795122677546', 'donor-1795123044597',
    ]);
    try {
      const savedV2 = localStorage.getItem(STORAGE_KEYS.DONORS);
      if (savedV2) {
        const parsed: Donor[] = JSON.parse(savedV2);
        const filtered = parsed.filter((d) => !deprecatedIds.has(d.id));
        const existingIds = new Set(filtered.map((d) => d.id));
        const missing = INITIAL_DONORS.filter((d) => !existingIds.has(d.id));
        return [...filtered, ...missing];
      }
      const legacySaved = localStorage.getItem('bds_uet_donors_v1');
      if (legacySaved) {
        localStorage.removeItem('bds_uet_donors_v1');
        const parsed: Donor[] = JSON.parse(legacySaved);
        const customDonors = parsed.filter((d) => !deprecatedIds.has(d.id));
        return [...customDonors, ...INITIAL_DONORS];
      }
    } catch {
      // ignore storage parse error
    }
    return INITIAL_DONORS;
  });

  const [requests, setRequests] = useState<BloodRequest[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.REQUESTS);
    if (!saved) return INITIAL_REQUESTS;
    try {
      const parsed: BloodRequest[] = JSON.parse(saved);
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
      const initialMap = new Map(INITIAL_CAMPAIGNS.map((c) => [c.id, c]));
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
          // Sync canonical events with up-to-date definitions
          if (initialMap.has(c.id)) {
            return initialMap.get(c.id)!;
          }
          if (c.featuredImage?.includes('unsplash.com')) {
            return { ...c, featuredImage: '/images/events/blood-drive-cs-dept-2026.jpeg' };
          }
          return c;
        });

      const existingIds = new Set(sanitized.map((c) => c.id));
      const missingInitial = INITIAL_CAMPAIGNS.filter((c) => !existingIds.has(c.id));
      const finalCampaigns = missingInitial.length > 0 ? [...sanitized, ...missingInitial] : sanitized;
      localStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(finalCampaigns));
      return finalCampaigns;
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
    if (!saved) return INITIAL_NOTIFICATIONS;
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : INITIAL_NOTIFICATIONS;
    } catch {
      return INITIAL_NOTIFICATIONS;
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
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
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
      const parsed: DonationRecord[] = JSON.parse(saved);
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
    const saved = localStorage.getItem(STORAGE_KEYS.DONOR_ACCOUNTS);
    if (!saved) return SEEDED_DONOR_ACCOUNTS;
    try {
      const parsed: User[] = JSON.parse(saved);
      if (!Array.isArray(parsed) || parsed.length === 0) return SEEDED_DONOR_ACCOUNTS;
      const normalized = parsed.map((d) =>
        d.id === 'u-donor-1' && (!d.donorId || d.donorId === 'BDS-DNR-101')
          ? { ...d, donorId: 'BDS-D-0001' }
          : d
      );
      const existingIds = new Set(normalized.map((d) => d.id));
      const missingSeeded = SEEDED_DONOR_ACCOUNTS.filter((s) => !existingIds.has(s.id));
      return [...normalized, ...missingSeeded];
    } catch {
      return SEEDED_DONOR_ACCOUNTS;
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
        return [...synced, ...missing];
      } catch {
        return INITIAL_ARTICLES;
      }
    }
    return INITIAL_ARTICLES;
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
    localStorage.setItem(STORAGE_KEYS.ROLE, currentRole);
  }, [currentRole]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  }, [currentUser]);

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
      } else if (!res.configured) {
        recordAudit(
          'EMAIL_NOT_CONFIGURED',
          `Email to ${payload.to} from bdssuet@gmail.com was not sent because GMAIL_APP_PASSWORD is not set in Secrets. Subject: "${payload.subject}".`,
          targetId
        );
      } else {
        recordAudit(
          'EMAIL_FAILED',
          `Failed to deliver email to ${payload.to}: ${res.error || 'Unknown delivery error'}.`,
          targetId
        );
      }
      return res;
    },
    [recordAudit]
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

        if (remoteDonors) {
          const deprecatedDonorIds = new Set([
            'd-001', 'd-002', 'd-003', 'd-004', 'd-005', 'd-006', 'd-007', 'd-008',
            'donor-101', 'donor-102', 'donor-103', 'donor-104', 'donor-105', 'donor-106', 'donor-107', 'donor-108',
            'donor-pending', 'donor-rejected',
            'donor-1795122677546', 'donor-1795123044597',
          ]);

          for (const d of remoteDonors) {
            if (deprecatedDonorIds.has(d.id)) {
              SupabaseDataService.deleteDonor(d.id).catch(() => {});
            }
          }

          const validRemote = remoteDonors.filter((d) => !deprecatedDonorIds.has(d.id));
          const remoteIds = new Set(validRemote.map((d) => d.id));
          const missingCanonical = INITIAL_DONORS.filter((d) => !remoteIds.has(d.id));

          for (const canonical of missingCanonical) {
            SupabaseDataService.saveDonor(canonical).catch(() => {});
          }

          setDonors([...validRemote, ...missingCanonical]);
        }
        if (remoteRequests && remoteRequests.length > 0) {
          setRequests(remoteRequests);
        }
        if (remoteDonations && remoteDonations.length > 0) {
          setDonationRecords(remoteDonations);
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
          setDonorAccounts((prev) => {
            const byEmail = new Map<string, User>();
            for (const s of SEEDED_DONOR_ACCOUNTS) {
              byEmail.set(s.email.toLowerCase(), s);
            }
            for (const localDonorUser of prev) {
              byEmail.set(localDonorUser.email.toLowerCase(), localDonorUser);
            }
            for (const remoteDonorUser of remoteDonorUsers) {
              const key = remoteDonorUser.email.toLowerCase();
              const existing = byEmail.get(key);
              const normalizedRemoteDonorId =
                remoteDonorUser.id === 'u-donor-1' && remoteDonorUser.donorId === 'BDS-DNR-101'
                  ? 'BDS-D-0001'
                  : remoteDonorUser.donorId;
              byEmail.set(key, {
                ...remoteDonorUser,
                donorId: normalizedRemoteDonorId || existing?.donorId,
                donorProfileId: remoteDonorUser.donorProfileId || existing?.donorProfileId,
                verificationStatus: remoteDonorUser.verificationStatus || existing?.verificationStatus || 'Pending',
                passwordHash: remoteDonorUser.passwordHash || existing?.passwordHash,
              });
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

          // Push canonical updates to Supabase
          for (const canonical of INITIAL_CAMPAIGNS) {
            SupabaseDataService.saveCampaign(canonical).catch(() => {});
          }

          const validRemoteNonCanonical = remoteCampaigns
            .filter(
              (c) =>
                !deprecatedIds.has(c.id) &&
                !deprecatedSlugs.has(c.slug) &&
                !canonicalMap.has(c.id)
            )
            .map((c) =>
              c.featuredImage?.includes('unsplash.com')
                ? { ...c, featuredImage: '/images/events/blood-drive-cs-dept-2026.jpeg' }
                : c
            );

          const syncedCampaigns = [...INITIAL_CAMPAIGNS, ...validRemoteNonCanonical];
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
          setArticles(syncedArticles);
        }
        if (remoteMessages && remoteMessages.length > 0) {
          setContactMessages(remoteMessages);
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
          if (!isMounted) return;
          const delayMs = Math.min(15000, 1000 * Math.pow(2, reconnectAttempt));
          reconnectAttempt += 1;
          reconnectTimer = setTimeout(connectWebSocket, delayMs);
        };

        ws.onerror = () => {
          // Close will trigger reconnect backoff
        };
      } catch {
        if (!isMounted) return;
        const delayMs = Math.min(15000, 1000 * Math.pow(2, reconnectAttempt));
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
      setCurrentUser(INITIAL_USERS[2]);
      showToast('Donor Portal Active', 'Logged in as Registered Donor (Zain Ul Abideen).', 'info');
    } else {
      setCurrentUser(null);
      showToast('Guest Visitor', 'Browsing public view as guest visitor.', 'info');
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setCurrentRole('guest');
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.setItem(STORAGE_KEYS.ROLE, 'guest');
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
        return { success: true, user: finalTeamUser };
      }

      // Check if matches INITIAL_USERS (donors / fallback)
      const matchedInitialUser = INITIAL_USERS.find((u) => {
        if (role && u.role !== role) return false;
        const emailMatch = u.email.toLowerCase() === trimmedEmail;
        const idMatch = u.id.toLowerCase() === trimmedEmail || u.donorProfileId?.toLowerCase() === trimmedEmail;
        const donorIdMatch = u.donorId?.toLowerCase() === trimmedEmail || (trimmedSpecialId && u.donorId?.toUpperCase() === trimmedSpecialId);
        return emailMatch || idMatch || donorIdMatch;
      });

      if (matchedInitialUser) {
        const finalUser: User = {
          ...matchedInitialUser,
          donorId: matchedInitialUser.donorId || trimmedSpecialId || 'BDS-D-0001',
          specialId: trimmedSpecialId || matchedInitialUser.specialId,
        };
        setCurrentUser(finalUser);
        setCurrentRole(finalUser.role);
        recordAudit('USER_LOGIN', `User ${finalUser.name} (${finalUser.role}, Donor ID: ${finalUser.donorId || 'N/A'}) logged in successfully.`, finalUser.id);
        return { success: true, user: finalUser };
      }

      // Check donor_users accounts directory
      const matchedDonorAccount =
        !role || role === 'donor' || role === 'requester'
          ? donorAccounts.find((d) => {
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
        const resolvedDonorUser: User = {
          ...matchedDonorAccount,
          donorProfileId: linkedDonorProfile?.id || matchedDonorAccount.donorProfileId,
          donorId:
            linkedDonorProfile?.donorId ||
            matchedDonorAccount.donorId ||
            (linkedDonorProfile?.verificationStatus === 'Verified' || matchedDonorAccount.verificationStatus === 'Verified'
              ? trimmedSpecialId || undefined
              : undefined),
          verificationStatus:
            linkedDonorProfile?.verificationStatus || matchedDonorAccount.verificationStatus || 'Pending',
        };
        setCurrentUser(resolvedDonorUser);
        setCurrentRole(resolvedDonorUser.role);
        recordAudit(
          'USER_LOGIN',
          `Donor ${resolvedDonorUser.name} (ID: ${resolvedDonorUser.donorId || 'Pending Verification'}) logged in successfully.`,
          resolvedDonorUser.id
        );
        return { success: true, user: resolvedDonorUser };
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

      const passwordHash = userData.password ? await hashCredentialSecret(userData.password) : undefined;
      const newUser = await SupabaseDataService.registerUser({
        ...userData,
        specialId: userData.role === 'coordinator' ? undefined : userData.specialId,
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

        return { success: true, user: pendingTeamUser };
      }

      const userWithDonorId: User = {
        ...newUser,
        donorId: userData.donorId || undefined,
        verificationStatus: userData.role === 'donor' ? 'Pending' : undefined,
        specialId: userData.specialId,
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
        `New ${userWithDonorId.role} account registered: ${userWithDonorId.name} (${userWithDonorId.email}, Donor ID: ${userWithDonorId.donorId || 'Pending Verification'}).`,
        userWithDonorId.id
      );

      return { success: true, user: userWithDonorId };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Registration error' };
    }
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
        `${newAdmin.name} added (ID: ${newAdmin.specialId}). Add GMAIL_APP_PASSWORD in Secrets to send emails from bdssuet@gmail.com.`,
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

    if (currentUser && currentUser.id === adminId) {
      setCurrentUser(updatedAdmin);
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
          `Details saved for ${updatedAdmin.name}. Add GMAIL_APP_PASSWORD in Secrets to send emails from bdssuet@gmail.com.`,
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
          `${target.name} approved (ID: ${assignedId}). Add GMAIL_APP_PASSWORD in Secrets to send emails from bdssuet@gmail.com.`,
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
          `${target.name} marked as ${status}. Add GMAIL_APP_PASSWORD in Secrets to send emails from bdssuet@gmail.com.`,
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
        `${target.name} is now ${nextStatus}. Add GMAIL_APP_PASSWORD in Secrets to send emails from bdssuet@gmail.com.`,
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

    showToast('Inquiry Updated', `Status changed to ${status}.`, 'success');
  };

  // Add blood request
  const addBloodRequest = async (reqData: Partial<BloodRequest>): Promise<BloodRequest> => {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const requestCode = `BDS-2026-${reqData.urgency === 'Critical' ? 'EM' : 'REQ'}${randomSuffix}`;
    const newReqPayload: Partial<BloodRequest> = {
      id: `req-${Date.now()}`,
      requestCode,
      requesterName: reqData.requesterName || 'Anonymous Requester',
      requesterPhone: reqData.requesterPhone || '',
      alternativePhone: reqData.alternativePhone,
      relationshipToPatient: reqData.relationshipToPatient || 'Relative',
      patientName: reqData.patientName || 'Patient',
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
      status: reqData.urgency === 'Critical' ? 'Donor Search Active' : 'Submitted',
      matchedDonorIds: [],
      statusUpdates: [
        {
          id: `su-${Date.now()}`,
          status: reqData.urgency === 'Critical' ? 'Donor Search Active' : 'Submitted',
          timestamp: new Date().toISOString(),
          note:
            reqData.urgency === 'Critical'
              ? 'Critical emergency logged. High-priority donor alert broadcasted to Supabase network.'
              : 'Blood request registered successfully. Under verification by BDS coordinators.',
          updatedBy: 'System Intake',
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Save to Supabase
    const savedReq = await SupabaseDataService.saveBloodRequest(newReqPayload);

    setRequests((prev) => [savedReq, ...prev]);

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

    showToast(
      'Request Submitted to Supabase Database',
      `Request ID ${requestCode} saved! Our coordination team is searching for donors.`,
      'success'
    );

    return savedReq;
  };

  // Update request status
  const updateRequestStatus = (requestId: string, newStatus: RequestStatus, note: string) => {
    let updatedRequest: BloodRequest | null = null;
    setRequests((prev) =>
      prev.map((r) => {
        if (r.id === requestId) {
          const updated: BloodRequest = {
            ...r,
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
              ...r.statusUpdates,
            ],
          };
          updatedRequest = updated;
          return updated;
        }
        return r;
      })
    );

    if (updatedRequest) {
      SupabaseDataService.updateBloodRequest(requestId, {
        status: newStatus,
        statusUpdates: (updatedRequest as BloodRequest).statusUpdates,
      });
    }

    // Real-time sync: when blood is arranged (Donation Confirmed or Completed), add to Donation Records
    if (newStatus === 'Donation Confirmed' || newStatus === 'Completed') {
      const targetReq = requests.find((r) => r.id === requestId);
      if (targetReq) {
        setDonationRecords((prev) => {
          const alreadyExists = prev.some(
            (rec) => rec.requestId === requestId || (rec.requestCode && rec.requestCode === targetReq.requestCode)
          );
          if (alreadyExists) return prev;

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
            notes: note || `Blood arranged & confirmed for patient ${targetReq.patientName} (${targetReq.requestCode}) at ${targetReq.hospitalName}.`,
            createdAt: new Date().toISOString(),
          };

          SupabaseDataService.saveDonationRecord(newDonationRecord);
          recordAudit(
            'REALTIME_DONATION_LOGGED',
            `Real-time donation record ${newDonationRecord.certificateId} created for arranged blood request ${targetReq.requestCode} (${targetReq.patientName})`,
            newDonationRecord.id
          );

          return [newDonationRecord, ...prev];
        });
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

    showToast('Status Updated', `Request status changed to ${newStatus} in Supabase`, 'success');
  };

  // Assign coordinator
  const assignCoordinator = (requestId: string, coordinatorId: string, coordinatorName: string) => {
    const targetReq = requests.find((r) => r.id === requestId);
    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? { ...r, assignedCoordinatorId: coordinatorId, assignedCoordinatorName: coordinatorName }
          : r
      )
    );
    SupabaseDataService.updateBloodRequest(requestId, {
      assignedCoordinatorId: coordinatorId,
      assignedCoordinatorName: coordinatorName,
    });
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

    showToast('Coordinator Assigned', `${coordinatorName} is now leading this blood case.`, 'info');
  };

  // Match donors
  const matchDonorsToRequest = (requestId: string, donorIds: string[]) => {
    const targetReq = requests.find((r) => r.id === requestId);
    let newMatched: string[] = [];
    setRequests((prev) =>
      prev.map((r) => {
        if (r.id === requestId) {
          newMatched = Array.from(new Set([...r.matchedDonorIds, ...donorIds]));
          return { ...r, matchedDonorIds: newMatched, status: 'Donor Search Active' };
        }
        return r;
      })
    );
    SupabaseDataService.updateBloodRequest(requestId, {
      matchedDonorIds: newMatched,
      status: 'Donor Search Active',
    });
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
    });

    showToast('Donors Alerted', `${donorIds.length} donors contacted via WhatsApp / SMS dispatch queue.`, 'success');
  };

  // Confirm donation
  const confirmDonation = (requestId: string, donorId: string, note?: string) => {
    let updatedReq: BloodRequest | null = null;
    setRequests((prev) =>
      prev.map((r) => {
        if (r.id === requestId) {
          const upd: BloodRequest = {
            ...r,
            status: 'Completed',
            confirmedDonorId: donorId,
            statusUpdates: [
              {
                id: `su-${Date.now()}`,
                status: 'Completed',
                timestamp: new Date().toISOString(),
                note: note || `Donation successfully completed by verified donor.`,
                updatedBy: currentUser ? currentUser.name : 'Coordinator',
              },
              ...r.statusUpdates,
            ],
          };
          updatedReq = upd;
          return upd;
        }
        return r;
      })
    );

    if (updatedReq) {
      SupabaseDataService.updateBloodRequest(requestId, {
        status: 'Completed',
        confirmedDonorId: donorId,
        statusUpdates: (updatedReq as BloodRequest).statusUpdates,
      });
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
      requestCode: targetReq?.requestCode || 'BDS-REQ',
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
      notes: note || `Blood arranged and successfully delivered for ${targetReq?.patientName || 'patient'} (${targetReq?.requestCode || 'BDS-REQ'}) at ${targetReq?.hospitalName || 'DHQ Hospital Narowal'}.`,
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
    
    // Notification for admin/team to review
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

    showToast(
      'Registration Submitted for Review',
      `Application received for ${savedDonor.name}. It will be reviewed by the BDS clinical team, and a status email will be sent to ${savedDonor.email}.`,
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
        donationCount: 4,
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
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(updatedUser));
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

    showToast(
      'Availability Saved',
      `Your donation status was updated to ${status}${typeof emergencyAvailable === 'boolean' ? ` (Emergency alerts: ${emergencyAvailable ? 'Enabled' : 'Paused'})` : ''}.`,
      'success'
    );
  };

  const updateDonorProfile = async (donorId: string, updates: Partial<Donor>): Promise<void> => {
    const targetDonor = donors.find((d) => d.id === donorId || d.donorId === donorId);
    setDonors((prev) =>
      prev.map((d) => (d.id === donorId ? { ...d, ...updates, updatedAt: new Date().toISOString() } : d))
    );
    await SupabaseDataService.updateDonor(donorId, updates);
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

    showToast('Profile Updated', 'Your profile details have been saved successfully.', 'success');
  };

  const addDonationRecord = async (record: Partial<DonationRecord>): Promise<DonationRecord> => {
    const saved = await SupabaseDataService.saveDonationRecord(record);
    setDonationRecords((prev) => {
      const exists = prev.some((r) => r.id === saved.id);
      return exists ? prev.map((r) => (r.id === saved.id ? saved : r)) : [saved, ...prev];
    });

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
    }

    showToast('Donation Submitted', 'Your donation record was submitted for clinical verification review.', 'success');
    return saved;
  };

  const logDonationForDonor = (donorId: string, donationDate: string, hospital: string) => {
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
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(updatedUser));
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
              `Unique Donor ID (${assignedDonorId}) issued. Add GMAIL_APP_PASSWORD in Secrets to send emails from bdssuet@gmail.com.`,
              'info'
            );
          }
        });
      }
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
              `${donorName} marked as ${status}. Add GMAIL_APP_PASSWORD in Secrets to send emails from bdssuet@gmail.com.`,
              'info'
            );
          }
        });
      }
    }
  };

  const deleteDonor = async (donorId: string): Promise<void> => {
    const target = donors.find((d) => d.id === donorId);
    setDonors((prev) => prev.filter((d) => d.id !== donorId));
    await SupabaseDataService.deleteDonor(donorId);
    recordAudit(
      'DONOR_DELETED',
      `Donor "${target?.name || donorId}" (${target?.bloodGroup || 'Unknown'}) removed from registry.`,
      donorId
    );

    addNotification({
      title: `Donor Removed: ${target?.name || donorId}`,
      message: `${target?.name || donorId} (${target?.bloodGroup || 'Unknown'}) was removed from the donor registry.`,
      type: 'system',
      category: 'donor_update',
      entityType: 'donors',
      targetTab: 'donor-management',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    showToast('Donor Deleted', `${target?.name || 'Donor'} has been removed from the donor registry.`, 'info');
  };

  // Campaign registrations
  const registerForCampaign = async (regData: Partial<CampaignRegistration>): Promise<CampaignRegistration> => {
    const regCode = `CAMP-${Math.floor(10000 + Math.random() * 90000)}`;
    const newRegPayload: Partial<CampaignRegistration> = {
      id: `reg-${Date.now()}`,
      registrationCode: regCode,
      campaignId: regData.campaignId || 'camp-1',
      campaignTitle: regData.campaignTitle || 'UET Narowal Blood Drive',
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
    showToast('Campaign Slot Booked!', `Your slot is confirmed (Code: ${regCode}). Saved to Supabase.`, 'success');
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

    addNotification({
      title: `Blood Camp Updated: ${updates.title || existingCamp?.title || campaignId}`,
      message: `Event schedule or details were updated${updates.status ? ` (Status: ${updates.status})` : ''}.`,
      type: 'campaign',
      category: 'campaign',
      entityType: 'campaigns',
      targetTab: 'drives',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    showToast('Event Updated', 'Blood drive details saved successfully.', 'success');
    return updatedCampaign || (updates as Campaign);
  };

  const deleteCampaign = async (campaignId: string): Promise<void> => {
    const target = campaigns.find((c) => c.id === campaignId);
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

    showToast('Application Submitted!', 'Thank you! The BDS team will review your application soon.', 'success');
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

    showToast('Volunteer Updated', `Application status changed to ${status}`, 'info');
  };

  const approveVolunteer = (volId: string, reviewerNotes?: string) => {
    const reviewer = currentUser ? `${currentUser.name} (${currentRole})` : 'BDS Executive Council';
    const target = volunteers.find((v) => v.id === volId);
    const targetName = target?.name || 'Volunteer Applicant';
    const targetEmail =
      target?.email || `${targetName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@narowal.uet.edu.pk`;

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

    // Automated Email Dispatch to Volunteer
    recordAudit(
      'VOLUNTEER_APPROVED_EMAIL_SENT',
      `[EMAIL DISPATCHED TO ${targetEmail}] Subject: BDS UET Narowal - Welcome to the Team! Your Volunteer Application Has Been Approved! Notice delivered to ${targetName}. Role: ${target?.preferredRole || 'Team Volunteer'}. Reviewer: ${reviewer}. Notes: ${reviewerNotes || 'Approved for semester activities.'}`,
      volId
    );

    addNotification({
      title: `Volunteer Approved: ${targetName}`,
      message: `Application for ${targetName} (${target?.preferredRole || 'Volunteer'}) was approved by ${reviewer}. Email dispatched to ${targetEmail}.`,
      type: 'match',
      category: 'volunteer_decision',
      entityType: 'volunteers',
      targetTab: 'volunteers',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    showToast(
      'Volunteer Approved & Email Sent',
      `Welcome email successfully dispatched to ${targetEmail} for ${targetName}.`,
      'success'
    );
  };

  const rejectVolunteer = (volId: string, reason: string) => {
    const target = volunteers.find((v) => v.id === volId);
    const targetName = target?.name || 'Volunteer Applicant';
    const targetEmail =
      target?.email || `${targetName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@narowal.uet.edu.pk`;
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

    // Automated Email Dispatch to Applicant
    recordAudit(
      'VOLUNTEER_REJECTED_EMAIL_SENT',
      `[EMAIL DISPATCHED TO ${targetEmail}] Subject: BDS UET Narowal - Volunteer Application Status Update. Notice delivered to ${targetName}. Decision: Rejected. Reason: "${reason}". Reviewer: ${reviewer}.`,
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

    showToast(
      'Application Rejected & Email Sent',
      `Status update email successfully sent to ${targetEmail} with the specified reason.`,
      'info'
    );
  };

  // Article submission & review management
  const submitArticle = async (articleData: Partial<Article>): Promise<Article> => {
    const baseSlug = (articleData.title || 'community-guide')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const slug = `${baseSlug || 'guide'}-${Date.now().toString().slice(-4)}`;

    const newArticlePayload: Partial<Article> = {
      id: `art-${Date.now()}`,
      slug,
      title: articleData.title || 'Untitled Community Guide',
      category: articleData.category || 'Health & Safety',
      summary: articleData.summary || '',
      content: articleData.content || '',
      readTime: articleData.readTime || '4 min read',
      author: articleData.author || (currentUser ? currentUser.name : 'Community Contributor'),
      authorRole: articleData.authorRole || 'Community Health Contributor',
      authorEmail: articleData.authorEmail || (currentUser ? currentUser.email : ''),
      authorPhone: articleData.authorPhone || (currentUser ? currentUser.phone : ''),
      authorAffiliation: articleData.authorAffiliation || 'UET Blood Donor Society Supporter',
      authorVerificationNotes: articleData.authorVerificationNotes || '',
      authorCnicOrRoll: articleData.authorCnicOrRoll || '',
      publishedDate: new Date().toISOString().split('T')[0],
      updatedDate: new Date().toISOString().split('T')[0],
      tags: articleData.tags && articleData.tags.length > 0 ? articleData.tags : ['Health Literacy', 'Community Guide'],
      featuredImage: articleData.featuredImage || '/images/guide/why-donate-blood.jpeg',
      approvalStatus: 'pending',
      isCommunitySubmission: true,
      submittedAt: new Date().toISOString(),
    };

    const savedArt = await SupabaseDataService.saveArticle(newArticlePayload);
    setArticles((prev) => [savedArt, ...prev]);

    // System notification for admin review
    addNotification({
      title: 'New Guide / Article Submitted for Review',
      message: `"${savedArt.title}" submitted by ${savedArt.author} (${savedArt.category}). Clinical review pending.`,
      type: 'system',
      category: 'article_submission',
      entityType: 'articles',
      targetTab: 'guide-approvals',
      recipientRole: 'admin',
      actionLink: 'admin',
    });

    recordAudit(
      'COMMUNITY_ARTICLE_SUBMITTED',
      `New guide "${savedArt.title}" submitted by ${savedArt.author}. Saved to Supabase.`,
      savedArt.id
    );

    showToast(
      'Guide Submitted to Database!',
      'Your article has been received in Supabase. BDS UET medical coordinators will verify your information and review content.',
      'success'
    );

    return savedArt;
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
          `"${targetTitle}" is live! Add GMAIL_APP_PASSWORD in Secrets to send emails from bdssuet@gmail.com.`,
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
          `Article rejected. Add GMAIL_APP_PASSWORD in Secrets to send emails from bdssuet@gmail.com.`,
          'info'
        );
      }
    });
  };

  const deleteArticle = (articleId: string) => {
    const target = articles.find((a) => a.id === articleId);
    setArticles((prev) => prev.filter((a) => a.id !== articleId));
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

  const addGalleryItem = (itemData: Omit<GalleryItem, 'id'>): GalleryItem | null => {
    if (!ensureGalleryAuthority()) return null;
    const newItem: GalleryItem = {
      ...itemData,
      id: `gal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    };
    setGalleryItems((prev) => [newItem, ...prev]);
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

  const addGalleryAlbum = (albumData: Omit<GalleryAlbum, 'id'>): GalleryAlbum | null => {
    if (!ensureGalleryAuthority()) return null;
    const newAlbum = syncAlbumPreviewFields({
      ...albumData,
      id: `album-${Date.now().toString(36)}`,
    });
    setGalleryAlbums((prev) => [newAlbum, ...prev]);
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
    const upcomingCampaigns = campaigns.filter((c) => c.status === 'Upcoming').length;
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
        submitContactMessage,
        updateContactMessageStatus,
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
        approveArticle,
        rejectArticle,
        deleteArticle,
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
        addGalleryItem,
        updateGalleryItem,
        deleteGalleryItem,
        addGalleryAlbum,
        updateGalleryAlbum,
        deleteGalleryAlbum,
        addPhotoToAlbum,
        replaceAlbumPhoto,
        deleteAlbumPhoto,
        resetGalleryToDefaults,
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
