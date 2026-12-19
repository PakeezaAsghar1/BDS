import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import * as XLSX from 'xlsx';
import { useApp } from '../../context/AppContext';
import { BloodGroupBadge } from '../common/BloodGroupBadge';
import { ArticleEditorModal } from '../common/ArticleEditorModal';
import {
  BloodGroup,
  DonorAvailability,
  BloodRequest,
  RequestStatus,
  UrgencyLevel,
  Donor,
  DonationRecord,
  VerificationStatus,
  Article,
  Campaign,
  Volunteer,
  NotificationItem,
  User as UserType,
  CoreTeamMember,
  CoreTeamSection,
} from '../../types';
import { SupabaseContactMessage } from '../../services/supabaseService';
import { COMPATIBILITY_DATA, UET_CAMPUSES, MAJOR_HOSPITALS } from '../../data/mockData';
import { SUPABASE_PROJECT_ID, SUPABASE_URL } from '../../lib/supabase';
import { generateNextSequentialId } from '../../utils/idGenerator';
import { getEffectiveCampaignStatus } from '../../utils/campaignUtils';
import bdsLogoImg from '../../assets/images/bds_logo.webp';
import {
  Users,
  Droplet,
  Heart,
  ShieldCheck,
  AlertCircle,
  Clock,
  MapPin,
  Phone,
  PhoneCall,
  Mail,
  Search,
  Filter,
  Calendar,
  CheckCircle2,
  XCircle,
  Plus,
  Send,
  Radio,
  Megaphone,
  UserCheck,
  LayoutDashboard,
  Bell,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ExternalLink,
  FileText,
  Award,
  Sparkles,
  RefreshCw,
  MessageSquare,
  Check,
  Lock,
  ArrowRight,
  GraduationCap,
  Building2,
  FileCheck,
  Activity,
  HeartHandshake,
  Database,
  History,
  SlidersHorizontal,
  Edit3,
  Trash2,
  Save,
  CheckCircle,
  Server,
  ToggleLeft,
  ToggleRight,
  BookOpen,
  Upload,
  Image as ImageIcon,
  Globe,
  Download,
  FileSpreadsheet,
  Shield,
  KeyRound,
  Copy,
  Eye,
  EyeOff,
  UserPlus,
  Camera,
  FolderPlus,
  Layers,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  ArrowUpToLine,
} from 'lucide-react';
import { GalleryItem, GalleryAlbum, GallerySubmission } from '../../data/galleryData';
import { readImageFileAsDataUrl } from '../../utils/imageUpload';

export type TeamTab =
  | 'overview'
  | 'donor-management'
  | 'donor-verification'
  | 'requests'
  | 'emergency-matching'
  | 'donors-directory'
  | 'donation-record'
  | 'drives'
  | 'gallery-management'
  | 'donation-verifications'
  | 'volunteers'
  | 'team-management'
  | 'admin-management'
  | 'guide-approvals'
  | 'contact-inquiries'
  | 'notifications'
  | 'profile'
  | 'supabase-database'
  | 'settings';

export interface SocietyTeamMember {
  id: string;
  name: string;
  role: string;
  department: string;
  session: string;
  campus: string;
  bloodGroup: BloodGroup;
  phone: string;
  email: string;
  shiftStatus: 'On Duty' | 'Off Duty' | 'On Leave';
  station: string;
  avatarBg: string;
}

export const INITIAL_SOCIETY_TEAM: SocietyTeamMember[] = [
  {
    id: 'tm-1',
    name: 'Areeba Khan',
    role: 'President',
    department: 'Department of Electrical Engineering',
    session: 'Session 2022-2026',
    campus: 'UET Narowal Campus',
    bloodGroup: 'O+',
    phone: '+92 301 8456123',
    email: 'areeba.president@narowal.uet.edu.pk',
    shiftStatus: 'On Duty',
    station: 'Executive Cabinet & Red Crescent Liaison Desk',
    avatarBg: 'from-amber-600 to-amber-800',
  },
  {
    id: 'tm-2',
    name: 'Hassan Shah',
    role: 'Vice President',
    department: 'Department of Mechanical Engineering',
    session: 'Session 2022-2026',
    campus: 'UET Narowal Campus',
    bloodGroup: 'B+',
    phone: '+92 302 7654321',
    email: 'hassan.vp@narowal.uet.edu.pk',
    shiftStatus: 'On Duty',
    station: 'Internal Operations & Campus Blood Drives Desk',
    avatarBg: 'from-purple-600 to-indigo-900',
  },
  {
    id: 'tm-3',
    name: 'Fatima Noor',
    role: 'Emergency Dispatch Lead',
    department: 'Department of Computer Science',
    session: 'Session 2022-2026',
    campus: 'UET Narowal Campus',
    bloodGroup: 'A+',
    phone: '+92 321 4458921',
    email: 'coordinator.emergency@narowal.uet.edu.pk',
    shiftStatus: 'On Duty',
    station: 'DHQ Hospital Narowal Liaison Desk (24/7 Helpline)',
    avatarBg: 'from-red-600 to-rose-900',
  },
  {
    id: 'tm-4',
    name: 'Zainab Fatima',
    role: 'Operations Lead',
    department: 'Department of Computer Science',
    session: 'Session 2023-2027',
    campus: 'UET Narowal Campus',
    bloodGroup: 'A+',
    phone: '+92 304 9876543',
    email: 'zainab.ops@narowal.uet.edu.pk',
    shiftStatus: 'On Duty',
    station: 'Fast Donor Matching & Transportation Desk',
    avatarBg: 'from-sky-600 to-cyan-900',
  },
  {
    id: 'tm-5',
    name: 'Usama Raza',
    role: 'Outreach & Hospital Liaison Lead',
    department: 'Department of Civil Engineering',
    session: 'Session 2022-2026',
    campus: 'UET Narowal Campus',
    bloodGroup: 'O-',
    phone: '+92 300 4567890',
    email: 'usama.outreach@narowal.uet.edu.pk',
    shiftStatus: 'Off Duty',
    station: 'Sughra Shafi Complex & Rescue 1122 Coordination',
    avatarBg: 'from-rose-600 to-pink-900',
  },
  {
    id: 'tm-6',
    name: 'Hira Shah',
    role: 'Media & Awareness Lead',
    department: 'Department of Computer Science',
    session: 'Session 2023-2027',
    campus: 'UET Narowal Campus',
    bloodGroup: 'AB+',
    phone: '+92 305 1234567',
    email: 'hira.media@narowal.uet.edu.pk',
    shiftStatus: 'On Duty',
    station: 'Public Awareness & Digital Outreach Bureau',
    avatarBg: 'from-orange-600 to-amber-900',
  },
  {
    id: 'tm-7',
    name: 'Engr. Haris Tariq',
    role: 'Society Patron / Faculty Advisor',
    department: 'Department of Electrical Engineering',
    session: 'Faculty Executive',
    campus: 'UET Narowal Campus',
    bloodGroup: 'O+',
    phone: '+92 300 8472910',
    email: 'president.bds@narowal.uet.edu.pk',
    shiftStatus: 'On Duty',
    station: 'Executive Council Oversight Desk',
    avatarBg: 'from-slate-800 to-slate-950',
  },
];

const parseNotificationTimestampMs = (ts?: string): number => {
  if (!ts || typeof ts !== 'string') return 0;
  const parsed = Date.parse(ts);
  return Number.isNaN(parsed) ? 0 : parsed;
};

const formatNotificationRealTime = (ts: string | undefined, nowMs: number): string => {
  const ms = parseNotificationTimestampMs(ts);
  if (!ms) return ts && ts.trim() ? ts : 'Just now';

  const date = new Date(ms);
  const now = new Date(nowMs);
  const diffMs = Math.max(0, nowMs - ms);
  const sameCalendarDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  const dayPassed = !sameCalendarDay || diffMs >= 24 * 60 * 60 * 1000;

  const clockStr = date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (!dayPassed) {
    if (diffMs < 60 * 1000) {
      return `Just now • ${clockStr}`;
    }
    if (diffMs < 60 * 60 * 1000) {
      return `${Math.floor(diffMs / 60000)}m ago • ${clockStr}`;
    }
    return `${Math.floor(diffMs / 3600000)}h ago • ${clockStr}`;
  }

  const sameYear = date.getFullYear() === now.getFullYear();
  const dateStr = date.toLocaleDateString([], sameYear
    ? { month: 'short', day: 'numeric' }
    : { year: 'numeric', month: 'short', day: 'numeric' });
  return `${dateStr} • ${clockStr}`;
};

export const getNotificationMeta = (notif: NotificationItem) => {
  const title = (notif.title || '').toLowerCase();
  const msg = (notif.message || '').toLowerCase();
  const cat = notif.category;

  if (
    cat === 'donor_verification' ||
    title.includes('donor verified') ||
    title.includes('donor marked')
  ) {
    return {
      tab: 'donor-verification' as TeamTab,
      label: 'Donor Verification',
      badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
      dotColor: 'bg-emerald-500',
      icon: ShieldCheck,
      iconBg: 'bg-emerald-100 text-emerald-700',
    };
  }
  if (
    cat === 'donor_update' ||
    title.includes('donor availability') ||
    title.includes('donor profile') ||
    title.includes('donor emergency') ||
    title.includes('donor removed')
  ) {
    return {
      tab: 'donor-management' as TeamTab,
      label: 'Donor Registry',
      badgeColor: 'bg-teal-50 text-teal-800 border-teal-200/80',
      dotColor: 'bg-teal-500',
      icon: Users,
      iconBg: 'bg-teal-100 text-teal-700',
    };
  }
  if (
    cat === 'donor_registration' ||
    title.includes('donor application') ||
    title.includes('donor registration') ||
    msg.includes('registered as voluntary') ||
    msg.includes('registered from') ||
    title.includes('voluntary donor')
  ) {
    return {
      tab: 'donor-verification' as TeamTab,
      label: 'Donor Application',
      badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
      dotColor: 'bg-emerald-500',
      icon: UserCheck,
      iconBg: 'bg-emerald-100 text-emerald-700',
    };
  }
  if (
    cat === 'emergency_request' ||
    notif.type === 'emergency' ||
    title.includes('critical emergency') ||
    title.includes('🚨')
  ) {
    return {
      tab: 'requests' as TeamTab,
      label: 'Emergency Blood',
      badgeColor: 'bg-red-50 text-[#C62828] border-red-200/80',
      dotColor: 'bg-[#C62828]',
      icon: AlertCircle,
      iconBg: 'bg-red-100 text-[#C62828]',
    };
  }
  if (cat === 'donation_verification' || title.includes('donation verified') || title.includes('donation completed') || title.includes('donation record')) {
    return {
      tab: 'donation-verifications' as TeamTab,
      label: 'Donation Record',
      badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
      dotColor: 'bg-emerald-600',
      icon: FileCheck,
      iconBg: 'bg-emerald-100 text-emerald-700',
    };
  }
  if (
    cat === 'request_status' ||
    cat === 'blood_request' ||
    title.includes('blood request') ||
    title.includes('coordinator assigned') ||
    title.includes('donor(s) dispatched') ||
    msg.includes('unit(s) requested')
  ) {
    return {
      tab: 'requests' as TeamTab,
      label: cat === 'request_status' ? 'Request Update' : 'Blood Request',
      badgeColor: 'bg-rose-50 text-rose-700 border-rose-200/80',
      dotColor: 'bg-rose-500',
      icon: Droplet,
      iconBg: 'bg-rose-100 text-rose-700',
    };
  }
  if (
    cat === 'volunteer_decision' ||
    cat === 'volunteer_application' ||
    title.includes('volunteer') ||
    msg.includes('applied for "')
  ) {
    return {
      tab: 'volunteers' as TeamTab,
      label: cat === 'volunteer_decision' ? 'Volunteer Decision' : 'Volunteer App',
      badgeColor: 'bg-purple-50 text-purple-700 border-purple-200/80',
      dotColor: 'bg-purple-500',
      icon: HeartHandshake,
      iconBg: 'bg-purple-100 text-purple-700',
    };
  }
  if (
    cat === 'article_decision' ||
    cat === 'article_submission' ||
    title.includes('guide') ||
    title.includes('article') ||
    msg.includes('clinical review') ||
    msg.includes('verification in supabase')
  ) {
    return {
      tab: 'guide-approvals' as TeamTab,
      label: cat === 'article_decision' ? 'Guide Decision' : 'Guide (Article)',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200/80',
      dotColor: 'bg-amber-500',
      icon: BookOpen,
      iconBg: 'bg-amber-100 text-amber-700',
    };
  }
  if (
    cat === 'contact_inquiry' ||
    title.includes('inquiry') ||
    title.includes('contact') ||
    msg.includes('inquiry received')
  ) {
    return {
      tab: 'contact-inquiries' as TeamTab,
      label: 'Contact Inquiry',
      badgeColor: 'bg-sky-50 text-sky-700 border-sky-200/80',
      dotColor: 'bg-sky-500',
      icon: Mail,
      iconBg: 'bg-sky-100 text-sky-700',
    };
  }
  if (cat === 'campaign' || notif.type === 'campaign' || title.includes('campaign') || title.includes('drive') || title.includes('camp')) {
    return {
      tab: 'drives' as TeamTab,
      label: 'Blood Camp',
      badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
      dotColor: 'bg-indigo-500',
      icon: Megaphone,
      iconBg: 'bg-indigo-100 text-indigo-700',
    };
  }
  if (cat === 'admin_management' || title.includes('administrator')) {
    return {
      tab: 'admin-management' as TeamTab,
      label: 'Admin Council',
      badgeColor: 'bg-slate-900 text-white border-slate-800',
      dotColor: 'bg-slate-900',
      icon: Shield,
      iconBg: 'bg-slate-200 text-slate-900',
    };
  }
  if (cat === 'team_verification' || title.includes('team member') || title.includes('team account')) {
    return {
      tab: 'team-management' as TeamTab,
      label: 'Team Verification',
      badgeColor: 'bg-blue-50 text-blue-800 border-blue-200/80',
      dotColor: 'bg-blue-600',
      icon: Users,
      iconBg: 'bg-blue-100 text-blue-700',
    };
  }
  if (
    cat === 'gallery_update' ||
    notif.entityType === 'gallery' ||
    title.includes('gallery') ||
    title.includes('story album')
  ) {
    return {
      tab: 'gallery-management' as TeamTab,
      label: 'Gallery Update',
      badgeColor: 'bg-pink-50 text-pink-700 border-pink-200/80',
      dotColor: 'bg-pink-500',
      icon: ImageIcon,
      iconBg: 'bg-pink-100 text-pink-700',
    };
  }
  const safeTab =
    notif.targetTab === 'donation-records'
      ? ('donation-verifications' as TeamTab)
      : (notif.targetTab as TeamTab) || ('notifications' as TeamTab);
  return {
    tab: safeTab,
    label: 'System Notice',
    badgeColor: 'bg-slate-50 text-slate-700 border-slate-200/80',
    dotColor: 'bg-slate-400',
    icon: Bell,
    iconBg: 'bg-slate-100 text-slate-700',
  };
};

export interface TeamDashboardProps {
  isAdmin?: boolean;
}

export const TeamDashboard: React.FC<TeamDashboardProps> = ({ isAdmin = false }) => {
  const {
    currentUser,
    donors,
    requests,
    campaigns,
    volunteers,
    approveVolunteer,
    rejectVolunteer,
    donationRecords,
    articles,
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
    contactMessages,
    updateContactMessageStatus,
    deleteContactMessage,
    notifications,
    auditLogs,
    supabaseStatus,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    updateRequestStatus,
    addBloodRequest,
    matchDonorsToRequest,
    addDonationRecord,
    createCampaign,
    updateCampaign,
    deleteCampaign,
    verifyDonor,
    requestDonorAdditionalInfo,
    toggleDonorAccountStatus,
    deleteDonor,
    toggleDonorAvailability,
    toggleDonorEmergency,
    updateDonorProfile,
    siteContact,
    updateSiteContact,
    resetSiteContactToDefaults,
    updateCurrentUserProfile,
    showToast,
    refreshFromSupabase,
    logout,
    navigate,
  } = useApp();

  // Active navigation tab
  const [activeTab, setActiveTab] = useState<TeamTab>('overview');
  const [settingsSection, setSettingsSection] = useState<'all' | 'website' | 'profile' | 'supabase' | 'preferences'>('all');
  const [expandedNavGroups, setExpandedNavGroups] = useState<Record<string, boolean>>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [notifDropdownFilter, setNotifDropdownFilter] = useState<
    'All' | 'Donors' | 'Requests' | 'Volunteers' | 'Articles' | 'Gallery' | 'Inquiries'
  >('All');
  const [notifTabFilter, setNotifTabFilter] = useState<
    'All' | 'Donors' | 'Requests' | 'Volunteers' | 'Articles' | 'Gallery' | 'Inquiries'
  >('All');
  const [liveNowMs, setLiveNowMs] = useState<number>(() => Date.now());
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    setLiveNowMs(Date.now());
    const intervalMs = notifDropdownOpen || activeTab === 'notifications' ? 15000 : 60000;
    const timer = window.setInterval(() => {
      setLiveNowMs(Date.now());
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [notifDropdownOpen, activeTab, notifications.length]);

  // Profile default data
  const defaultAdminName = 'Engr. Haris Tariq';
  const defaultCoordName = 'Fatima Noor';
  const defaultAdminEmail = 'president.bds@narowal.uet.edu.pk';
  const defaultCoordEmail = 'coordinator.emergency@narowal.uet.edu.pk';
  const defaultAdminPhone = '+92 300 8472910';
  const defaultCoordPhone = '+92 321 4458921';
  const defaultAdminDept = 'Electrical Engineering, UET Narowal';
  const defaultCoordDept = 'Computer Science, UET Narowal';
  const defaultAdminStation = 'Executive Administration & Oversight Council';
  const defaultCoordStation = 'Emergency Dispatch & Hospital Liaison Desk';

  // Profile editable state (authority to update)
  const [profileName, setProfileName] = useState(
    currentUser?.name || (isAdmin ? defaultAdminName : defaultCoordName)
  );
  const [profileEmail, setProfileEmail] = useState(
    currentUser?.email || (isAdmin ? defaultAdminEmail : defaultCoordEmail)
  );
  const [profileSocialLink, setProfileSocialLink] = useState(
    currentUser?.socialLink || 'https://linkedin.com/company/bds-uet-narowal'
  );
  const [profileCity, setProfileCity] = useState(currentUser?.city || 'Narowal');
  const [profilePhone, setProfilePhone] = useState(
    currentUser?.phone || (isAdmin ? defaultAdminPhone : defaultCoordPhone)
  );
  const [profileAltPhone, setProfileAltPhone] = useState(
    currentUser?.altPhone || siteContact.secondaryPhone || '+92 313 4129250'
  );
  const [profileCampus, setProfileCampus] = useState(currentUser?.campus || 'UET Narowal Campus');
  const [profileDepartment, setProfileDepartment] = useState(
    currentUser?.department || (isAdmin ? defaultAdminDept : defaultCoordDept)
  );
  const [profileStation, setProfileStation] = useState(
    currentUser?.station || (isAdmin ? defaultAdminStation : defaultCoordStation)
  );
  const [profileIsOnDuty, setProfileIsOnDuty] = useState(true);
  const [profileHotlineActive, setProfileHotlineActive] = useState(true);
  const [syncProfileToWebsite, setSyncProfileToWebsite] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Public Website Contact Email & Emergency Hotlines state (live synced)
  const [siteOfficialEmail, setSiteOfficialEmail] = useState(siteContact.officialEmail);
  const [sitePrimaryPhone, setSitePrimaryPhone] = useState(siteContact.primaryPhone);
  const [siteSecondaryPhone, setSiteSecondaryPhone] = useState(siteContact.secondaryPhone);
  const [siteTertiaryPhone, setSiteTertiaryPhone] = useState(siteContact.tertiaryPhone);
  const [siteCampusLocation, setSiteCampusLocation] = useState(siteContact.campusLocation);
  const [isSavingSiteContact, setIsSavingSiteContact] = useState(false);

  useEffect(() => {
    setSiteOfficialEmail(siteContact.officialEmail);
    setSitePrimaryPhone(siteContact.primaryPhone);
    setSiteSecondaryPhone(siteContact.secondaryPhone);
    setSiteTertiaryPhone(siteContact.tertiaryPhone);
    setSiteCampusLocation(siteContact.campusLocation);
  }, [siteContact]);

  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.name) setProfileName(currentUser.name);
    if (currentUser.email) setProfileEmail(currentUser.email);
    if (currentUser.phone) setProfilePhone(currentUser.phone);
    if (currentUser.city) setProfileCity(currentUser.city);
    if (currentUser.campus) setProfileCampus(currentUser.campus);
    if (currentUser.department) setProfileDepartment(currentUser.department);
    if (currentUser.altPhone) setProfileAltPhone(currentUser.altPhone);
    if (currentUser.socialLink) setProfileSocialLink(currentUser.socialLink);
    if (currentUser.station) setProfileStation(currentUser.station);
  }, [currentUser]);

  // Fallback Coordinator/Admin data
  const coordinatorInfo = useMemo(() => {
    return {
      id: currentUser?.id || (isAdmin ? 'BDS-A-0001' : 'BDS-T-0001'),
      name: profileName,
      email: profileEmail,
      socialLink: profileSocialLink,
      city: profileCity,
      phone: profilePhone,
      altPhone: profileAltPhone,
      role: isAdmin ? 'BDS Administrator / Executive Patron' : 'BDS Senior Emergency Coordinator',
      campus: profileCampus,
      department: profileDepartment,
      station: profileStation,
      shiftStatus: profileIsOnDuty ? 'On Duty • 24/7 Hotline Active' : 'Off Duty / On Call',
    };
  }, [
    currentUser,
    isAdmin,
    profileName,
    profileEmail,
    profileSocialLink,
    profileCity,
    profilePhone,
    profileAltPhone,
    profileCampus,
    profileDepartment,
    profileStation,
    profileIsOnDuty,
  ]);

  // Modals state
  const [newRequestModalOpen, setNewRequestModalOpen] = useState(false);
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [selectedRequestForDispatch, setSelectedRequestForDispatch] = useState<BloodRequest | null>(null);
  const [verifyDonationModalOpen, setVerifyDonationModalOpen] = useState(false);
  const [selectedDonationForVerification, setSelectedDonationForVerification] = useState<DonationRecord | null>(null);
  const [newCampModalOpen, setNewCampModalOpen] = useState(false);
  const [contactDonorModalOpen, setContactDonorModalOpen] = useState(false);
  const [selectedDonorForContact, setSelectedDonorForContact] = useState<Donor | null>(null);
  const [editDonorModalOpen, setEditDonorModalOpen] = useState(false);
  const [editingDonor, setEditingDonor] = useState<Donor | null>(null);
  const [deleteDonorModalOpen, setDeleteDonorModalOpen] = useState(false);
  const [donorToDelete, setDonorToDelete] = useState<Donor | null>(null);
  const [isDeletingDonor, setIsDeletingDonor] = useState(false);

  const handleOpenDeleteDonor = (donor: Donor) => {
    setDonorToDelete(donor);
    setDeleteDonorModalOpen(true);
  };

  const handleConfirmDeleteDonor = async () => {
    if (!donorToDelete) return;
    setIsDeletingDonor(true);
    try {
      await deleteDonor(donorToDelete.id);
      if (selectedDonorForReview?.id === donorToDelete.id) {
        setSelectedDonorForReview(null);
      }
      if (editingDonor?.id === donorToDelete.id) {
        setEditDonorModalOpen(false);
        setEditingDonor(null);
      }
      setDeleteDonorModalOpen(false);
      setDonorToDelete(null);
    } catch {
      showToast('Error', 'Failed to delete donor record.', 'error');
    } finally {
      setIsDeletingDonor(false);
    }
  };

  // Filters for Requests tab
  const [requestSearch, setRequestSearch] = useState('');
  const [requestUrgencyFilter, setRequestUrgencyFilter] = useState<'All' | UrgencyLevel>('All');
  const [requestStatusFilter, setRequestStatusFilter] = useState<'All' | RequestStatus>('All');

  // Filters for Donors Directory tab
  const [donorSearch, setDonorSearch] = useState('');
  const [donorGroupFilter, setDonorGroupFilter] = useState<'All' | BloodGroup>('All');
  const [donorAvailabilityFilter, setDonorAvailabilityFilter] = useState<'All' | DonorAvailability>('All');
  const [donorCampusFilter, setDonorCampusFilter] = useState<'All' | string>('All');
  const [compatibilityCheckGroup, setCompatibilityCheckGroup] = useState<BloodGroup | 'None'>('None');

  // Filters for Donor Management tab
  const [manageSearch, setManageSearch] = useState('');
  const [manageGroupFilter, setManageGroupFilter] = useState<'All' | BloodGroup>('All');
  const [manageAvailFilter, setManageAvailFilter] = useState<'All' | DonorAvailability>('All');

  // Filters for Donor Verification tab
  const [verificationSearch, setVerificationSearch] = useState('');
  const [verificationStatusFilter, setVerificationStatusFilter] = useState<'All' | VerificationStatus>('Pending');
  const [selectedDonorForReview, setSelectedDonorForReview] = useState<Donor | null>(null);
  const [donorReviewNotes, setDonorReviewNotes] = useState('');
  const [donorUnverifyModalOpen, setDonorUnverifyModalOpen] = useState(false);
  const [donorToUnverify, setDonorToUnverify] = useState<Donor | null>(null);
  const [donorUnverifyReasonOption, setDonorUnverifyReasonOption] = useState<string>('medical_deferral');
  const [donorCustomUnverifyReason, setDonorCustomUnverifyReason] = useState<string>('');
  const [donorRequestInfoModalOpen, setDonorRequestInfoModalOpen] = useState(false);
  const [donorForInfoRequest, setDonorForInfoRequest] = useState<Donor | null>(null);
  const [donorRequestedInfoText, setDonorRequestedInfoText] = useState('');
  const [isSubmittingInfoRequest, setIsSubmittingInfoRequest] = useState(false);
  const [donorSuspendModalOpen, setDonorSuspendModalOpen] = useState(false);
  const [donorToSuspend, setDonorToSuspend] = useState<Donor | null>(null);
  const [donorSuspendReason, setDonorSuspendReason] = useState('');
  const [isUpdatingDonorAccountStatus, setIsUpdatingDonorAccountStatus] = useState(false);

  // Filters for Donation Records tab
  const [recordSearch, setRecordSearch] = useState('');
  const [recordHospitalFilter, setRecordHospitalFilter] = useState('All');
  const [recordStatusFilter, setRecordStatusFilter] = useState<'All' | 'ArrangedCompleted' | 'ActivePending'>('All');

  // State for Emergency Matching tab
  const [matchingSelectedRequest, setMatchingSelectedRequest] = useState<string>('custom');
  const [matchingTargetBloodGroup, setMatchingTargetBloodGroup] = useState<BloodGroup>('O-');
  const [matchingTargetHospital, setMatchingTargetHospital] = useState(MAJOR_HOSPITALS[0]);
  const [matchingUnitsNeeded, setMatchingUnitsNeeded] = useState(2);

  // New Request Form State
  const [newPatientName, setNewPatientName] = useState('');
  const [newPatientAge, setNewPatientAge] = useState('32');
  const [newRequesterName, setNewRequesterName] = useState('');
  const [newRequesterPhone, setNewRequesterPhone] = useState('');
  const [newBloodGroup, setNewBloodGroup] = useState<BloodGroup>('O-');
  const [newUnits, setNewUnits] = useState(2);
  const [newHospital, setNewHospital] = useState(MAJOR_HOSPITALS[0]);
  const [newHospitalCity, setNewHospitalCity] = useState('Narowal');
  const [newUrgency, setNewUrgency] = useState<UrgencyLevel>('Critical');
  const [newRequiredDate, setNewRequiredDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [newRequiredTime, setNewRequiredTime] = useState('Immediate (Emergency Ward)');
  const [newCaseDesc, setNewCaseDesc] = useState('Trauma surgery patient, immediate units required.');
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);

  // New Blood Camp Form State
  const [campTitle, setCampTitle] = useState('');
  const [campVenue, setCampVenue] = useState('Main Auditorium Hall, Admin Block');
  const [campDate, setCampDate] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]
  );
  const [campStartTime, setCampStartTime] = useState('09:00 AM');
  const [campEndTime, setCampEndTime] = useState('05:00 PM');
  const [campTargetUnits, setCampTargetUnits] = useState(150);
  const [campDescription, setCampDescription] = useState('');
  const [campImage, setCampImage] = useState('/images/events/blood-drive-cs-dept-2026.jpeg');
  const [isSubmittingCamp, setIsSubmittingCamp] = useState(false);

  // Edit Blood Camp State
  const [editCampModalOpen, setEditCampModalOpen] = useState(false);
  const [editingCamp, setEditingCamp] = useState<Campaign | null>(null);
  const [editCampTitle, setEditCampTitle] = useState('');
  const [editCampVenue, setEditCampVenue] = useState('');
  const [editCampDate, setEditCampDate] = useState('');
  const [editCampStartTime, setEditCampStartTime] = useState('09:00 AM');
  const [editCampEndTime, setEditCampEndTime] = useState('05:00 PM');
  const [editCampTargetUnits, setEditCampTargetUnits] = useState(150);
  const [editCampDescription, setEditCampDescription] = useState('');
  const [editCampStatus, setEditCampStatus] = useState<Campaign['status']>('Upcoming');
  const [editCampImage, setEditCampImage] = useState('');
  const [isSavingEditCamp, setIsSavingEditCamp] = useState(false);

  // Delete Blood Camp State
  const [deleteCampModalOpen, setDeleteCampModalOpen] = useState(false);
  const [campToDelete, setCampToDelete] = useState<Campaign | null>(null);
  const [isDeletingCamp, setIsDeletingCamp] = useState(false);

  // Helper for image file uploads
  const handleImageFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setImageCallback: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('File Too Large', 'Please select an image smaller than 5MB.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setImageCallback(result);
        showToast('Image Uploaded', 'Event banner image loaded successfully.', 'info');
      }
    };
    reader.readAsDataURL(file);
  };

  // Open Edit Camp Modal
  const handleOpenEditCamp = (camp: Campaign) => {
    setEditingCamp(camp);
    setEditCampTitle(camp.title);
    setEditCampVenue(camp.venue);
    setEditCampDate(camp.date);
    setEditCampStartTime(camp.startTime || '09:00 AM');
    setEditCampEndTime(camp.endTime || '05:00 PM');
    setEditCampTargetUnits(camp.targetUnits || 100);
    setEditCampDescription(camp.description || '');
    setEditCampStatus(camp.status || 'Upcoming');
    setEditCampImage(camp.featuredImage || '');
    setEditCampModalOpen(true);
  };

  // Open Delete Camp Modal
  const handleOpenDeleteCamp = (camp: Campaign) => {
    setCampToDelete(camp);
    setDeleteCampModalOpen(true);
  };

  // Confirm Delete Camp
  const handleConfirmDeleteCamp = async () => {
    if (!campToDelete) return;
    setIsDeletingCamp(true);
    try {
      await deleteCampaign(campToDelete.id);
      setDeleteCampModalOpen(false);
      setCampToDelete(null);
    } catch {
      showToast('Error', 'Failed to delete blood drive event.', 'error');
    } finally {
      setIsDeletingCamp(false);
    }
  };

  // Save Edit Camp
  const handleSaveEditCamp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCamp) return;
    setIsSavingEditCamp(true);
    try {
      await updateCampaign(editingCamp.id, {
        title: editCampTitle.trim(),
        venue: editCampVenue.trim(),
        date: editCampDate,
        startTime: editCampStartTime,
        endTime: editCampEndTime,
        targetUnits: editCampTargetUnits,
        description: editCampDescription.trim(),
        status: editCampStatus,
        featuredImage: editCampImage.trim() || '/images/events/blood-drive-cs-dept-2026.jpeg',
      });
      setEditCampModalOpen(false);
      setEditingCamp(null);
    } catch {
      showToast('Error', 'Failed to update blood drive event.', 'error');
    } finally {
      setIsSavingEditCamp(false);
    }
  };

  // Verification Form State
  const [verificationNotes, setVerificationNotes] = useState('Cross-checked with hospital transfusion record.');
  const [customCertificateId, setCustomCertificateId] = useState('');

  // Filters & State for Guide Approvals tab
  const [guideSearch, setGuideSearch] = useState('');
  const [guideStatusFilter, setGuideStatusFilter] = useState<'All' | 'pending' | 'approved' | 'rejected'>('pending');
  const [selectedArticleForView, setSelectedArticleForView] = useState<Article | null>(null);
  const [articleRejectModalOpen, setArticleRejectModalOpen] = useState(false);
  const [articleToReject, setArticleToReject] = useState<Article | null>(null);
  const [articleRejectionReason, setArticleRejectionReason] = useState('Requires further verification of clinical claims.');
  const [articleEditorOpen, setArticleEditorOpen] = useState(false);
  const [articleEditorMode, setArticleEditorMode] = useState<'create' | 'edit'>('edit');
  const [articleToEdit, setArticleToEdit] = useState<Article | null>(null);
  const [articleToDelete, setArticleToDelete] = useState<Article | null>(null);

  // Filters & State for Contact Inquiries tab
  const [contactSearch, setContactSearch] = useState('');
  const [contactStatusFilter, setContactStatusFilter] = useState<'All' | 'New' | 'In Review' | 'Resolved'>('All');
  const [selectedContactMessage, setSelectedContactMessage] = useState<SupabaseContactMessage | null>(null);
  const [contactMessageToDelete, setContactMessageToDelete] = useState<SupabaseContactMessage | null>(null);

  // Filters & State for Volunteer Applications & Team tab
  const [volunteerSearch, setVolunteerSearch] = useState('');
  const [volunteerStatusFilter, setVolunteerStatusFilter] = useState<'All' | 'Pending Review' | 'Approved' | 'Rejected'>('All');
  const [selectedVolunteerForView, setSelectedVolunteerForView] = useState<Volunteer | null>(null);
  const [volunteerRejectModalOpen, setVolunteerRejectModalOpen] = useState(false);
  const [volunteerToReject, setVolunteerToReject] = useState<Volunteer | null>(null);
  const [volunteerRejectReasonOption, setVolunteerRejectReasonOption] = useState<string>('not_accepting');
  const [volunteerCustomReasonText, setVolunteerCustomReasonText] = useState('');

  // Filters & State for Team Management tab
  const [teamMembers, setTeamMembers] = useState<SocietyTeamMember[]>(INITIAL_SOCIETY_TEAM);
  const [teamSearch, setTeamSearch] = useState('');
  const [teamRoleFilter, setTeamRoleFilter] = useState('All');
  const [teamShiftFilter, setTeamShiftFilter] = useState('All');
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<SocietyTeamMember | null>(null);

  // Form states for add/edit team member
  const [formMemberName, setFormMemberName] = useState('');
  const [formMemberRole, setFormMemberRole] = useState('Emergency Coordinator');
  const [formMemberDept, setFormMemberDept] = useState('Department of Computer Science');
  const [formMemberSession, setFormMemberSession] = useState('Session 2023-2027');
  const [formMemberBloodGroup, setFormMemberBloodGroup] = useState<BloodGroup>('O+');
  const [formMemberPhone, setFormMemberPhone] = useState('+92 300 ');
  const [formMemberEmail, setFormMemberEmail] = useState('');
  const [formMemberStation, setFormMemberStation] = useState('Emergency Dispatch & Campus Coordination Desk');
  const [formMemberShift, setFormMemberShift] = useState<'On Duty' | 'Off Duty' | 'On Leave'>('On Duty');

  // Public Core Team Showcase states (Admin Console Only - drives TeamPage)
  const [coreSectionFilter, setCoreSectionFilter] = useState<'all' | CoreTeamSection>('all');
  const [coreSearch, setCoreSearch] = useState('');
  const [coreMemberModalOpen, setCoreMemberModalOpen] = useState(false);
  const [editingCoreMember, setEditingCoreMember] = useState<CoreTeamMember | null>(null);
  const [coreMemberDeleteTarget, setCoreMemberDeleteTarget] = useState<CoreTeamMember | null>(null);
  const [coreResetConfirmOpen, setCoreResetConfirmOpen] = useState(false);
  const [coreName, setCoreName] = useState('');
  const [coreRole, setCoreRole] = useState('');
  const [coreSection, setCoreSection] = useState<CoreTeamSection>('core');
  const [coreDept, setCoreDept] = useState('Department of Computer Science');
  const [coreSession, setCoreSession] = useState('Session 2023-2027');
  const [coreBloodGroup, setCoreBloodGroup] = useState<BloodGroup>('O+');
  const [corePhoto, setCorePhoto] = useState('');
  const [coreBio, setCoreBio] = useState('');
  const [coreEmail, setCoreEmail] = useState('');
  const [corePhone, setCorePhone] = useState('+92 300 ');
  const [coreLinkedin, setCoreLinkedin] = useState('https://linkedin.com');
  const [coreInstagram, setCoreInstagram] = useState('https://instagram.com');
  const [coreTwitter, setCoreTwitter] = useState('https://twitter.com');

  // Admin Management states (only accessible when isAdmin === true)
  const [adminSearch, setAdminSearch] = useState('');
  const [adminStatusFilter, setAdminStatusFilter] = useState<'All' | 'Active' | 'Suspended'>('All');
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<UserType | null>(null);
  const [formAdminName, setFormAdminName] = useState('');
  const [formAdminEmail, setFormAdminEmail] = useState('');
  const [formAdminPhone, setFormAdminPhone] = useState('+92 300 ');
  const [formAdminDesignation, setFormAdminDesignation] = useState('Executive Administrator');
  const [formAdminDept, setFormAdminDept] = useState('Executive Council, UET Narowal');
  const [formAdminCampus, setFormAdminCampus] = useState('UET Narowal Campus');
  const [formAdminSpecialId, setFormAdminSpecialId] = useState('');
  const [formAdminPassword, setFormAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [adminFormError, setAdminFormError] = useState('');
  const [isSavingAdmin, setIsSavingAdmin] = useState(false);

  // Team Account Verification & ID Issuance states (Admin Console)
  const [teamAccountStatusFilter, setTeamAccountStatusFilter] = useState<
    'All' | 'Pending' | 'Verified' | 'Rejected'
  >('All');
  const [teamAccountSearch, setTeamAccountSearch] = useState('');
  const [teamVerifyModalAccount, setTeamVerifyModalAccount] = useState<UserType | null>(null);
  const [teamVerifyCustomId, setTeamVerifyCustomId] = useState('');
  const [teamVerifyNotes, setTeamVerifyNotes] = useState('');
  const [teamVerifyError, setTeamVerifyError] = useState('');
  const [isVerifyingTeam, setIsVerifyingTeam] = useState(false);
  const [teamRejectModalAccount, setTeamRejectModalAccount] = useState<UserType | null>(null);
  const [teamRejectReason, setTeamRejectReason] = useState('');

  // Gallery Management states (accessible to Admins & Coordinators)
  const [gallerySubTab, setGallerySubTab] = useState<'pending' | 'photos' | 'albums'>('photos');
  const [gallerySubmissionStatusFilter, setGallerySubmissionStatusFilter] = useState<
    'pending' | 'approved' | 'rejected' | 'all'
  >('pending');
  const [galleryRejectTarget, setGalleryRejectTarget] = useState<GallerySubmission | null>(null);
  const [galleryRejectReason, setGalleryRejectReason] = useState('');
  const [galleryPreviewSubmission, setGalleryPreviewSubmission] = useState<GallerySubmission | null>(null);
  const [gallerySearch, setGallerySearch] = useState('');
  const [galleryCategoryFilter, setGalleryCategoryFilter] = useState<'all' | GalleryItem['category']>('all');
  const [dashPhotoModal, setDashPhotoModal] = useState<
    | { mode: 'grid-add' }
    | { mode: 'grid-edit'; item: GalleryItem }
    | { mode: 'album-add'; albumId: string; albumTitle: string }
    | {
        mode: 'album-edit';
        albumId: string;
        albumTitle: string;
        photoIndex: number;
      }
    | null
  >(null);
  const [dashPhotoUrl, setDashPhotoUrl] = useState('');
  const [dashPhotoTitle, setDashPhotoTitle] = useState('');
  const [dashPhotoCategory, setDashPhotoCategory] = useState<GalleryItem['category']>('camps');
  const [dashPhotoCategoryLabel, setDashPhotoCategoryLabel] = useState('Blood Camp');
  const [dashPhotoLocation, setDashPhotoLocation] = useState('Main Auditorium, UET Narowal');
  const [dashPhotoDate, setDashPhotoDate] = useState('March 2026');
  const [dashPhotoStats, setDashPhotoStats] = useState('Student Led');
  const [dashPhotoDesc, setDashPhotoDesc] = useState('');
  const [isUploadingDashPhoto, setIsUploadingDashPhoto] = useState(false);

  const [dashAlbumModalOpen, setDashAlbumModalOpen] = useState(false);
  const [editingDashAlbum, setEditingDashAlbum] = useState<GalleryAlbum | null>(null);
  const [dashAlbumTitle, setDashAlbumTitle] = useState('');
  const [dashAlbumCategory, setDashAlbumCategory] = useState<GalleryAlbum['category']>('camps');
  const [dashAlbumDate, setDashAlbumDate] = useState('');
  const [dashAlbumLocation, setDashAlbumLocation] = useState('Main Auditorium, UET Narowal');
  const [dashAlbumStats, setDashAlbumStats] = useState('Campus Highlight');
  const [dashAlbumCurator, setDashAlbumCurator] = useState('');
  const [dashAlbumCuratorRole, setDashAlbumCuratorRole] = useState('Executive Coordinator');
  const [dashAlbumNote, setDashAlbumNote] = useState('');
  const [dashAlbumCoverUrl, setDashAlbumCoverUrl] = useState('');
  const [dashAlbumFirstCaption, setDashAlbumFirstCaption] = useState('');
  const [dashAlbumExtraPhotos, setDashAlbumExtraPhotos] = useState<
    Array<{ url: string; title: string; caption: string }>
  >([]);
  const [dashAlbumPriority, setDashAlbumPriority] = useState<number>(1);
  const [dashPhotoPriority, setDashPhotoPriority] = useState<number>(1);
  const [isUploadingDashAlbumCover, setIsUploadingDashAlbumCover] = useState(false);

  const [dashGalleryDeleteTarget, setDashGalleryDeleteTarget] = useState<
    | { type: 'grid'; id: string; title: string }
    | { type: 'album'; id: string; title: string }
    | { type: 'album-photo'; albumId: string; photoIndex: number; title: string }
    | null
  >(null);

  const galleryCategoryLabelMap: Record<GalleryItem['category'], string> = {
    camps: 'Blood Camp',
    volunteers: 'Volunteers & Awards',
    rallies: 'Awareness Walk',
    emergency: 'Emergency Response',
    campus: 'Campus Life',
  };

  const handleDashGalleryFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onLoaded: (url: string) => void,
    setBusy: (busy: boolean) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      onLoaded(dataUrl);
      showToast('Image Ready', 'Photo loaded and compressed cleanly.', 'info');
    } catch (err) {
      showToast(
        'Upload Failed',
        err instanceof Error ? err.message : 'Unable to load the selected image.',
        'error'
      );
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleDashAlbumMultiUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    setIsUploadingDashAlbumCover(true);
    try {
      const loaded: Array<{ url: string; title: string; caption: string }> = [];
      for (const file of files) {
        const dataUrl = await readImageFileAsDataUrl(file);
        const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        loaded.push({
          url: dataUrl,
          title: cleanName || 'Album Photo',
          caption: dashAlbumNote.trim() || cleanName || 'Campus Moment',
        });
      }
      if (!dashAlbumCoverUrl.trim() && loaded.length > 0) {
        setDashAlbumCoverUrl(loaded[0].url);
        if (!dashAlbumFirstCaption.trim()) {
          setDashAlbumFirstCaption(loaded[0].title);
        }
        if (loaded.length > 1) {
          setDashAlbumExtraPhotos((prev) => [...prev, ...loaded.slice(1)]);
        }
      } else {
        setDashAlbumExtraPhotos((prev) => [...prev, ...loaded]);
      }
      showToast(
        'Album Photos Ready',
        `${loaded.length} photo${loaded.length === 1 ? '' : 's'} attached to this album.`,
        'info'
      );
    } catch (err) {
      showToast(
        'Upload Failed',
        err instanceof Error ? err.message : 'Unable to load one or more selected images.',
        'error'
      );
    } finally {
      setIsUploadingDashAlbumCover(false);
      e.target.value = '';
    }
  };

  const openDashAddPhoto = () => {
    setDashPhotoUrl('');
    setDashPhotoTitle('');
    setDashPhotoCategory('camps');
    setDashPhotoCategoryLabel('Blood Camp');
    setDashPhotoLocation('Main Auditorium, UET Narowal');
    setDashPhotoDate(new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }));
    setDashPhotoStats('Student Led');
    setDashPhotoDesc('');
    setDashPhotoPriority(1);
    setDashPhotoModal({ mode: 'grid-add' });
  };

  const openDashEditPhoto = (item: GalleryItem) => {
    setDashPhotoUrl(item.image);
    setDashPhotoTitle(item.title);
    setDashPhotoCategory(item.category);
    setDashPhotoCategoryLabel(item.categoryLabel);
    setDashPhotoLocation(item.location);
    setDashPhotoDate(item.date);
    setDashPhotoStats(item.stats || '');
    setDashPhotoDesc(item.description);
    setDashPhotoModal({ mode: 'grid-edit', item });
  };

  const openDashAddAlbumPhoto = (album: GalleryAlbum) => {
    setDashPhotoUrl('');
    setDashPhotoTitle('');
    setDashPhotoDesc('');
    setDashPhotoModal({ mode: 'album-add', albumId: album.id, albumTitle: album.title });
  };

  const openDashEditAlbumPhoto = (album: GalleryAlbum, photoIndex: number) => {
    const photo = album.allImages[photoIndex];
    if (!photo) return;
    setDashPhotoUrl(photo.url);
    setDashPhotoTitle(photo.title);
    setDashPhotoDesc(photo.caption);
    setDashPhotoModal({
      mode: 'album-edit',
      albumId: album.id,
      albumTitle: album.title,
      photoIndex,
    });
  };

  const handleSaveDashPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dashPhotoModal) return;
    if (!dashPhotoUrl.trim()) {
      showToast('Image Required', 'Please upload an image or provide an image URL/path.', 'warning');
      return;
    }
    if (!dashPhotoTitle.trim()) {
      showToast('Title Required', 'Please enter a photo title.', 'warning');
      return;
    }

    if (dashPhotoModal.mode === 'grid-add') {
      addGalleryItem(
        {
          title: dashPhotoTitle.trim(),
          category: dashPhotoCategory,
          categoryLabel: dashPhotoCategoryLabel.trim() || galleryCategoryLabelMap[dashPhotoCategory],
          image: dashPhotoUrl.trim(),
          location: dashPhotoLocation.trim() || 'UET Narowal Campus',
          date: dashPhotoDate.trim() || '2026',
          description: dashPhotoDesc.trim() || dashPhotoTitle.trim(),
          stats: dashPhotoStats.trim() || undefined,
          aspect: 'wide',
        },
        isAdmin ? { priorityPosition: dashPhotoPriority } : undefined
      );
    } else if (dashPhotoModal.mode === 'grid-edit') {
      updateGalleryItem(dashPhotoModal.item.id, {
        title: dashPhotoTitle.trim(),
        category: dashPhotoCategory,
        categoryLabel: dashPhotoCategoryLabel.trim() || galleryCategoryLabelMap[dashPhotoCategory],
        image: dashPhotoUrl.trim(),
        location: dashPhotoLocation.trim() || 'UET Narowal Campus',
        date: dashPhotoDate.trim() || '2026',
        description: dashPhotoDesc.trim() || dashPhotoTitle.trim(),
        stats: dashPhotoStats.trim() || undefined,
      });
    } else if (dashPhotoModal.mode === 'album-add') {
      addPhotoToAlbum(dashPhotoModal.albumId, {
        url: dashPhotoUrl.trim(),
        title: dashPhotoTitle.trim(),
        caption: dashPhotoDesc.trim() || dashPhotoTitle.trim(),
      });
    } else if (dashPhotoModal.mode === 'album-edit') {
      replaceAlbumPhoto(dashPhotoModal.albumId, dashPhotoModal.photoIndex, {
        url: dashPhotoUrl.trim(),
        title: dashPhotoTitle.trim(),
        caption: dashPhotoDesc.trim() || dashPhotoTitle.trim(),
      });
    }
    setDashPhotoModal(null);
  };

  const openDashCreateAlbum = () => {
    setEditingDashAlbum(null);
    setDashAlbumTitle('');
    setDashAlbumCategory('camps');
    setDashAlbumDate(
      new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    );
    setDashAlbumLocation('Main Auditorium, UET Narowal');
    setDashAlbumStats('Campus Highlight');
    setDashAlbumCurator(currentUser?.name || 'BDS Media Lead');
    setDashAlbumCuratorRole(currentUser?.designation || 'Executive Coordinator');
    setDashAlbumNote('');
    setDashAlbumCoverUrl('');
    setDashAlbumFirstCaption('');
    setDashAlbumExtraPhotos([]);
    setDashAlbumPriority(1);
    setDashAlbumModalOpen(true);
  };

  const openDashEditAlbum = (album: GalleryAlbum) => {
    setEditingDashAlbum(album);
    setDashAlbumTitle(album.title);
    setDashAlbumCategory(album.category);
    setDashAlbumDate(album.date);
    setDashAlbumLocation(album.location);
    setDashAlbumStats(album.stats);
    setDashAlbumCurator(album.curator.name);
    setDashAlbumCuratorRole(album.curator.role);
    setDashAlbumNote(album.journalNote);
    setDashAlbumCoverUrl(album.coverImage);
    setDashAlbumFirstCaption(album.allImages[0]?.title || album.title);
    setDashAlbumExtraPhotos([]);
    const idx = galleryAlbums.findIndex((a) => a.id === album.id);
    setDashAlbumPriority(idx >= 0 ? idx + 1 : 1);
    setDashAlbumModalOpen(true);
  };

  const handleSaveDashAlbum = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dashAlbumTitle.trim()) {
      showToast('Title Required', 'Please enter an album title.', 'warning');
      return;
    }

    if (editingDashAlbum) {
      updateGalleryAlbum(editingDashAlbum.id, {
        title: dashAlbumTitle.trim(),
        category: dashAlbumCategory,
        categoryLabel: galleryCategoryLabelMap[dashAlbumCategory],
        date: dashAlbumDate.trim() || editingDashAlbum.date,
        location: dashAlbumLocation.trim() || editingDashAlbum.location,
        stats: dashAlbumStats.trim() || editingDashAlbum.stats,
        journalNote: dashAlbumNote.trim() || editingDashAlbum.journalNote,
        description: dashAlbumNote.trim() || editingDashAlbum.description,
        curator: {
          name: dashAlbumCurator.trim() || editingDashAlbum.curator.name,
          role: dashAlbumCuratorRole.trim() || editingDashAlbum.curator.role,
          avatar: editingDashAlbum.curator.avatar,
        },
      });
      if (isAdmin && dashAlbumPriority >= 1) {
        const currentIdx = galleryAlbums.findIndex((a) => a.id === editingDashAlbum.id);
        if (currentIdx !== -1 && currentIdx !== dashAlbumPriority - 1) {
          moveGalleryAlbum(editingDashAlbum.id, dashAlbumPriority - 1);
        }
      }
    } else {
      if (!dashAlbumCoverUrl.trim()) {
        showToast('Cover Photo Required', 'Please upload a cover image or enter an image URL.', 'warning');
        return;
      }
      const cover = dashAlbumCoverUrl.trim();
      const firstTitle = dashAlbumFirstCaption.trim() || dashAlbumTitle.trim();
      addGalleryAlbum(
        {
          title: dashAlbumTitle.trim(),
          date: dashAlbumDate.trim() || '2026',
          category: dashAlbumCategory,
          categoryLabel: galleryCategoryLabelMap[dashAlbumCategory],
          curator: {
            name: dashAlbumCurator.trim() || currentUser?.name || 'BDS Media Lead',
            role: dashAlbumCuratorRole.trim() || 'Coordinator',
            avatar: '',
          },
          journalNote: dashAlbumNote.trim() || dashAlbumTitle.trim(),
          coverImage: cover,
          middleImage: cover,
          secondaryImage: cover,
          extraCount: 0,
          location: dashAlbumLocation.trim() || 'UET Narowal Campus',
          stats: dashAlbumStats.trim() || 'BDS Impact',
          description: dashAlbumNote.trim() || dashAlbumTitle.trim(),
          allImages: [
            {
              url: cover,
              title: firstTitle,
              caption: dashAlbumNote.trim() || firstTitle,
            },
            ...dashAlbumExtraPhotos,
          ],
        },
        isAdmin ? { priorityPosition: dashAlbumPriority } : undefined
      );
    }
    setDashAlbumModalOpen(false);
  };

  // ALL USEMEMO HOOKS (placed at top to strictly uphold React Hook order)
  const filteredRequests = useMemo(() => {
    return (requests || []).filter((r) => {
      const pName = (r.patientName || '').toLowerCase();
      const code = (r.requestCode || '').toLowerCase();
      const hosp = (r.hospitalName || '').toLowerCase();
      const city = (r.hospitalCity || '').toLowerCase();
      const query = (requestSearch || '').toLowerCase();

      const matchSearch =
        pName.includes(query) || code.includes(query) || hosp.includes(query) || city.includes(query);
      const matchUrgency = requestUrgencyFilter === 'All' ? true : r.urgency === requestUrgencyFilter;
      const matchStatus = requestStatusFilter === 'All' ? true : r.status === requestStatusFilter;
      return matchSearch && matchUrgency && matchStatus;
    });
  }, [requests, requestSearch, requestUrgencyFilter, requestStatusFilter]);

  const criticalRequests = useMemo(() => {
    return (requests || []).filter(
      (r) =>
        r.urgency === 'Critical' &&
        r.status !== 'Completed' &&
        r.status !== 'Donation Confirmed' &&
        r.status !== 'Cancelled'
    );
  }, [requests]);

  const activeRequests = useMemo(() => {
    return (requests || []).filter(
      (r) => r.status !== 'Completed' && r.status !== 'Cancelled' && r.status !== 'Donation Confirmed'
    );
  }, [requests]);

  const availableDonors = useMemo(() => {
    return (donors || []).filter((d) => d.availabilityStatus === 'Available');
  }, [donors]);

  const pendingDonors = useMemo(() => {
    return (donors || []).filter((d) => d.verificationStatus === 'Pending');
  }, [donors]);

  const verifiedDonors = useMemo(() => {
    return (donors || []).filter((d) => d.verificationStatus === 'Verified');
  }, [donors]);

  const unverifiedDonors = useMemo(() => {
    return (donors || []).filter(
      (d) => d.verificationStatus === 'Rejected' || d.verificationStatus === 'Unverified'
    );
  }, [donors]);

  const pendingDonationRecords = useMemo(() => {
    return (donationRecords || []).filter((d) => d.verificationStatus === 'Pending');
  }, [donationRecords]);

  const pendingGallerySubmissions = useMemo(() => {
    return (gallerySubmissions || []).filter((s) => s.status === 'pending');
  }, [gallerySubmissions]);

  const filteredGallerySubmissions = useMemo(() => {
    const q = gallerySearch.trim().toLowerCase();
    return (gallerySubmissions || []).filter((sub) => {
      const matchStatus =
        gallerySubmissionStatusFilter === 'all' || sub.status === gallerySubmissionStatusFilter;
      const matchCat =
        galleryCategoryFilter === 'all' || sub.category === galleryCategoryFilter;
      const matchQ =
        !q ||
        sub.title.toLowerCase().includes(q) ||
        sub.location.toLowerCase().includes(q) ||
        sub.submittedBy.toLowerCase().includes(q) ||
        sub.description.toLowerCase().includes(q);
      return matchStatus && matchCat && matchQ;
    });
  }, [gallerySubmissions, gallerySubmissionStatusFilter, galleryCategoryFilter, gallerySearch]);

  // Donors Directory
  const filteredDonors = useMemo(() => {
    return (donors || []).filter((d) => {
      const name = (d.name || '').toLowerCase();
      const phone = d.phone || '';
      const dept = (d.department || '').toLowerCase();
      const area = (d.area || '').toLowerCase();
      const id = (d.id || '').toLowerCase();
      const query = (donorSearch || '').toLowerCase();

      const matchSearch =
        name.includes(query) ||
        phone.includes(query) ||
        dept.includes(query) ||
        area.includes(query) ||
        id.includes(query);

      const matchGroup = donorGroupFilter === 'All' ? true : d.bloodGroup === donorGroupFilter;
      const matchAvail =
        donorAvailabilityFilter === 'All' ? true : d.availabilityStatus === donorAvailabilityFilter;
      const matchCampus = donorCampusFilter === 'All' ? true : d.campus === donorCampusFilter;

      let matchCompatibility = true;
      if (compatibilityCheckGroup !== 'None') {
        const acceptableGroups = COMPATIBILITY_DATA[compatibilityCheckGroup]?.canReceiveFrom || [];
        matchCompatibility = acceptableGroups.includes(d.bloodGroup);
      }

      return matchSearch && matchGroup && matchAvail && matchCampus && matchCompatibility;
    });
  }, [
    donors,
    donorSearch,
    donorGroupFilter,
    donorAvailabilityFilter,
    donorCampusFilter,
    compatibilityCheckGroup,
  ]);

  // Donor Management list
  const managedDonors = useMemo(() => {
    return (donors || []).filter((d) => {
      const name = (d.name || '').toLowerCase();
      const phone = d.phone || '';
      const id = (d.id || '').toLowerCase();
      const query = (manageSearch || '').toLowerCase();
      const matchSearch = name.includes(query) || phone.includes(query) || id.includes(query);
      const matchGroup = manageGroupFilter === 'All' ? true : d.bloodGroup === manageGroupFilter;
      const matchAvail = manageAvailFilter === 'All' ? true : d.availabilityStatus === manageAvailFilter;
      return matchSearch && matchGroup && matchAvail;
    });
  }, [donors, manageSearch, manageGroupFilter, manageAvailFilter]);

  // Donor Verification list
  const verificationDonors = useMemo(() => {
    return (donors || []).filter((d) => {
      const name = (d.name || '').toLowerCase();
      const id = (d.id || '').toLowerCase();
      const email = (d.email || '').toLowerCase();
      const phone = (d.phone || '').toLowerCase();
      const dept = (d.department || '').toLowerCase();
      const batch = (d.studentBatch || '').toLowerCase();
      const query = (verificationSearch || '').toLowerCase().trim();

      const matchSearch =
        !query ||
        name.includes(query) ||
        id.includes(query) ||
        email.includes(query) ||
        phone.includes(query) ||
        dept.includes(query) ||
        batch.includes(query);

      let matchStatus = true;
      if (verificationStatusFilter === 'Pending') {
        matchStatus = d.verificationStatus === 'Pending';
      } else if (verificationStatusFilter === 'Verified') {
        matchStatus = d.verificationStatus === 'Verified';
      } else if (verificationStatusFilter === 'Rejected' || verificationStatusFilter === 'Unverified') {
        matchStatus = d.verificationStatus === 'Rejected' || d.verificationStatus === 'Unverified';
      }

      return matchSearch && matchStatus;
    });
  }, [donors, verificationSearch, verificationStatusFilter]);

  // Unified Real-Time Ledger: combines all Blood Requests (with full intake details) & standalone Donation Records
  const unifiedDonationLedger = useMemo(() => {
    const matchedRecordIds = new Set<string>();

    const requestRows = (requests || []).map((req) => {
      const matchedRec = (donationRecords || []).find(
        (rec) =>
          rec.requestId === req.id ||
          (rec.requestCode && req.requestCode && rec.requestCode.toLowerCase() === req.requestCode.toLowerCase())
      );
      if (matchedRec) matchedRecordIds.add(matchedRec.id);

      const lookupDonorId = req.confirmedDonorId || matchedRec?.donorId || req.matchedDonorIds?.[0];
      const matchedDonor = lookupDonorId
        ? donors.find((d) => d.id === lookupDonorId || d.donorId === lookupDonorId)
        : undefined;

      const isAdminArrangedOrCompleted =
        req.status === 'Completed' || req.status === 'Donation Confirmed';
      const arrangementStatusLabel = isAdminArrangedOrCompleted
        ? 'arranged/completed'
        : req.status;

      const latestUpdate = req.statusUpdates?.[0];

      return {
        id: `ledger-req-${req.id}`,
        kind: 'request' as const,
        sortTime: Date.parse(req.createdAt || req.updatedAt || '') || 0,
        requestId: req.id,
        requestCode: req.requestCode,
        submittedAt: req.createdAt,
        urgency: req.urgency,
        patientName: req.patientName || 'Not Provided',
        patientAge: req.patientAge,
        bloodGroup: req.bloodGroup,
        unitsRequired: req.unitsRequired || 1,
        hospitalName: req.hospitalName,
        hospitalCity: req.hospitalCity || 'Narowal',
        hospitalCampusArea: req.hospitalCampusArea || '',
        requiredDate: req.requiredDate || '',
        requiredTime: req.requiredTime || '',
        requesterName: req.requesterName || '',
        relationshipToPatient: req.relationshipToPatient || '',
        requesterPhone: req.requesterPhone || '',
        alternativePhone: req.alternativePhone || '',
        requesterEmail: req.requesterEmail || '',
        attendantBloodGroup: req.attendantBloodGroup || '',
        pickAndDropFacility: req.pickAndDropFacility || '',
        caseDescription: req.caseDescription || '',
        assignedCoordinatorName: req.assignedCoordinatorName || '',
        latestUpdatedBy: latestUpdate?.updatedBy || '',
        donationDate: matchedRec?.donationDate || '',
        donorId: (matchedDonor?.donorId || matchedRec?.donorId || req.confirmedDonorId || '').toUpperCase(),
        donorName: matchedRec?.donorName || matchedDonor?.name || '',
        donorBloodGroup: matchedRec?.donorBloodGroup || matchedDonor?.bloodGroup || '',
        donorPhone: matchedRec?.donorPhone || matchedDonor?.phone || '',
        donorCampusDept: matchedDonor?.department || matchedDonor?.campus || '',
        donationType: matchedRec?.donationType || (isAdminArrangedOrCompleted ? 'Whole Blood' : ''),
        unitsDonated: matchedRec?.units ?? (isAdminArrangedOrCompleted ? req.unitsRequired || 1 : 0),
        certificateId: matchedRec?.certificateId || '',
        verifiedBy:
          matchedRec?.verifiedBy ||
          (isAdminArrangedOrCompleted ? latestUpdate?.updatedBy || 'BDS Admin' : ''),
        rawRequestStatus: req.status,
        isArrangedOrCompleted: isAdminArrangedOrCompleted,
        arrangementStatusLabel,
      };
    });

    const standaloneRows = (donationRecords || [])
      .filter((rec) => !matchedRecordIds.has(rec.id))
      .map((rec) => {
        const matchedDonor = donors.find((d) => d.donorId === rec.donorId || d.id === rec.donorId);
        const isCompleted = rec.verificationStatus === 'Verified';
        const arrangementStatusLabel = isCompleted
          ? 'arranged/completed'
          : rec.verificationStatus || 'Pending';

        return {
          id: `ledger-rec-${rec.id}`,
          kind: 'donation' as const,
          sortTime: Date.parse(rec.createdAt || rec.donationDate || '') || 0,
          requestId: rec.requestId || '',
          requestCode: rec.requestCode || 'Campus Drive',
          submittedAt: rec.createdAt || rec.donationDate || '',
          urgency: 'Scheduled' as UrgencyLevel,
          patientName: rec.patientName || 'Campus Drive Collection',
          patientAge: undefined as number | undefined,
          bloodGroup: (rec.donorBloodGroup || matchedDonor?.bloodGroup || 'O+') as BloodGroup,
          unitsRequired: rec.units || 1,
          hospitalName: rec.hospitalOrVenue,
          hospitalCity: rec.hospitalCity || matchedDonor?.city || 'Narowal',
          hospitalCampusArea: matchedDonor?.campus || '',
          requiredDate: rec.donationDate,
          requiredTime: '',
          requesterName: 'Campus Drive / BDS Desk',
          relationshipToPatient: 'Society Drive',
          requesterPhone: rec.donorPhone || matchedDonor?.phone || '',
          alternativePhone: '',
          requesterEmail: matchedDonor?.email || '',
          attendantBloodGroup: '',
          pickAndDropFacility: '',
          caseDescription: rec.notes || 'Campus blood drive / verified donor log.',
          assignedCoordinatorName: rec.verifiedBy || '',
          latestUpdatedBy: rec.verifiedBy || '',
          donationDate: rec.donationDate,
          donorId: (matchedDonor?.donorId || rec.donorId || '').toUpperCase(),
          donorName: rec.donorName || matchedDonor?.name || 'Verified BDS Donor',
          donorBloodGroup: rec.donorBloodGroup || matchedDonor?.bloodGroup || '',
          donorPhone: rec.donorPhone || matchedDonor?.phone || '',
          donorCampusDept: matchedDonor?.department || matchedDonor?.campus || 'UET Narowal',
          donationType: rec.donationType || 'Whole Blood',
          unitsDonated: rec.units || 1,
          certificateId: rec.certificateId || '',
          verifiedBy: rec.verifiedBy || '',
          rawRequestStatus: rec.verificationStatus || 'Pending',
          isArrangedOrCompleted: isCompleted,
          arrangementStatusLabel,
        };
      });

    return [...requestRows, ...standaloneRows].sort((a, b) => b.sortTime - a.sortTime);
  }, [requests, donationRecords, donors]);

  const filteredDonationLedger = useMemo(() => {
    const query = (recordSearch || '').toLowerCase().trim();
    return unifiedDonationLedger.filter((row) => {
      const searchable = [
        row.requestCode,
        row.patientName,
        row.bloodGroup,
        row.urgency,
        row.hospitalName,
        row.hospitalCity,
        row.hospitalCampusArea,
        row.requesterName,
        row.relationshipToPatient,
        row.requesterPhone,
        row.alternativePhone,
        row.requesterEmail,
        row.attendantBloodGroup,
        row.pickAndDropFacility,
        row.caseDescription,
        row.assignedCoordinatorName,
        row.donorId,
        row.donorName,
        row.certificateId,
        row.arrangementStatusLabel,
      ]
        .join(' ')
        .toLowerCase();

      const matchSearch = !query || searchable.includes(query);
      const matchHosp =
        recordHospitalFilter === 'All'
          ? true
          : row.hospitalName.toLowerCase().includes(recordHospitalFilter.toLowerCase());
      const matchStatus =
        recordStatusFilter === 'All'
          ? true
          : recordStatusFilter === 'ArrangedCompleted'
          ? row.isArrangedOrCompleted
          : !row.isArrangedOrCompleted;

      return matchSearch && matchHosp && matchStatus;
    });
  }, [unifiedDonationLedger, recordSearch, recordHospitalFilter, recordStatusFilter]);

  // Download Complete Blood Requests & Donation Records in Excel Sheet Form (.xlsx)
  const exportDonationRecordsToExcel = () => {
    if (!filteredDonationLedger || filteredDonationLedger.length === 0) {
      showToast('No Records Found', 'There are no records to export with the current filter.', 'warning');
      return;
    }

    const excelRows = filteredDonationLedger.map((row, index) => ({
      'Sr #': index + 1,
      'Request / Record Code': row.requestCode || 'N/A',
      'Submitted Date & Time': row.submittedAt ? new Date(row.submittedAt).toLocaleString() : 'N/A',
      'Urgency Level': row.urgency || 'Urgent',
      'Patient Full Name': row.patientName || 'Not Provided',
      'Patient Age': row.patientAge ? `${row.patientAge}` : 'Not Provided',
      'Blood Group Needed': row.bloodGroup || 'N/A',
      'Units Required (Bags)': row.unitsRequired || 1,
      'Hospital / Transfusion Center': row.hospitalName || 'N/A',
      'Hospital City': row.hospitalCity || 'Narowal',
      'Ward / Campus Area': row.hospitalCampusArea || 'Not Provided',
      'Required Date': row.requiredDate || 'N/A',
      'Required Time / Window': row.requiredTime || 'As soon as possible',
      'Attendant / Contact Name': row.requesterName || 'N/A',
      'Relationship to Patient': row.relationshipToPatient || 'Not Provided',
      'Primary Phone (WhatsApp)': row.requesterPhone || 'N/A',
      'Alternative Contact Number': row.alternativePhone || 'Not Provided',
      'Attendant Email': row.requesterEmail || 'Not Provided',
      'Attendant Blood Group': row.attendantBloodGroup || 'Not Known',
      'Pick & Drop / Other Facility': row.pickAndDropFacility || 'None Specified',
      'Medical Case Summary / Cross-Match': row.caseDescription || 'Not Provided',
      'Assigned Coordinator': row.assignedCoordinatorName || 'Unassigned',
      'Donation Date': row.donationDate || (row.isArrangedOrCompleted ? row.requiredDate : 'Pending'),
      'Donor ID': row.donorId || 'Pending Match',
      'Donor Full Name': row.donorName || 'Pending Match',
      'Donor Blood Group': row.donorBloodGroup || '—',
      'Donor Phone': row.donorPhone || '—',
      'Donation Component': row.donationType || 'Whole Blood',
      'Units Donated (Bags)': row.unitsDonated || (row.isArrangedOrCompleted ? row.unitsRequired : 0),
      'Certificate ID': row.certificateId || '—',
      'Verified By': row.verifiedBy || '—',
      'Request / Arrangement Status': row.arrangementStatusLabel,
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelRows);

    worksheet['!cols'] = [
      { wch: 6 },  // Sr #
      { wch: 20 }, // Request / Record Code
      { wch: 22 }, // Submitted Date & Time
      { wch: 14 }, // Urgency Level
      { wch: 24 }, // Patient Full Name
      { wch: 13 }, // Patient Age
      { wch: 18 }, // Blood Group Needed
      { wch: 19 }, // Units Required (Bags)
      { wch: 34 }, // Hospital / Transfusion Center
      { wch: 15 }, // Hospital City
      { wch: 24 }, // Ward / Campus Area
      { wch: 14 }, // Required Date
      { wch: 24 }, // Required Time / Window
      { wch: 24 }, // Attendant / Contact Name
      { wch: 20 }, // Relationship to Patient
      { wch: 18 }, // Primary Phone (WhatsApp)
      { wch: 20 }, // Alternative Contact Number
      { wch: 26 }, // Attendant Email
      { wch: 20 }, // Attendant Blood Group
      { wch: 28 }, // Pick & Drop / Other Facility
      { wch: 42 }, // Medical Case Summary / Cross-Match
      { wch: 24 }, // Assigned Coordinator
      { wch: 14 }, // Donation Date
      { wch: 15 }, // Donor ID
      { wch: 22 }, // Donor Full Name
      { wch: 16 }, // Donor Blood Group
      { wch: 17 }, // Donor Phone
      { wch: 18 }, // Donation Component
      { wch: 18 }, // Units Donated (Bags)
      { wch: 20 }, // Certificate ID
      { wch: 26 }, // Verified By
      { wch: 26 }, // Request / Arrangement Status (LAST COLUMN)
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Requests & Donation Ledger');

    const todayStr = new Date().toISOString().split('T')[0];
    XLSX.writeFile(workbook, `BDS_UET_Narowal_Blood_Requests_&_Donations_${todayStr}.xlsx`);

    showToast(
      'Real-Time Excel Sheet Downloaded',
      `Exported ${excelRows.length} live records with all blood request details and arrangement statuses.`,
      'success'
    );
  };

  // Emergency Matching Results
  const matchingCompatibleDonors = useMemo(() => {
    const targetGroup =
      matchingSelectedRequest === 'custom'
        ? matchingTargetBloodGroup
        : requests.find((r) => r.id === matchingSelectedRequest)?.bloodGroup || 'O-';

    const acceptableGroups = COMPATIBILITY_DATA[targetGroup]?.canReceiveFrom || [];
    return (donors || []).filter(
      (d) => acceptableGroups.includes(d.bloodGroup) && d.availabilityStatus === 'Available'
    );
  }, [matchingSelectedRequest, matchingTargetBloodGroup, requests, donors]);

  // Guide (Article) Approval memo
  const pendingArticles = useMemo(() => {
    return (articles || []).filter((a) => (a.approvalStatus || 'approved') === 'pending');
  }, [articles]);

  const filteredArticles = useMemo(() => {
    return (articles || []).filter((a) => {
      const status = a.approvalStatus || 'approved';
      const matchStatus = guideStatusFilter === 'All' ? true : status === guideStatusFilter;
      const query = (guideSearch || '').toLowerCase();
      const matchSearch =
        !guideSearch ||
        (a.title || '').toLowerCase().includes(query) ||
        (a.author || '').toLowerCase().includes(query) ||
        (a.category || '').toLowerCase().includes(query) ||
        (a.tags && a.tags.some((t) => t.toLowerCase().includes(query)));
      return matchStatus && matchSearch;
    });
  }, [articles, guideStatusFilter, guideSearch]);

  // Contact Inquiries memo
  const newContactMessagesCount = useMemo(() => {
    return (contactMessages || []).filter((m) => m.status === 'New').length;
  }, [contactMessages]);

  const filteredContactMessages = useMemo(() => {
    return (contactMessages || []).filter((m) => {
      const matchStatus = contactStatusFilter === 'All' ? true : m.status === contactStatusFilter;
      const query = (contactSearch || '').toLowerCase();
      const matchSearch =
        !contactSearch ||
        (m.name || '').toLowerCase().includes(query) ||
        (m.subject || '').toLowerCase().includes(query) ||
        (m.message || '').toLowerCase().includes(query) ||
        (m.email || '').toLowerCase().includes(query);
      return matchStatus && matchSearch;
    });
  }, [contactMessages, contactStatusFilter, contactSearch]);

  // Team Management Memo
  const filteredTeamMembers = useMemo(() => {
    return teamMembers.filter((m) => {
      if (teamRoleFilter !== 'All' && !m.role.toLowerCase().includes(teamRoleFilter.toLowerCase())) {
        return false;
      }
      if (teamShiftFilter !== 'All' && m.shiftStatus !== teamShiftFilter) {
        return false;
      }
      if (!teamSearch.trim()) return true;
      const q = teamSearch.toLowerCase();
      return (
        m.name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.department.toLowerCase().includes(q) ||
        m.phone.includes(q) ||
        m.bloodGroup.toLowerCase().includes(q) ||
        m.station.toLowerCase().includes(q)
      );
    });
  }, [teamMembers, teamSearch, teamRoleFilter, teamShiftFilter]);

  const filteredAdmins = useMemo(() => {
    return (admins || []).filter((a) => {
      const effectiveStatus = a.status || 'Active';
      if (adminStatusFilter !== 'All' && effectiveStatus !== adminStatusFilter) {
        return false;
      }
      if (!adminSearch.trim()) return true;
      const q = adminSearch.toLowerCase();
      return (
        a.name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        (a.specialId || '').toLowerCase().includes(q) ||
        (a.designation || '').toLowerCase().includes(q) ||
        (a.department || '').toLowerCase().includes(q)
      );
    });
  }, [admins, adminSearch, adminStatusFilter]);

  const pendingTeamAccounts = useMemo(
    () => (teamAccounts || []).filter((t) => (t.verificationStatus || 'Pending') === 'Pending'),
    [teamAccounts]
  );

  const verifiedTeamAccounts = useMemo(
    () => (teamAccounts || []).filter((t) => t.verificationStatus === 'Verified'),
    [teamAccounts]
  );

  const rejectedTeamAccounts = useMemo(
    () =>
      (teamAccounts || []).filter(
        (t) => t.verificationStatus === 'Rejected' || t.verificationStatus === 'Unverified'
      ),
    [teamAccounts]
  );

  const filteredTeamAccounts = useMemo(() => {
    return (teamAccounts || []).filter((t) => {
      const status = t.verificationStatus || 'Pending';
      if (teamAccountStatusFilter === 'Pending' && status !== 'Pending') return false;
      if (teamAccountStatusFilter === 'Verified' && status !== 'Verified') return false;
      if (
        teamAccountStatusFilter === 'Rejected' &&
        status !== 'Rejected' &&
        status !== 'Unverified'
      ) {
        return false;
      }
      if (!teamAccountSearch.trim()) return true;
      const q = teamAccountSearch.toLowerCase();
      return (
        t.name.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        (t.specialId || '').toLowerCase().includes(q) ||
        (t.department || '').toLowerCase().includes(q) ||
        (t.phone || '').includes(q)
      );
    });
  }, [teamAccounts, teamAccountStatusFilter, teamAccountSearch]);

  // Volunteers memo
  const volunteerPendingCount = useMemo(() => {
    return (volunteers || []).filter((v) => v.status === 'Pending Review').length;
  }, [volunteers]);

  const filteredVolunteers = useMemo(() => {
    return (volunteers || []).filter((v) => {
      const matchStatus =
        volunteerStatusFilter === 'All'
          ? true
          : volunteerStatusFilter === 'Approved'
          ? v.status === 'Approved' || v.status === 'Active Coordinator'
          : v.status === volunteerStatusFilter;

      const query = (volunteerSearch || '').toLowerCase().trim();
      const matchSearch =
        !query ||
        (v.name || '').toLowerCase().includes(query) ||
        (v.email || '').toLowerCase().includes(query) ||
        (v.phone || '').includes(query) ||
        (v.department || '').toLowerCase().includes(query) ||
        (v.batch || '').toLowerCase().includes(query) ||
        (v.campus || '').toLowerCase().includes(query) ||
        (v.preferredRole || '').toLowerCase().includes(query) ||
        (v.skills && v.skills.some((s) => s.toLowerCase().includes(query)));

      return matchStatus && matchSearch;
    });
  }, [volunteers, volunteerStatusFilter, volunteerSearch]);

  // Real-time notifications filtering for Header Popover & Tab (always newest first)
  const filteredDropdownNotifications = useMemo(() => {
    const base =
      notifDropdownFilter === 'All'
        ? [...(notifications || [])]
        : (notifications || []).filter((n) => {
            const meta = getNotificationMeta(n);
            if (notifDropdownFilter === 'Donors') return meta.tab === 'donor-verification' || meta.tab === 'donor-management';
            if (notifDropdownFilter === 'Requests') return meta.tab === 'requests' || meta.tab === 'emergency-matching' || meta.tab === 'donation-verifications';
            if (notifDropdownFilter === 'Volunteers') return meta.tab === 'volunteers';
            if (notifDropdownFilter === 'Articles') return meta.tab === 'guide-approvals';
            if (notifDropdownFilter === 'Gallery') return meta.tab === 'gallery-management';
            if (notifDropdownFilter === 'Inquiries') return meta.tab === 'contact-inquiries';
            return true;
          });
    return base.sort(
      (a, b) => parseNotificationTimestampMs(b.timestamp) - parseNotificationTimestampMs(a.timestamp)
    );
  }, [notifications, notifDropdownFilter]);

  const filteredTabNotifications = useMemo(() => {
    const base =
      notifTabFilter === 'All'
        ? [...(notifications || [])]
        : (notifications || []).filter((n) => {
            const meta = getNotificationMeta(n);
            if (notifTabFilter === 'Donors') return meta.tab === 'donor-verification' || meta.tab === 'donor-management';
            if (notifTabFilter === 'Requests') return meta.tab === 'requests' || meta.tab === 'emergency-matching' || meta.tab === 'donation-verifications';
            if (notifTabFilter === 'Volunteers') return meta.tab === 'volunteers';
            if (notifTabFilter === 'Articles') return meta.tab === 'guide-approvals';
            if (notifTabFilter === 'Gallery') return meta.tab === 'gallery-management';
            if (notifTabFilter === 'Inquiries') return meta.tab === 'contact-inquiries';
            return true;
          });
    return base.sort(
      (a, b) => parseNotificationTimestampMs(b.timestamp) - parseNotificationTimestampMs(a.timestamp)
    );
  }, [notifications, notifTabFilter]);

  // Volunteer Review Handlers
  const handleApproveVolunteer = (vol: Volunteer) => {
    approveVolunteer(vol.id, 'Application evaluated and approved by administrative desk.');
    if (selectedVolunteerForView && selectedVolunteerForView.id === vol.id) {
      setSelectedVolunteerForView({
        ...selectedVolunteerForView,
        status: 'Approved',
        reviewedBy: currentUser ? `${currentUser.name} (${currentUser.role})` : 'BDS Admin',
        reviewedAt: new Date().toISOString(),
      });
    }
  };

  const handleOpenRejectVolunteerModal = (vol: Volunteer) => {
    setVolunteerToReject(vol);
    setVolunteerRejectReasonOption('not_accepting');
    setVolunteerCustomReasonText('');
    setVolunteerRejectModalOpen(true);
  };

  const handleConfirmRejectVolunteer = () => {
    if (!volunteerToReject) return;
    let reason = 'We are not accepting these applications right now';
    if (volunteerRejectReasonOption === 'not_accepting') {
      reason = 'We are not accepting these applications right now';
    } else if (volunteerRejectReasonOption === 'roster_full') {
      reason = 'Thank you for your interest in BDS UET Narowal. We are currently not accepting new volunteer applications as our semester roster is full.';
    } else if (volunteerRejectReasonOption === 'prerequisites') {
      reason = 'Application does not currently match departmental requirements or active coordinator availability shifts for this session.';
    } else if (volunteerRejectReasonOption === 'custom') {
      reason = volunteerCustomReasonText.trim() || 'We are not accepting these applications right now';
    }

    rejectVolunteer(volunteerToReject.id, reason);
    if (selectedVolunteerForView && selectedVolunteerForView.id === volunteerToReject.id) {
      setSelectedVolunteerForView({
        ...selectedVolunteerForView,
        status: 'Rejected',
        rejectionReason: reason,
        reviewedBy: currentUser ? currentUser.name : 'BDS Admin',
        reviewedAt: new Date().toISOString(),
      });
    }
    setVolunteerRejectModalOpen(false);
    setVolunteerToReject(null);
  };

  // Donor Application Review & Verification Handlers
  const handleVerifyDonorWithNotes = (donor: Donor, customNotes?: string) => {
    const notes = customNotes !== undefined ? customNotes : donorReviewNotes;
    verifyDonor(donor.id, 'Verified', notes || 'Application reviewed and certified by BDS Administration.');
    if (selectedDonorForReview && selectedDonorForReview.id === donor.id) {
      setSelectedDonorForReview({
        ...selectedDonorForReview,
        verificationStatus: 'Verified',
        verifiedBy: currentUser ? `${currentUser.name} (${currentUser.role})` : 'BDS Coordinator',
        verifiedAt: new Date().toISOString(),
        verificationNotes: notes || 'Application reviewed and certified by BDS Administration.',
      });
    }
  };

  const handleOpenUnverifyDonorModal = (donor: Donor) => {
    setDonorToUnverify(donor);
    setDonorUnverifyReasonOption('medical_deferral');
    setDonorCustomUnverifyReason('');
    setDonorUnverifyModalOpen(true);
  };

  const handleConfirmUnverifyDonor = () => {
    if (!donorToUnverify) return;
    let reason = 'Medical criteria or health screening deferral';
    if (donorUnverifyReasonOption === 'medical_deferral') {
      reason = 'Health screening deferral: Temporary clinical deferral based on health/medication screening.';
    } else if (donorUnverifyReasonOption === 'incomplete_credentials') {
      reason = 'University affiliation or roll number verification unconfirmed.';
    } else if (donorUnverifyReasonOption === 'contact_unreachable') {
      reason = 'Emergency contact telephone numbers could not be validated for on-call readiness.';
    } else if (donorUnverifyReasonOption === 'custom') {
      reason = donorCustomUnverifyReason.trim() || 'Administrative status update / unverified by coordinator.';
    }

    verifyDonor(donorToUnverify.id, 'Unverified', reason);
    if (selectedDonorForReview && selectedDonorForReview.id === donorToUnverify.id) {
      setSelectedDonorForReview({
        ...selectedDonorForReview,
        verificationStatus: 'Unverified',
        verificationNotes: reason,
      });
    }
    setDonorUnverifyModalOpen(false);
    setDonorToUnverify(null);
  };

  // Team Management Handlers
  const handleOpenAddMemberModal = () => {
    setEditingMember(null);
    setFormMemberName('');
    setFormMemberRole('Emergency Coordinator');
    setFormMemberDept('Department of Computer Science');
    setFormMemberSession('Session 2023-2027');
    setFormMemberBloodGroup('O+');
    setFormMemberPhone('+92 300 ');
    setFormMemberEmail('');
    setFormMemberStation('Emergency Dispatch & Hospital Liaison Desk');
    setFormMemberShift('On Duty');
    setMemberModalOpen(true);
  };

  const handleOpenEditMemberModal = (member: SocietyTeamMember) => {
    setEditingMember(member);
    setFormMemberName(member.name);
    setFormMemberRole(member.role);
    setFormMemberDept(member.department);
    setFormMemberSession(member.session);
    setFormMemberBloodGroup(member.bloodGroup);
    setFormMemberPhone(member.phone);
    setFormMemberEmail(member.email);
    setFormMemberStation(member.station);
    setFormMemberShift(member.shiftStatus);
    setMemberModalOpen(true);
  };

  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formMemberName.trim()) {
      showToast('Validation Error', 'Please enter the member full name.', 'error');
      return;
    }

    if (editingMember) {
      setTeamMembers((prev) =>
        prev.map((m) =>
          m.id === editingMember.id
            ? {
                ...m,
                name: formMemberName,
                role: formMemberRole,
                department: formMemberDept,
                session: formMemberSession,
                bloodGroup: formMemberBloodGroup,
                phone: formMemberPhone,
                email: formMemberEmail,
                station: formMemberStation,
                shiftStatus: formMemberShift,
              }
            : m
        )
      );
      showToast('Team Member Updated', `${formMemberName}'s profile and duty shift updated.`, 'success');
    } else {
      const newMember: SocietyTeamMember = {
        id: `tm-${Date.now()}`,
        name: formMemberName,
        role: formMemberRole,
        department: formMemberDept,
        session: formMemberSession,
        campus: 'UET Narowal Campus',
        bloodGroup: formMemberBloodGroup,
        phone: formMemberPhone,
        email: formMemberEmail || `${formMemberName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@narowal.uet.edu.pk`,
        shiftStatus: formMemberShift,
        station: formMemberStation,
        avatarBg: 'from-red-600 to-rose-900',
      };
      setTeamMembers((prev) => [newMember, ...prev]);
      showToast('Team Member Added', `${formMemberName} registered into society team leadership.`, 'success');
    }
    setMemberModalOpen(false);
  };

  const handleToggleMemberShift = (memberId: string) => {
    setTeamMembers((prev) =>
      prev.map((m) => {
        if (m.id === memberId) {
          const nextShift = m.shiftStatus === 'On Duty' ? 'Off Duty' : 'On Duty';
          showToast(
            'Shift Status Toggled',
            `${m.name} is now marked ${nextShift}.`,
            nextShift === 'On Duty' ? 'success' : 'info'
          );
          return { ...m, shiftStatus: nextShift };
        }
        return m;
      })
    );
  };

  const handleDeleteMember = (memberId: string, memberName: string) => {
    setTeamMembers((prev) => prev.filter((m) => m.id !== memberId));
    showToast('Member Removed', `${memberName} removed from active team roster.`, 'info');
  };

  // Public Core Team Handlers (Admin Console -> TeamPage)
  const filteredCoreTeamMembers = useMemo(() => {
    const q = coreSearch.trim().toLowerCase();
    return (coreTeamMembers || []).filter((m) => {
      const matchesSection = coreSectionFilter === 'all' || m.section === coreSectionFilter;
      const matchesQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.department.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q);
      return matchesSection && matchesQuery;
    });
  }, [coreTeamMembers, coreSectionFilter, coreSearch]);

  const handleOpenAddCoreMember = (defaultSection: CoreTeamSection = 'core') => {
    setEditingCoreMember(null);
    setCoreName('');
    setCoreRole(
      defaultSection === 'leadership'
        ? 'Executive Advisor'
        : defaultSection === 'secretariat'
        ? 'Assistant Secretary'
        : defaultSection === 'operations'
        ? 'Media Secretary'
        : defaultSection === 'outreach'
        ? 'Director BMT'
        : defaultSection === 'wing-1'
        ? 'Operations Lead'
        : defaultSection === 'wing-2'
        ? 'Emergency Lead'
        : defaultSection === 'wing-3'
        ? 'Outreach Lead'
        : 'Director Operations'
    );
    setCoreSection(defaultSection);
    setCoreDept('Department of Computer Science');
    setCoreSession('Session 2023-2027');
    setCoreBloodGroup('O+');
    setCorePhoto('');
    setCoreBio('Coordinates student blood donation drives, donor outreach, and campus welfare initiatives at BDS UET Narowal.');
    setCoreEmail('');
    setCorePhone('+92 300 ');
    setCoreLinkedin('https://linkedin.com');
    setCoreInstagram('https://instagram.com');
    setCoreTwitter('https://twitter.com');
    setCoreMemberModalOpen(true);
  };

  const handleOpenEditCoreMember = (member: CoreTeamMember) => {
    setEditingCoreMember(member);
    setCoreName(member.name);
    setCoreRole(member.role);
    setCoreSection(member.section);
    setCoreDept(member.department);
    setCoreSession(member.session);
    setCoreBloodGroup(member.bloodGroup);
    setCorePhoto(member.photo || '');
    setCoreBio(member.bio || '');
    setCoreEmail(member.email || '');
    setCorePhone(member.phone || '');
    setCoreLinkedin(member.linkedin || '');
    setCoreInstagram(member.instagram || '');
    setCoreTwitter(member.twitter || '');
    setCoreMemberModalOpen(true);
  };

  const handleCorePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 900);
      setCorePhoto(dataUrl);
      showToast('Portrait Loaded', 'Preview updated. Click Save to publish on the Team page.', 'info');
    } catch (err) {
      showToast(
        'Upload Failed',
        err instanceof Error ? err.message : 'Could not read image file.',
        'error'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleQuickCorePhotoUpload = async (
    member: CoreTeamMember,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 900);
      updateCoreTeamMember(member.id, { photo: dataUrl });
    } catch (err) {
      showToast(
        'Upload Failed',
        err instanceof Error ? err.message : 'Could not read image file.',
        'error'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveCoreMember = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = coreName.trim();
    const cleanRole = coreRole.trim();
    if (!cleanName || !cleanRole) {
      showToast('Missing Details', 'Please provide both Full Name and Role/Designation.', 'warning');
      return;
    }

    const fallbackEmail = `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@narowal.uet.edu.pk`;
    const payload = {
      name: cleanName,
      role: cleanRole,
      section: coreSection,
      department: coreDept.trim() || 'UET Narowal Campus',
      session: coreSession.trim() || 'BDS Executive Team',
      bloodGroup: coreBloodGroup,
      photo: corePhoto.trim(),
      bio:
        coreBio.trim() ||
        'Leads campus blood donor coordination and student outreach initiatives at BDS UET Narowal.',
      email: coreEmail.trim() || fallbackEmail,
      phone: corePhone.trim() || '+92 300 0000000',
      linkedin: coreLinkedin.trim() || undefined,
      instagram: coreInstagram.trim() || undefined,
      twitter: coreTwitter.trim() || undefined,
    };

    if (editingCoreMember) {
      updateCoreTeamMember(editingCoreMember.id, payload);
    } else {
      addCoreTeamMember(payload);
    }
    setCoreMemberModalOpen(false);
    setEditingCoreMember(null);
  };

  // Admin Management Handlers (Admin Console Only)
  const createSuggestedAdminId = () => {
    return generateNextSequentialId(
      'BDS-A-',
      (admins || []).map((a) => a.specialId)
    );
  };

  const handleOpenAddAdminModal = () => {
    if (!isAdmin) return;
    setEditingAdmin(null);
    setFormAdminName('');
    setFormAdminEmail('');
    setFormAdminPhone('+92 300 ');
    setFormAdminDesignation('Executive Administrator');
    setFormAdminDept('Executive Council, UET Narowal');
    setFormAdminCampus('UET Narowal Campus');
    setFormAdminSpecialId(createSuggestedAdminId());
    setFormAdminPassword('');
    setShowAdminPassword(false);
    setAdminFormError('');
    setAdminModalOpen(true);
  };

  const handleOpenEditAdminModal = (admin: UserType) => {
    if (!isAdmin) return;
    setEditingAdmin(admin);
    setFormAdminName(admin.name);
    setFormAdminEmail(admin.email);
    setFormAdminPhone(admin.phone || '+92 300 ');
    setFormAdminDesignation(admin.designation || 'Executive Administrator');
    setFormAdminDept(admin.department || 'Executive Council, UET Narowal');
    setFormAdminCampus(admin.campus || 'UET Narowal Campus');
    setFormAdminSpecialId(admin.specialId || createSuggestedAdminId());
    setFormAdminPassword('');
    setShowAdminPassword(false);
    setAdminFormError('');
    setAdminModalOpen(true);
  };

  const handleSaveAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setAdminFormError('');

    if (!formAdminName.trim() || !formAdminEmail.trim() || !formAdminPhone.trim()) {
      setAdminFormError('Please fill in the administrator name, email address, and phone number.');
      return;
    }

    if (!formAdminSpecialId.trim()) {
      setAdminFormError('Executive Admin ID is required for portal login verification.');
      return;
    }

    if (!editingAdmin && formAdminPassword.length < 6) {
      setAdminFormError('Please set an initial password of at least 6 characters.');
      return;
    }

    if (editingAdmin && formAdminPassword && formAdminPassword.length < 6) {
      setAdminFormError('New password must be at least 6 characters.');
      return;
    }

    setIsSavingAdmin(true);
    try {
      if (editingAdmin) {
        const duplicateEmail = admins.some(
          (a) => a.id !== editingAdmin.id && a.email.toLowerCase() === formAdminEmail.trim().toLowerCase()
        );
        if (duplicateEmail) {
          setAdminFormError(`Email "${formAdminEmail.trim()}" is already assigned to another admin.`);
          setIsSavingAdmin(false);
          return;
        }
        const duplicateId = admins.some(
          (a) =>
            a.id !== editingAdmin.id &&
            a.specialId?.toUpperCase() === formAdminSpecialId.trim().toUpperCase()
        );
        if (duplicateId) {
          setAdminFormError(`Admin ID "${formAdminSpecialId.trim().toUpperCase()}" is already in use.`);
          setIsSavingAdmin(false);
          return;
        }

        await updateAdmin(editingAdmin.id, {
          name: formAdminName.trim(),
          email: formAdminEmail.trim().toLowerCase(),
          phone: formAdminPhone.trim(),
          designation: formAdminDesignation.trim() || 'Executive Administrator',
          department: formAdminDept.trim() || 'Executive Council, UET Narowal',
          campus: formAdminCampus.trim() || 'UET Narowal Campus',
          specialId: formAdminSpecialId.trim().toUpperCase(),
          ...(formAdminPassword ? { password: formAdminPassword } : {}),
        });
        setAdminModalOpen(false);
      } else {
        const res = await addAdmin({
          name: formAdminName.trim(),
          email: formAdminEmail.trim(),
          phone: formAdminPhone.trim(),
          designation: formAdminDesignation.trim() || 'Executive Administrator',
          department: formAdminDept.trim() || 'Executive Council, UET Narowal',
          campus: formAdminCampus.trim() || 'UET Narowal Campus',
          specialId: formAdminSpecialId.trim().toUpperCase(),
          password: formAdminPassword,
        });
        if (!res.success) {
          setAdminFormError(res.error || 'Could not create administrator account.');
          setIsSavingAdmin(false);
          return;
        }
        setAdminModalOpen(false);
      }
    } finally {
      setIsSavingAdmin(false);
    }
  };

  const handleCopyAdminId = async (adminIdCode: string) => {
    try {
      await navigator.clipboard.writeText(adminIdCode);
      showToast('Admin ID Copied', `${adminIdCode} copied to clipboard.`, 'info');
    } catch {
      showToast('Admin ID', `Executive Admin ID: ${adminIdCode}`, 'info');
    }
  };

  // Team Member Verification & Coordinator ID Issuance (Admin Only)
  const createSuggestedCoordinatorId = () => {
    return generateNextSequentialId(
      'BDS-T-',
      (teamAccounts || []).map((t) => t.specialId)
    );
  };

  const handleOpenVerifyTeamModal = (account: UserType) => {
    if (!isAdmin) return;
    setTeamVerifyModalAccount(account);
    setTeamVerifyCustomId(account.specialId || createSuggestedCoordinatorId());
    setTeamVerifyNotes('Team coordinator profile verified and approved by BDS Administration.');
    setTeamVerifyError('');
  };

  const handleConfirmVerifyTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !teamVerifyModalAccount) return;
    setTeamVerifyError('');

    if (!teamVerifyCustomId.trim()) {
      setTeamVerifyError('Please enter or generate a unique Team Coordinator ID.');
      return;
    }

    setIsVerifyingTeam(true);
    try {
      const res = await verifyTeamAccount(
        teamVerifyModalAccount.id,
        'Verified',
        teamVerifyCustomId.trim().toUpperCase(),
        teamVerifyNotes.trim() || undefined
      );
      if (!res.success) {
        setTeamVerifyError(res.error || 'Could not verify team member.');
        return;
      }
      setTeamVerifyModalAccount(null);
    } finally {
      setIsVerifyingTeam(false);
    }
  };

  const handleConfirmRejectTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !teamRejectModalAccount) return;
    await verifyTeamAccount(
      teamRejectModalAccount.id,
      'Rejected',
      undefined,
      teamRejectReason.trim() || 'Application declined by BDS Administration.'
    );
    setTeamRejectModalAccount(null);
    setTeamRejectReason('');
  };

  const handleCopyTeamId = async (coordIdCode: string) => {
    try {
      await navigator.clipboard.writeText(coordIdCode);
      showToast('Coordinator ID Copied', `${coordIdCode} copied to clipboard.`, 'info');
    } catch {
      showToast('Coordinator ID', `Team Coordinator ID: ${coordIdCode}`, 'info');
    }
  };

  // Handle Refresh from Supabase
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshFromSupabase();
      showToast('Data Synchronized', 'Emergency requests and donor database up to date.', 'info');
    } catch {
      showToast('Sync Failed', 'Could not refresh remote data. Displaying cached records.', 'error');
    } finally {
      setIsRefreshing(false);
    }
  };

  // Submit New Emergency Blood Request
  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientName.trim() || !newRequesterPhone.trim()) {
      showToast('Validation Error', 'Please enter patient name and contact phone.', 'error');
      return;
    }

    setIsSubmittingRequest(true);
    try {
      const newReq = await addBloodRequest({
        patientName: newPatientName.trim(),
        patientAge: parseInt(newPatientAge, 10) || 30,
        requesterName: newRequesterName.trim() || 'Attendant',
        requesterPhone: newRequesterPhone.trim(),
        bloodGroup: newBloodGroup,
        unitsRequired: newUnits,
        hospitalName: newHospital,
        hospitalCity: newHospitalCity,
        hospitalCampusArea: 'Narowal District',
        urgency: newUrgency,
        requiredDate: newRequiredDate,
        requiredTime: newRequiredTime,
        caseDescription: newCaseDesc,
        status: 'Donor Search Active',
        assignedCoordinatorId: coordinatorInfo.id,
        assignedCoordinatorName: coordinatorInfo.name,
      });

      showToast(
        'Emergency Request Dispatched',
        `Request ${newReq.requestCode} logged. Matching ${newBloodGroup} donors found.`,
        'success'
      );
      setNewRequestModalOpen(false);
      setNewPatientName('');
      setNewRequesterPhone('');
    } catch (err: any) {
      showToast('Error', err?.message || 'Failed to dispatch request.', 'error');
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  // Handle Verifying a Donation Record
  const handleVerifyDonation = async (record: DonationRecord) => {
    const cert =
      customCertificateId.trim() ||
      `BDS-CERT-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

    try {
      await addDonationRecord({
        ...record,
        verificationStatus: 'Verified',
        verifiedBy: `${coordinatorInfo.name} (BDS Coordinator)`,
        verifiedAt: new Date().toISOString(),
        certificateId: cert,
        notes: verificationNotes || record.notes,
      });

      showToast(
        'Donation Verified',
        `Official Certificate ${cert} issued for donor ${record.donorId.toUpperCase()}.`,
        'success'
      );
      setVerifyDonationModalOpen(false);
      setSelectedDonationForVerification(null);
    } catch {
      showToast('Verification Failed', 'Failed to update record in database.', 'error');
    }
  };

  // Handle Saving Coordinator / Admin Profile with Real-Time Persistence
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileCity.trim()) {
      showToast('Validation Error', 'Location (City) is compulsory.', 'warning');
      return;
    }
    if (!profileEmail.trim() || !profilePhone.trim()) {
      showToast('Validation Error', 'Official Email Address and Hotline Phone are required.', 'warning');
      return;
    }
    setIsSavingProfile(true);
    try {
      await updateCurrentUserProfile({
        name: profileName.trim(),
        email: profileEmail.trim(),
        phone: profilePhone.trim(),
        altPhone: profileAltPhone.trim(),
        city: profileCity.trim(),
        campus: profileCampus.trim(),
        department: profileDepartment.trim(),
        socialLink: profileSocialLink.trim(),
        station: profileStation.trim(),
        syncToSiteContact: syncProfileToWebsite,
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Handle Saving Public Website Contact Email & Hotlines (Live across Contact Page, Footer, Banner, Map)
  const handleSaveSiteContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteOfficialEmail.trim() || !sitePrimaryPhone.trim()) {
      showToast(
        'Validation Error',
        'Official Website Email and Primary 24/7 Hotline Phone are required.',
        'warning'
      );
      return;
    }
    setIsSavingSiteContact(true);
    try {
      await updateSiteContact({
        officialEmail: siteOfficialEmail.trim(),
        primaryPhone: sitePrimaryPhone.trim(),
        secondaryPhone: siteSecondaryPhone.trim(),
        tertiaryPhone: siteTertiaryPhone.trim(),
        campusLocation: siteCampusLocation.trim(),
      });
    } finally {
      setIsSavingSiteContact(false);
    }
  };

  // Generate WhatsApp message for donor dispatch
  const generateWhatsAppUrl = (phone: string, requestInfo?: { bloodGroup: string; hospital: string; units: number; code?: string }) => {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const bg = requestInfo?.bloodGroup || 'Blood';
    const hosp = requestInfo?.hospital || 'DHQ Hospital Narowal';
    const units = requestInfo?.units || 1;
    const message = `Assalam-o-Alaikum! BDS UET Narowal Emergency Dispatch Desk here. Critical requirement for ${bg} blood at ${hosp} (${units} units). Are you available to donate today? Please reply ASAP or call our emergency desk at ${siteContact.primaryPhone}. Case ID: ${requestInfo?.code || 'BDS-EMERGENCY'}`;
    return `https://wa.me/${cleanPhone.startsWith('92') ? cleanPhone : '92' + cleanPhone.replace(/^0/, '')}?text=${encodeURIComponent(
      message
    )}`;
  };

  const toggleNavGroup = (groupId: string) => {
    setExpandedNavGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const seenAlertsStorageKey = `bds_uet_seen_nav_alerts_${isAdmin ? 'admin' : 'team'}_${currentUser?.id || 'guest'}`;

  const [seenAlertKeysByTab, setSeenAlertKeysByTab] = useState<Partial<Record<TeamTab, string[]>>>(() => {
    try {
      const saved = localStorage.getItem(seenAlertsStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(seenAlertsStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          setSeenAlertKeysByTab(parsed);
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setSeenAlertKeysByTab({});
  }, [seenAlertsStorageKey]);

  const unreadNotifIdsByTab = useMemo(() => {
    const idsByTab: Partial<Record<TeamTab, string[]>> = {};
    for (const n of notifications || []) {
      if (n.read) continue;
      const meta = getNotificationMeta(n);
      if (!idsByTab[meta.tab]) idsByTab[meta.tab] = [];
      idsByTab[meta.tab]!.push(n.id);
    }
    return idsByTab;
  }, [notifications]);

  const unreadNotifCountsByTab = useMemo(() => {
    const counts: Partial<Record<TeamTab, number>> = {};
    for (const [tab, ids] of Object.entries(unreadNotifIdsByTab) as [TeamTab, string[]][]) {
      counts[tab] = ids.length;
    }
    return counts;
  }, [unreadNotifIdsByTab]);

  const activeAlertKeysByTab = useMemo<Partial<Record<TeamTab, string[]>>>(() => {
    const keysFor = (tab: TeamTab, extra: string[] = []): string[] => {
      const notifKeys = (unreadNotifIdsByTab[tab] || []).map((id) => `notif:${id}`);
      return [...extra, ...notifKeys];
    };

    return {
      'donor-management': keysFor('donor-management'),
      'donor-verification': keysFor(
        'donor-verification',
        pendingDonors.map((d) => `donor:${d.id}`)
      ),
      'donors-directory': keysFor('donors-directory'),
      requests: keysFor(
        'requests',
        activeRequests.map((r) => `req:${r.id}`)
      ),
      'emergency-matching': keysFor(
        'emergency-matching',
        criticalRequests.map((r) => `crit:${r.id}`)
      ),
      'donation-record': keysFor('donation-record'),
      drives: keysFor('drives'),
      'gallery-management': keysFor(
        'gallery-management',
        pendingGallerySubmissions.map((g) => `gal:${g.id}`)
      ),
      'guide-approvals': keysFor(
        'guide-approvals',
        pendingArticles.map((a) => `art:${a.id}`)
      ),
      'donation-verifications': keysFor(
        'donation-verifications',
        pendingDonationRecords.map((r) => `donrec:${r.id}`)
      ),
      volunteers: keysFor(
        'volunteers',
        (volunteers || [])
          .filter((v) => v.status === 'Pending Review')
          .map((v) => `vol:${v.id}`)
      ),
      'contact-inquiries': keysFor(
        'contact-inquiries',
        (contactMessages || [])
          .filter((m) => m.status === 'New')
          .map((m) => `msg:${m.id}`)
      ),
      'team-management': keysFor(
        'team-management',
        isAdmin ? pendingTeamAccounts.map((t) => `team:${t.id}`) : []
      ),
      'admin-management': keysFor('admin-management'),
    };
  }, [
    unreadNotifIdsByTab,
    pendingDonors,
    activeRequests,
    criticalRequests,
    pendingGallerySubmissions,
    pendingArticles,
    pendingDonationRecords,
    volunteers,
    contactMessages,
    pendingTeamAccounts,
    isAdmin,
  ]);

  const markTabNotificationsVisited = useCallback(
    (tab: TeamTab) => {
      const currentKeys = activeAlertKeysByTab[tab] || [];
      if (currentKeys.length > 0) {
        setSeenAlertKeysByTab((prev) => {
          const existing = prev[tab] || [];
          const existingSet = new Set(existing);
          const additions = currentKeys.filter((k) => !existingSet.has(k));
          if (additions.length === 0) return prev;
          const nextForTab = [...existing, ...additions].slice(-300);
          const next = { ...prev, [tab]: nextForTab };
          try {
            localStorage.setItem(seenAlertsStorageKey, JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
          return next;
        });
      }

      const unreadIds = unreadNotifIdsByTab[tab] || [];
      for (const notifId of unreadIds) {
        markNotificationRead(notifId);
      }
    },
    [activeAlertKeysByTab, unreadNotifIdsByTab, markNotificationRead, seenAlertsStorageKey]
  );

  const hasUnseenTabAlert = useCallback(
    (tab: TeamTab): boolean => {
      const currentKeys = activeAlertKeysByTab[tab] || [];
      if (currentKeys.length === 0) return false;
      const seenSet = new Set(seenAlertKeysByTab[tab] || []);
      return currentKeys.some((k) => !seenSet.has(k));
    },
    [activeAlertKeysByTab, seenAlertKeysByTab]
  );

  const prevActiveTabRef = useRef<TeamTab>(activeTab);
  useEffect(() => {
    if (prevActiveTabRef.current !== activeTab) {
      prevActiveTabRef.current = activeTab;
      markTabNotificationsVisited(activeTab);
    }
  }, [activeTab, markTabNotificationsVisited]);

  interface SidebarNavItem {
    id: TeamTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    badgeColor?: string;
    hasNotification?: boolean;
  }

  interface SidebarNavGroup {
    id: string;
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    items: SidebarNavItem[];
  }

  const topNavItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  ];

  const navGroups: SidebarNavGroup[] = [
    {
      id: 'donors-registry',
      title: 'Donors & Registry',
      icon: Users,
      items: [
        {
          id: 'donor-management',
          label: 'Donor management',
          icon: SlidersHorizontal,
          badge: donors.length > 0 ? donors.length : undefined,
          hasNotification: hasUnseenTabAlert('donor-management'),
        },
        {
          id: 'donor-verification',
          label: 'Donor verification',
          icon: UserCheck,
          badge:
            pendingDonors.length > 0
              ? pendingDonors.length
              : unreadNotifCountsByTab['donor-verification'] || undefined,
          badgeColor: 'bg-amber-500 text-white',
          hasNotification: hasUnseenTabAlert('donor-verification'),
        },
        {
          id: 'donors-directory',
          label: 'Donors Directory',
          icon: Users,
          badge: unreadNotifCountsByTab['donors-directory'] || undefined,
          hasNotification: hasUnseenTabAlert('donors-directory'),
        },
      ],
    },
    {
      id: 'requests-dispatch',
      title: 'Requests & Dispatch',
      icon: Droplet,
      items: [
        {
          id: 'requests',
          label: 'Blood Requests',
          icon: Droplet,
          badge:
            activeRequests.length > 0
              ? activeRequests.length
              : unreadNotifCountsByTab['requests'] || undefined,
          badgeColor:
            criticalRequests.length > 0
              ? 'bg-red-600 text-white'
              : activeRequests.length > 0
              ? 'bg-rose-600 text-white'
              : undefined,
          hasNotification: hasUnseenTabAlert('requests'),
        },
        {
          id: 'emergency-matching',
          label: 'Emergency Matching',
          icon: Activity,
          badge:
            criticalRequests.length > 0
              ? criticalRequests.length
              : unreadNotifCountsByTab['emergency-matching'] || undefined,
          badgeColor: 'bg-red-600 text-white',
          hasNotification: hasUnseenTabAlert('emergency-matching'),
        },
        {
          id: 'donation-record',
          label: 'Donation record',
          icon: History,
          badge: donationRecords.length > 0 ? donationRecords.length : undefined,
          hasNotification: hasUnseenTabAlert('donation-record'),
        },
      ],
    },
    {
      id: 'drives-content',
      title: 'Drives, Gallery & Guides',
      icon: Megaphone,
      items: [
        {
          id: 'drives',
          label: 'Blood Drives & Events',
          icon: Megaphone,
          badge: campaigns.length > 0 ? campaigns.length : undefined,
          hasNotification: hasUnseenTabAlert('drives'),
        },
        {
          id: 'gallery-management',
          label: 'Gallery Management',
          icon: ImageIcon,
          badge:
            pendingGallerySubmissions.length > 0
              ? pendingGallerySubmissions.length
              : unreadNotifCountsByTab['gallery-management']
              ? unreadNotifCountsByTab['gallery-management']
              : galleryItems.length > 0
              ? galleryItems.length
              : undefined,
          badgeColor:
            pendingGallerySubmissions.length > 0 ||
            (unreadNotifCountsByTab['gallery-management'] || 0) > 0
              ? 'bg-amber-500 text-white'
              : undefined,
          hasNotification: hasUnseenTabAlert('gallery-management'),
        },
        {
          id: 'guide-approvals',
          label: 'Guide (article) approval',
          icon: BookOpen,
          badge:
            pendingArticles.length > 0
              ? pendingArticles.length
              : unreadNotifCountsByTab['guide-approvals'] || undefined,
          badgeColor: 'bg-amber-500 text-white',
          hasNotification: hasUnseenTabAlert('guide-approvals'),
        },
      ],
    },
    {
      id: 'verifications-community',
      title: 'Verifications & Community',
      icon: HeartHandshake,
      items: [
        {
          id: 'donation-verifications',
          label: 'Donation Verifications',
          icon: FileCheck,
          badge:
            pendingDonationRecords.length > 0
              ? pendingDonationRecords.length
              : unreadNotifCountsByTab['donation-verifications'] || undefined,
          badgeColor: 'bg-amber-500 text-white',
          hasNotification: hasUnseenTabAlert('donation-verifications'),
        },
        {
          id: 'volunteers',
          label: 'Volunteer Team',
          icon: HeartHandshake,
          badge:
            volunteerPendingCount > 0
              ? volunteerPendingCount
              : unreadNotifCountsByTab['volunteers'] || undefined,
          badgeColor: 'bg-purple-600 text-white',
          hasNotification: hasUnseenTabAlert('volunteers'),
        },
        {
          id: 'contact-inquiries',
          label: 'Contact inquiries',
          icon: Mail,
          badge:
            newContactMessagesCount > 0
              ? newContactMessagesCount
              : unreadNotifCountsByTab['contact-inquiries'] || undefined,
          badgeColor: 'bg-red-600 text-white',
          hasNotification: hasUnseenTabAlert('contact-inquiries'),
        },
      ],
    },
    {
      id: 'team-administration',
      title: 'Team & Administration',
      icon: Shield,
      items: [
        {
          id: 'team-management',
          label: 'Team management',
          icon: Users,
          badge:
            isAdmin && pendingTeamAccounts.length > 0
              ? pendingTeamAccounts.length
              : unreadNotifCountsByTab['team-management']
              ? unreadNotifCountsByTab['team-management']
              : teamMembers.length > 0
              ? teamMembers.length
              : undefined,
          badgeColor:
            (isAdmin && pendingTeamAccounts.length > 0) ||
            (unreadNotifCountsByTab['team-management'] || 0) > 0
              ? 'bg-amber-500 text-white'
              : undefined,
          hasNotification: hasUnseenTabAlert('team-management'),
        },
        ...(isAdmin
          ? [
              {
                id: 'admin-management' as TeamTab,
                label: 'Admin Management',
                icon: Shield,
                badge: admins.length > 0 ? admins.length : undefined,
                hasNotification: hasUnseenTabAlert('admin-management'),
              },
            ]
          : []),
      ],
    },
  ];

  const bottomNavItems: SidebarNavItem[] = [
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadNotificationCount > 0 ? unreadNotificationCount : undefined,
      badgeColor: unreadNotificationCount > 0 ? 'bg-red-600 text-white' : undefined,
    },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const renderSidebarNavContent = (isMobileDrawer = false) => {
    const renderItemButton = (item: SidebarNavItem, nested = false, keyPrefix = '') => {
      const Icon = item.icon;
      const isActive = activeTab === item.id;
      return (
        <button
          key={`${keyPrefix}${item.id}`}
          type="button"
          onClick={() => {
            markTabNotificationsVisited(item.id);
            setActiveTab(item.id);
            if (isMobileDrawer) setMobileMenuOpen(false);
          }}
          className={`w-full flex items-center justify-between ${
            nested ? 'px-2.5 py-2 text-[11.5px]' : 'px-3 py-2.5 text-xs'
          } rounded-xl font-bold transition-all text-left cursor-pointer ${
            isActive
              ? 'bg-red-50 text-[#C62828] border-r-4 border-[#C62828] shadow-2xs font-extrabold'
              : item.hasNotification && !nested
              ? 'bg-amber-50/70 text-slate-900 hover:bg-amber-100/70 border border-amber-200/70'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
          id={
            isMobileDrawer
              ? `team-mobile-nav-${keyPrefix}${item.id}`
              : `team-sidebar-nav-${keyPrefix}${item.id}`
          }
        >
          <div className="flex items-center gap-2.5 truncate mr-2 pointer-events-none">
            <Icon
              className={`w-4 h-4 shrink-0 ${
                isActive
                  ? 'text-[#C62828]'
                  : item.hasNotification && !nested
                  ? 'text-[#C62828]'
                  : 'text-slate-400'
              }`}
            />
            <span className="truncate">{item.label}</span>
          </div>
          {item.badge !== undefined && (
            <span
              className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded-full shrink-0 pointer-events-none ${
                item.badgeColor || (isActive ? 'bg-[#C62828] text-white' : 'bg-red-100 text-[#7F1D1D]')
              }`}
            >
              {item.badge}
            </span>
          )}
        </button>
      );
    };

    const surfacedNotificationItems = navGroups.flatMap((group) =>
      group.items.filter((item) => item.hasNotification)
    );

    return (
      <>
        {topNavItems.map((item) => renderItemButton(item))}

        {surfacedNotificationItems.length > 0 && (
          <div className="pt-1 pb-1.5 space-y-1 border-b border-slate-100">
            <div className="px-3 pt-1 pb-0.5 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-amber-700">
              <span>Active Notifications</span>
              <span>{surfacedNotificationItems.length}</span>
            </div>
            {surfacedNotificationItems.map((item) => renderItemButton(item, false, 'alert-'))}
          </div>
        )}

        <div className="space-y-1 pt-0.5">
          {navGroups.map((group) => {
            const GroupIcon = group.icon;
            if (group.items.length === 1) {
              return <div key={group.id}>{renderItemButton(group.items[0], false)}</div>;
            }
            const isExpanded = Boolean(expandedNavGroups[group.id]);
            const hasActiveChild = group.items.some((item) => item.id === activeTab);

            return (
              <div key={group.id} className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleNavGroup(group.id)}
                  aria-expanded={isExpanded}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                    hasActiveChild
                      ? 'bg-slate-100 text-slate-900 font-extrabold'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                  id={isMobileDrawer ? `team-mobile-group-${group.id}` : `team-sidebar-group-${group.id}`}
                >
                  <div className="flex items-center gap-2.5 truncate mr-2 pointer-events-none">
                    <GroupIcon
                      className={`w-4 h-4 shrink-0 ${
                        hasActiveChild ? 'text-[#C62828]' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{group.title}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 pointer-events-none">
                    <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded-md">
                      {group.items.length}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                        isExpanded ? 'rotate-0 text-slate-700' : '-rotate-90'
                      }`}
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div className="pl-2.5 ml-3 border-l-2 border-slate-200/80 space-y-0.5 py-0.5">
                    {group.items.map((item) => renderItemButton(item, true))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-1 border-t border-slate-100 space-y-1">
          {bottomNavItems.map((item) => renderItemButton(item))}
        </div>
      </>
    );
  };

  // Enforce Admin verification & issued Team Coordinator ID before granting Team Portal access
  const matchedCoordinatorAccount =
    !isAdmin && currentUser?.role === 'coordinator'
      ? (teamAccounts || []).find(
          (t) =>
            t.id === currentUser.id ||
            t.email.toLowerCase() === currentUser.email.toLowerCase()
        )
      : undefined;

  const coordinatorVerificationStatus =
    matchedCoordinatorAccount?.verificationStatus || currentUser?.verificationStatus || 'Verified';
  const coordinatorAccountStatus =
    matchedCoordinatorAccount?.status || currentUser?.status || 'Active';
  const coordinatorHasIssuedId = Boolean(
    matchedCoordinatorAccount?.specialId || currentUser?.specialId
  );

  if (
    !isAdmin &&
    currentUser?.role === 'coordinator' &&
    (coordinatorVerificationStatus !== 'Verified' ||
      coordinatorAccountStatus === 'Suspended' ||
      !coordinatorHasIssuedId)
  ) {
    const isRejectedOrUnverified =
      coordinatorVerificationStatus === 'Rejected' ||
      coordinatorVerificationStatus === 'Unverified';
    const isSuspended = coordinatorAccountStatus === 'Suspended';

    return (
      <div className="min-h-screen bg-[#F8FAFC] py-16 px-4 flex items-center justify-center">
        <div className="max-w-xl w-full bg-white rounded-2xl shadow-xl border border-slate-200/90 p-8 sm:p-10 space-y-6">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
            <div
              className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 ${
                isRejectedOrUnverified || isSuspended
                  ? 'bg-red-50 border-red-200 text-[#C62828]'
                  : 'bg-amber-50 border-amber-200 text-amber-600'
              }`}
            >
              {isRejectedOrUnverified || isSuspended ? (
                <AlertCircle className="w-7 h-7" />
              ) : (
                <Clock className="w-7 h-7" />
              )}
            </div>
            <div>
              <span
                className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                  isRejectedOrUnverified || isSuspended
                    ? 'bg-red-100 text-red-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {isSuspended
                  ? 'Account Suspended'
                  : isRejectedOrUnverified
                  ? `Verification ${coordinatorVerificationStatus}`
                  : 'Pending Admin Verification'}
              </span>
              <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
                {isSuspended
                  ? 'Team Portal Access Suspended'
                  : isRejectedOrUnverified
                  ? 'Team Member Application Not Approved'
                  : 'Team Coordinator ID Pending Approval'}
              </h1>
            </div>
          </div>

          <div className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
            <p>
              Hello, <strong className="text-slate-900">{currentUser.name}</strong>.{' '}
              {isSuspended
                ? 'Your team coordinator account is currently suspended by BDS Administration.'
                : isRejectedOrUnverified
                ? 'Your team member verification was declined or revoked by BDS Administration.'
                : 'Your team member registration has been received and is awaiting Admin verification.'}
            </p>
            {!isSuspended && !isRejectedOrUnverified && (
              <p className="text-xs text-slate-500">
                Once an Administrator approves your profile, a unique BDS Team Coordinator ID will be assigned to you. Log in with that Coordinator ID to unlock the Team Dashboard.
              </p>
            )}
            {matchedCoordinatorAccount?.verificationNotes && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                <strong className="text-slate-900 block mb-0.5">Administrator Notes:</strong>
                <span>{matchedCoordinatorAccount.verificationNotes}</span>
              </div>
            )}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={async () => {
                await refreshFromSupabase();
                showToast('Status Checked', 'Checked database for Admin approval updates.', 'info');
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-xs bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Status</span>
            </button>
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={() => navigate('home')}
                className="py-2.5 px-4 rounded-xl font-semibold text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Return to Home
              </button>
              <button
                type="button"
                onClick={logout}
                className="py-2.5 px-4 rounded-xl font-semibold text-xs text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row text-slate-900" id={isAdmin ? "bds-admin-dashboard" : "bds-team-dashboard"}>
      {/* ========================================================
          A. FIXED / STICKY LEFT SIDEBAR (DESKTOP)
      ======================================================== */}
      <aside className="hidden lg:flex flex-col w-72 bg-white border-r border-slate-200/90 shrink-0 sticky top-0 h-screen z-30">
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-100 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-full p-0.5 bg-white border border-slate-200 shadow-sm shrink-0 overflow-hidden">
            <img src={bdsLogoImg} alt="BDS UET Logo" className="w-full h-full object-contain rounded-full" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight leading-none">
              Blood Donors Society
            </h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs font-bold text-[#C62828] uppercase tracking-wider">UET Narowal</span>
              <span className="text-[10px] bg-red-100 text-[#C62828] font-extrabold px-1.5 py-0.2 rounded">
                {isAdmin ? 'ADMIN' : 'TEAM'}
              </span>
            </div>
          </div>
        </div>

        {/* Collapsible Grouped Navigation List */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Team coordinator navigation">
          {renderSidebarNavContent(false)}
        </nav>

        {/* Bottom Coordinator Profile Card & Logout */}
        <div className="p-3.5 border-t border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-3 mb-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-600 to-rose-900 text-white font-black text-xs flex items-center justify-center shadow-xs shrink-0">
              {coordinatorInfo.name.charAt(0)}
            </div>
            <div className="overflow-hidden flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xs text-slate-900 truncate block">{coordinatorInfo.name}</span>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-[#C62828] font-bold">
                <ShieldCheck className="w-3 h-3 shrink-0 text-[#C62828]" />
                <span>{isAdmin ? 'BDS Administrator' : 'BDS Coordinator'}</span>
              </div>
            </div>
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 py-1.5 px-3 rounded-xl text-xs font-bold text-slate-600 hover:text-red-700 hover:bg-red-50 transition-colors border border-slate-200/80 bg-white"
            id="team-sidebar-logout-btn"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ========================================================
          MOBILE NAVIGATION DRAWER
      ======================================================== */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85%] bg-white h-full flex flex-col z-10 shadow-2xl">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full overflow-hidden border border-slate-200">
                  <img src={bdsLogoImg} alt="BDS Logo" className="w-full h-full object-contain" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 leading-none">BDS UET</h3>
                  <span className="text-[10px] text-[#C62828] font-bold">
                    {isAdmin ? 'Admin Executive Console' : 'Team Coordinator Desk'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {renderSidebarNavContent(true)}
            </nav>

            <div className="p-4 border-t border-slate-100 bg-slate-50">
              <button
                onClick={logout}
                className="w-full py-2 px-3 rounded-xl font-bold text-xs bg-red-50 text-red-700 hover:bg-red-100 flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          B. MAIN CONTENT AREA
      ======================================================== */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Unauthenticated / Demo Notice */}
        {!currentUser && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 sm:px-8 py-2 text-xs flex items-center justify-between z-30">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Demo Mode:</strong> You are exploring the BDS {isAdmin ? 'Admin Console' : 'Team Dispatch Console'} with sample {isAdmin ? 'administrator' : 'coordinator'} data.
              </span>
            </div>
            <button
              onClick={() => navigate('login')}
              className="font-bold underline text-amber-900 hover:text-black ml-3 shrink-0"
            >
              Sign In with {isAdmin ? 'Admin ID' : 'Team ID'}
            </button>
          </div>
        )}

        {/* TOP NAVIGATION BAR */}
        <header className="sticky top-0 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight leading-none">
                  {activeTab === 'overview' && 'Overview'}
                  {activeTab === 'donor-management' && 'Donor management'}
                  {activeTab === 'donor-verification' && 'Donor verification'}
                  {activeTab === 'requests' && 'Blood Requests'}
                  {activeTab === 'emergency-matching' && 'Emergency Matching'}
                  {activeTab === 'donors-directory' && 'Donors Directory'}
                  {activeTab === 'donation-record' && 'Donation record'}
                  {activeTab === 'drives' && 'Blood Drives & Events'}
                  {activeTab === 'gallery-management' && 'Gallery Management'}
                  {activeTab === 'donation-verifications' && 'Donation Verifications'}
                  {activeTab === 'volunteers' && 'Volunteer Team'}
                  {activeTab === 'team-management' && 'Team management'}
                  {activeTab === 'admin-management' && 'Admin Management'}
                  {activeTab === 'guide-approvals' && 'Guide (article) approval'}
                  {activeTab === 'contact-inquiries' && 'Contact Inquiries'}
                  {activeTab === 'notifications' && 'Notifications'}
                  {activeTab === 'profile' && 'My Profile (authority to update)'}
                  {activeTab === 'supabase-database' && 'Supabase database'}
                  {activeTab === 'settings' && 'Settings'}
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {isAdmin ? 'Executive Live' : 'Dispatcher Live'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium hidden sm:block mt-0.5">
                {isAdmin
                  ? 'BDS UET Narowal • Executive Administration & Clinical Oversight Desk'
                  : 'BDS UET Narowal • Emergency Dispatch & Clinical Liaison Desk'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Sync / Refresh Button */}
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-2 rounded-xl border border-slate-200/90 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
              title="Refresh database records"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#C62828]' : ''}`} />
            </button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setLiveNowMs(Date.now());
                  setNotifDropdownOpen(!notifDropdownOpen);
                }}
                className="relative p-2 rounded-xl border border-slate-200/90 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors focus:ring-2 focus:ring-red-500/20"
                title={`Real-time notifications (${unreadNotificationCount} unread)`}
                aria-label={`Real-time notifications (${unreadNotificationCount} unread)`}
              >
                <Bell className="w-4 h-4" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-[#C62828] text-white text-[9px] font-black flex items-center justify-center shadow-xs animate-pulse">
                    {unreadNotificationCount}
                  </span>
                )}
              </button>

              {notifDropdownOpen && (
                <>
                  {/* Backdrop for click outside */}
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setNotifDropdownOpen(false)}
                  />

                  <div className="fixed inset-x-2.5 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 w-auto sm:w-96 max-w-[calc(100vw-20px)] sm:max-w-none bg-white rounded-2xl shadow-2xl border border-slate-200/90 py-2.5 sm:py-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150 flex flex-col max-h-[calc(100vh-5rem)] sm:max-h-[32rem]">
                    {/* Header */}
                    <div className="px-3.5 sm:px-4 pb-2.5 border-b border-slate-100 flex items-center justify-between shrink-0">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-red-50 text-[#C62828] flex items-center justify-center shrink-0">
                          <Bell className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-xs sm:text-sm font-black text-slate-900 tracking-tight">
                          Real-Time Alerts
                        </span>
                        {unreadNotificationCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-red-100 text-[#C62828]">
                            {unreadNotificationCount} new
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {unreadNotificationCount > 0 && (
                          <button
                            onClick={markAllNotificationsRead}
                            className="text-[11px] text-[#C62828] font-bold hover:underline cursor-pointer"
                          >
                            Mark all read
                          </button>
                        )}
                        <button
                          onClick={() => setNotifDropdownOpen(false)}
                          className="sm:hidden p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                          aria-label="Close notifications panel"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Live Category Summary Badges (Quick Jumps) */}
                    <div className="px-3 py-2 bg-slate-50/80 border-b border-slate-100 flex flex-wrap gap-1.5 text-[10px] shrink-0">
                      {pendingDonors.length > 0 && (
                        <button
                          onClick={() => {
                            setActiveTab('donor-verification');
                            setNotifDropdownOpen(false);
                          }}
                          className="px-2 py-0.5 rounded-lg font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/70 hover:bg-emerald-100 transition-colors flex items-center gap-1 cursor-pointer"
                          title="Review pending donor applications"
                        >
                          <UserCheck className="w-3 h-3 text-emerald-600" />
                          <span>{pendingDonors.length} Donors</span>
                        </button>
                      )}

                      {criticalRequests.length > 0 && (
                        <button
                          onClick={() => {
                            setActiveTab('emergency-matching');
                            setNotifDropdownOpen(false);
                          }}
                          className="px-2 py-0.5 rounded-lg font-bold bg-red-50 text-[#C62828] border border-red-200/70 hover:bg-red-100 transition-colors flex items-center gap-1 cursor-pointer"
                          title="Review critical emergency cases"
                        >
                          <AlertCircle className="w-3 h-3 text-[#C62828]" />
                          <span>{criticalRequests.length} Critical</span>
                        </button>
                      )}

                      {activeRequests.length > 0 && criticalRequests.length === 0 && (
                        <button
                          onClick={() => {
                            setActiveTab('requests');
                            setNotifDropdownOpen(false);
                          }}
                          className="px-2 py-0.5 rounded-lg font-bold bg-rose-50 text-rose-700 border border-rose-200/70 hover:bg-rose-100 transition-colors flex items-center gap-1 cursor-pointer"
                          title="Review active blood requests"
                        >
                          <Droplet className="w-3 h-3 text-rose-600" />
                          <span>{activeRequests.length} Requests</span>
                        </button>
                      )}

                      {volunteerPendingCount > 0 && (
                        <button
                          onClick={() => {
                            setActiveTab('volunteers');
                            setNotifDropdownOpen(false);
                          }}
                          className="px-2 py-0.5 rounded-lg font-bold bg-purple-50 text-purple-700 border border-purple-200/70 hover:bg-purple-100 transition-colors flex items-center gap-1 cursor-pointer"
                          title="Review volunteer applications"
                        >
                          <HeartHandshake className="w-3 h-3 text-purple-600" />
                          <span>{volunteerPendingCount} Volunteers</span>
                        </button>
                      )}

                      {pendingArticles.length > 0 && (
                        <button
                          onClick={() => {
                            setActiveTab('guide-approvals');
                            setNotifDropdownOpen(false);
                          }}
                          className="px-2 py-0.5 rounded-lg font-bold bg-amber-50 text-amber-800 border border-amber-200/70 hover:bg-amber-100 transition-colors flex items-center gap-1 cursor-pointer"
                          title="Review article & guide submissions"
                        >
                          <BookOpen className="w-3 h-3 text-amber-600" />
                          <span>{pendingArticles.length} Guides</span>
                        </button>
                      )}

                      {pendingGallerySubmissions.length > 0 && (
                        <button
                          onClick={() => {
                            setActiveTab('gallery-management');
                            setGallerySubTab('pending');
                            setNotifDropdownOpen(false);
                          }}
                          className="px-2 py-0.5 rounded-lg font-bold bg-pink-50 text-pink-800 border border-pink-200/70 hover:bg-pink-100 transition-colors flex items-center gap-1 cursor-pointer"
                          title="Verify pending gallery moments"
                        >
                          <ImageIcon className="w-3 h-3 text-pink-600" />
                          <span>{pendingGallerySubmissions.length} Gallery Pending</span>
                        </button>
                      )}

                      {newContactMessagesCount > 0 && (
                        <button
                          onClick={() => {
                            setActiveTab('contact-inquiries');
                            setNotifDropdownOpen(false);
                          }}
                          className="px-2 py-0.5 rounded-lg font-bold bg-sky-50 text-sky-800 border border-sky-200/70 hover:bg-sky-100 transition-colors flex items-center gap-1 cursor-pointer"
                          title="Review contact inquiries"
                        >
                          <Mail className="w-3 h-3 text-sky-600" />
                          <span>{newContactMessagesCount} Messages</span>
                        </button>
                      )}
                    </div>

                    {/* Category Filter Tabs */}
                    <div className="px-3 pt-2 pb-1.5 flex items-center gap-1 overflow-x-auto text-[11px] font-bold shrink-0">
                      {(['All', 'Donors', 'Requests', 'Volunteers', 'Articles', 'Gallery', 'Inquiries'] as const).map((cat) => {
                        const isSelected = notifDropdownFilter === cat;
                        return (
                          <button
                            key={cat}
                            onClick={() => setNotifDropdownFilter(cat)}
                            className={`px-2.5 py-1 rounded-md whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                              isSelected
                                ? 'bg-slate-900 text-white font-extrabold'
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>

                    {/* Notifications List with smooth scroll */}
                    <div className="flex-1 overflow-y-auto divide-y divide-slate-100 min-h-0">
                      {filteredDropdownNotifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-500">
                          <Check className="w-6 h-6 text-emerald-500 mx-auto mb-1.5" />
                          <p className="font-bold text-slate-700">No notifications in this category</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Real-time alerts for donor applications, blood requests, volunteers, articles, gallery moments, and inquiries appear instantly.
                          </p>
                        </div>
                      ) : (
                        filteredDropdownNotifications.slice(0, 10).map((n, index) => {
                          const meta = getNotificationMeta(n);
                          const IconComponent = meta.icon;
                          const isMostRecent = index === 0;
                          return (
                            <div
                              key={n.id}
                              onClick={() => {
                                markNotificationRead(n.id);
                                setNotifDropdownOpen(false);
                                setActiveTab(meta.tab);
                                if (meta.tab === 'gallery-management') {
                                  setGallerySubTab('pending');
                                }
                              }}
                              className={`p-3 sm:p-3.5 text-xs hover:bg-slate-50/90 transition-colors cursor-pointer group flex items-start gap-2.5 ${
                                isMostRecent
                                  ? 'bg-red-50/50 border-l-2 border-[#C62828]'
                                  : !n.read
                                  ? 'bg-red-50/30 font-medium'
                                  : 'text-slate-600'
                              }`}
                            >
                              <div
                                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-2xs mt-0.5 ${meta.iconBg}`}
                              >
                                <IconComponent className="w-4 h-4" />
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    {isMostRecent && (
                                      <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-[#C62828] text-white shrink-0">
                                        Latest
                                      </span>
                                    )}
                                    <span
                                      className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded border truncate ${meta.badgeColor}`}
                                    >
                                      {meta.label}
                                    </span>
                                  </div>
                                  <span className="text-[10px] font-medium text-slate-500 shrink-0 tabular-nums">
                                    {formatNotificationRealTime(n.timestamp, liveNowMs)}
                                  </span>
                                </div>

                                <p className="text-xs font-bold text-slate-900 mt-1 line-clamp-1 group-hover:text-[#C62828] transition-colors">
                                  {n.title}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
                                  {n.message}
                                </p>
                                {n.actorName && (
                                  <p className="text-[10px] font-semibold text-slate-500 mt-1">
                                    By {n.actorName}
                                    {n.actorRole ? ` (${n.actorRole})` : ''}
                                  </p>
                                )}

                                <div className="mt-1.5 flex items-center gap-1 text-[10px] font-bold text-[#C62828] group-hover:underline">
                                  <span>Review in {meta.label}</span>
                                  <ArrowRight className="w-2.5 h-2.5" />
                                </div>
                              </div>

                              {!n.read && (
                                <span className={`w-2 h-2 rounded-full ${meta.dotColor} shrink-0 mt-2`} />
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Footer */}
                    <div className="px-3 pt-2.5 pb-1 border-t border-slate-100 flex items-center justify-between text-xs shrink-0 bg-slate-50/60 rounded-b-2xl">
                      <button
                        onClick={() => {
                          setNotifDropdownOpen(false);
                          setActiveTab('notifications');
                        }}
                        className="text-[11px] font-bold text-slate-700 hover:text-[#C62828] transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <span>Open Notifications Center</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>

                      <span className="text-[10px] font-semibold text-slate-400">
                        {notifications.length} alerts
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* User Dropdown */}
            <div className="relative">
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="p-1 rounded-xl border border-slate-200/90 hover:bg-slate-50 transition-colors cursor-pointer"
                aria-label="User profile menu"
              >
                <div className="w-7 h-7 rounded-lg bg-[#C62828] text-white font-black text-xs flex items-center justify-center shadow-xs shadow-red-500/20">
                  {coordinatorInfo.name.charAt(0)}
                </div>
              </button>

              {userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-900">{coordinatorInfo.name}</p>
                    <p className="text-[10px] text-slate-500 truncate">{coordinatorInfo.email}</p>
                    <span className="inline-block mt-1 text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-red-100 text-[#C62828]">
                      {isAdmin ? 'BDS ADMINISTRATOR' : 'BDS COORDINATOR'}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setActiveTab('settings');
                      setSettingsSection('profile');
                      setUserDropdownOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>My Profile</span>
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('settings');
                      setSettingsSection('all');
                      setUserDropdownOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Settings className="w-3.5 h-3.5 text-slate-400" />
                    <span>Settings</span>
                  </button>
                  <button
                    onClick={logout}
                    className="w-full px-4 py-2 text-left text-xs text-red-600 hover:bg-red-50 flex items-center gap-2 font-bold"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ========================================================
            TAB 1: OVERVIEW
        ======================================================== */}
        {activeTab === 'overview' && (
          <div className="p-4 sm:p-8 space-y-8 max-w-7xl mx-auto w-full">
            {/* 1. DASHBOARD WELCOME & STATS (UNBOXED / NOT A CARD) */}
            <div className="pb-6 border-b border-slate-200/80">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                      Welcome back, {coordinatorInfo.name}!
                    </h2>
                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-extrabold text-xs px-2.5 py-1 rounded-full shadow-2xs">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{isAdmin ? 'BDS Administrator' : 'BDS Team Coordinator'}</span>
                    </span>
                  </div>
                  {/* Coordinator Information Row */}
                  <div className="pt-2 flex flex-wrap items-center gap-y-2 gap-x-5 text-xs text-slate-600">
                    <div>
                      <span className="text-slate-400">{isAdmin ? 'Admin ID: ' : 'Coordinator ID: '}</span>
                      <strong className="font-mono text-slate-900">
                        {isAdmin
                          ? currentUser?.specialId || 'BDS-A-0001'
                          : currentUser?.specialId || 'BDS-T-0001'}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Right side: Quick Action buttons */}
                <div className="flex flex-col items-start lg:items-end gap-3.5 shrink-0 w-full sm:w-auto">

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setActiveTab('emergency-matching')}
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-xs bg-[#B4232C] hover:bg-[#8F1D22] text-white shadow-sm transition-all"
                    >
                      <Activity className="w-4 h-4 shrink-0 text-white" />
                      <span>Emergency Match</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('donors-directory')}
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-xs bg-[#0F172A] hover:bg-slate-800 text-white shadow-sm transition-all"
                    >
                      <Users className="w-4 h-4 shrink-0 text-white" />
                      <span>Donors Directory</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {isAdmin && pendingTeamAccounts.length > 0 && (
              <div
                className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                id="overview-pending-team-banner"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-300 text-amber-700 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {pendingTeamAccounts.length} Team Member{pendingTeamAccounts.length > 1 ? 's' : ''} Pending Verification &amp; ID Issuance
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Review registered team applicants and approve them to issue their unique Team Coordinator IDs for portal login.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTeamAccountStatusFilter('Pending');
                    setActiveTab('team-management');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs shrink-0 flex items-center gap-1.5 cursor-pointer self-start sm:self-center"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Verify &amp; Issue IDs</span>
                </button>
              </div>
            )}

            {/* TWO-COLUMN CONTENT GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Live Emergency Requests Board */}
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div>
                      <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                        <Droplet className="w-5 h-5 text-[#C62828]" />
                        <span>Live Emergency Blood Cases</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Urgent transfusion requirements needing immediate donor pairing
                      </p>
                    </div>
                    <button
                      onClick={() => setActiveTab('requests')}
                      className="text-xs font-bold text-[#C62828] hover:underline flex items-center gap-1"
                    >
                      <span>View All ({requests.length})</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {activeRequests.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 rounded-xl text-slate-500 text-xs">
                      No active blood requests currently pending. All cases fulfilled.
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {activeRequests.slice(0, 4).map((req) => {
                        const matchingDonors = (donors || []).filter(
                          (d) =>
                            d.availabilityStatus === 'Available' &&
                            Boolean(COMPATIBILITY_DATA[req.bloodGroup]?.canReceiveFrom?.includes(d.bloodGroup))
                        );

                        return (
                          <div
                            key={req.id}
                            className={`p-3.5 sm:p-4 rounded-xl border transition-all ${
                              req.urgency === 'Critical'
                                ? 'border-red-200 bg-red-50/30'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                              <div className="flex items-start gap-3 min-w-0">
                                <div className="shrink-0 pt-0.5">
                                  <BloodGroupBadge bloodGroup={req.bloodGroup} size="lg" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                    <h4 className="font-bold text-sm text-slate-900 break-words">{req.patientName}</h4>
                                    <span
                                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                                        req.urgency === 'Critical'
                                          ? 'bg-red-100 text-red-800 animate-pulse'
                                          : 'bg-amber-100 text-amber-800'
                                      }`}
                                    >
                                      {req.urgency}
                                    </span>
                                  </div>
                                  <div className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                                      <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                      <span className="break-words">{req.hospitalName}</span>
                                    </span>
                                    <span className="text-slate-300 hidden sm:inline">•</span>
                                    <span className="inline-flex items-center gap-1 font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                                      <Droplet className="w-3 h-3 text-[#C62828] shrink-0" />
                                      {req.unitsRequired} {req.unitsRequired === 1 ? 'Unit' : 'Units'}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
                                <span className="text-[11px] font-mono text-slate-500 font-semibold">{req.requestCode}</span>
                                <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                                  {matchingDonors.length} Donors Ready
                                </span>
                              </div>
                            </div>

                            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                              <div className="text-slate-600 text-[11px] flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>Needed: <strong className="text-slate-800">{req.requiredTime || 'Immediate'}</strong></span>
                              </div>

                              <div className="flex items-center gap-2 w-full sm:w-auto">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedRequestForDispatch(req);
                                    setDispatchModalOpen(true);
                                  }}
                                  className="w-full sm:w-auto px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#C62828] hover:bg-[#8F1D22] text-white transition-colors inline-flex items-center justify-center shadow-xs"
                                >
                                  <span>Dispatch</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Live Blood Group Availability Matrix */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                      <Activity className="w-4 h-4 text-emerald-600" />
                      <span>Real-Time Campus Donor Readiness</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Available active donors ready for emergency mobilization by blood type
                    </p>
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                    {(['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'] as BloodGroup[]).map((group) => {
                      const count = (donors || []).filter(
                        (d) => d.bloodGroup === group && d.availabilityStatus === 'Available'
                      ).length;

                      return (
                        <button
                          key={group}
                          onClick={() => {
                            setDonorGroupFilter(group);
                            setActiveTab('donors-directory');
                          }}
                          className="p-2.5 rounded-xl border border-slate-200 hover:border-[#C62828] bg-slate-50/50 hover:bg-red-50/30 transition-all text-center group cursor-pointer"
                        >
                          <span className="block font-black text-sm text-[#C62828] group-hover:scale-105 transition-transform">
                            {group}
                          </span>
                          <span className="block text-xs font-extrabold text-slate-900 mt-0.5">{count}</span>
                          <span className="text-[9px] text-slate-400 uppercase tracking-tighter">Ready</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column: Donation Verifications & Campaigns */}
              <div className="lg:col-span-5 space-y-6">
                {/* Donation Verification Queue Card */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                      <FileCheck className="w-4 h-4 text-amber-500" />
                      <span>Pending Donation Verifications</span>
                    </h3>
                    <span className="text-xs font-black text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                      {pendingDonationRecords.length} Pending
                    </span>
                  </div>

                  {pendingDonationRecords.length === 0 ? (
                    <div className="p-6 text-center bg-slate-50 rounded-xl text-slate-500 text-xs">
                      All donor logged donations are verified and certified.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {pendingDonationRecords.slice(0, 3).map((rec) => (
                        <div
                          key={rec.id}
                          className="p-3.5 rounded-xl border border-amber-200/80 bg-amber-50/30 flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900">Donor: {rec.donorId.toUpperCase()}</span>
                              <span className="text-[10px] bg-white border border-amber-200 px-1.5 py-0.2 rounded font-mono">
                                {rec.units} Unit
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 mt-0.5">{rec.hospitalOrVenue}</p>
                            <span className="text-[10px] text-slate-400">{rec.donationDate}</span>
                          </div>

                          <button
                            onClick={() => {
                              setSelectedDonationForVerification(rec);
                              setVerifyDonationModalOpen(true);
                            }}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition-colors shrink-0"
                          >
                            Verify & Sign
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Upcoming Blood Camp Card */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#C62828]" />
                      <span>Upcoming Campus Blood Camp</span>
                    </h3>
                    <button
                      onClick={() => setNewCampModalOpen(true)}
                      className="text-xs font-bold text-[#C62828] hover:underline"
                    >
                      + Schedule Camp
                    </button>
                  </div>

                  {campaigns.length > 0 ? (
                    <div className="space-y-3 text-xs">
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-slate-900 text-sm">{campaigns[0].title}</h4>
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-100 text-blue-900 shrink-0">
                            {campaigns[0].status}
                          </span>
                        </div>
                        <p className="text-slate-600 text-xs flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{campaigns[0].venue}</span>
                        </p>
                        <p className="text-slate-600 text-xs flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>
                            {campaigns[0].date} • {campaigns[0].startTime} to {campaigns[0].endTime}
                          </span>
                        </p>

                        <div className="pt-2">
                          <div className="flex justify-between text-[11px] font-bold text-slate-700 mb-1">
                            <span>Donor Registrations</span>
                            <span>
                              {campaigns[0].registeredCount} / {campaigns[0].targetUnits} Units Target
                            </span>
                          </div>
                          <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                            <div
                              className="bg-[#C62828] h-2 rounded-full transition-all"
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.round((campaigns[0].registeredCount / (campaigns[0].targetUnits || 1)) * 100)
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 2: DONOR MANAGEMENT
        ======================================================== */}
        {activeTab === 'donor-management' && (
          <div className="p-4 sm:p-8 space-y-6 max-w-7xl mx-auto w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-slate-900">Donor Management</h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Manage active donor profiles, adjust emergency mobilization willingness, and update statuses
                </p>
              </div>

              <button
                onClick={() => setActiveTab('donor-verification')}
                className="inline-flex items-center gap-2 py-2.5 px-4 rounded-xl font-bold text-xs bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition-all"
              >
                <UserCheck className="w-4 h-4" />
                <span>Pending Verifications ({pendingDonors.length})</span>
              </button>
            </div>

            {/* Filter Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by donor name, ID, or phone number..."
                  value={manageSearch}
                  onChange={(e) => setManageSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#C62828] outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={manageGroupFilter}
                  onChange={(e) => setManageGroupFilter(e.target.value as any)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
                >
                  <option value="All">All Blood Types</option>
                  {(['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'] as BloodGroup[]).map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>

                <select
                  value={manageAvailFilter}
                  onChange={(e) => setManageAvailFilter(e.target.value as any)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
                >
                  <option value="All">All Availabilities</option>
                  <option value="Available">Available</option>
                  <option value="Unavailable">Unavailable</option>
                  <option value="Temporarily Ineligible">Temporarily Ineligible</option>
                </select>
              </div>
            </div>

            {/* Donors Table */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 font-bold border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">Donor Name & ID</th>
                      <th className="py-3 px-4">Blood Group</th>
                      <th className="py-3 px-4">Campus & Dept</th>
                      <th className="py-3 px-4">Current Availability</th>
                      <th className="py-3 px-4">Emergency Alert</th>
                      <th className="py-3 px-4">Verification</th>
                      <th className="py-3 px-4 text-right">Management Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {managedDonors.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <strong className="text-slate-900 block">{d.name}</strong>
                          <span className="font-mono text-[11px] text-slate-400">{d.id.toUpperCase()}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <BloodGroupBadge bloodGroup={d.bloodGroup} size="sm" />
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="block font-medium text-slate-800">{d.department || 'UET'}</span>
                          <span className="text-[11px] text-slate-400">{d.campus}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={d.availabilityStatus}
                            onChange={(e) => {
                              toggleDonorAvailability(d.id, e.target.value as DonorAvailability);
                              showToast('Availability Updated', `${d.name} set to ${e.target.value}`, 'success');
                            }}
                            className={`px-2 py-1 rounded-lg text-xs font-bold border ${
                              d.availabilityStatus === 'Available'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            <option value="Available">Available</option>
                            <option value="Unavailable">Unavailable</option>
                            <option value="Temporarily Ineligible">Temporarily Ineligible</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            onClick={() => {
                              toggleDonorEmergency(d.id, !d.emergencyAvailable);
                              showToast(
                                'Emergency Alerts Toggled',
                                `${d.name} alerts ${!d.emergencyAvailable ? 'Enabled' : 'Disabled'}`,
                                'info'
                              );
                            }}
                            className={`px-2.5 py-1 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-colors ${
                              d.emergencyAvailable
                                ? 'bg-red-50 text-red-800 border border-red-200'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            <Radio className={`w-3 h-3 ${d.emergencyAvailable ? 'animate-pulse text-red-600' : ''}`} />
                            <span>{d.emergencyAvailable ? 'Active On-Call' : 'Disabled'}</span>
                          </button>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col gap-1 items-start">
                            <div className="flex flex-wrap items-center gap-1">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                  d.verificationStatus === 'Verified'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : d.verificationStatus === 'Pending'
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-red-50 text-red-700'
                                }`}
                              >
                                {d.verificationStatus}
                              </span>
                              {d.accountStatus === 'Suspended' && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-200">
                                  Suspended
                                </span>
                              )}
                            </div>
                            {d.verificationStatus === 'Verified' ? (
                              <button
                                onClick={() => handleOpenUnverifyDonorModal(d)}
                                className="text-[10px] font-bold text-rose-600 hover:text-rose-800 hover:underline inline-flex items-center gap-0.5"
                                title="Revoke verified status and notify donor via email"
                              >
                                <span>Unverify</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  setSelectedDonorForReview(d);
                                  setDonorReviewNotes('');
                                }}
                                className="text-[10px] font-bold text-emerald-600 hover:text-emerald-800 hover:underline inline-flex items-center gap-0.5"
                                title="Review donor application dossier"
                              >
                                <span>Review / Verify</span>
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {d.accountStatus === 'Suspended' ? (
                              <button
                                type="button"
                                disabled={isUpdatingDonorAccountStatus}
                                onClick={async () => {
                                  setIsUpdatingDonorAccountStatus(true);
                                  try {
                                    await toggleDonorAccountStatus(d.id, 'Active');
                                  } finally {
                                    setIsUpdatingDonorAccountStatus(false);
                                  }
                                }}
                                title="Reactivate donor account and send email notification"
                                className="px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold inline-flex items-center gap-1 transition-colors"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Reactivate</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setDonorToSuspend(d);
                                  setDonorSuspendReason('');
                                  setDonorSuspendModalOpen(true);
                                }}
                                title="Suspend donor account and notify via email"
                                className="px-2.5 py-1.5 rounded-lg border border-amber-200 hover:bg-amber-50 text-amber-700 font-bold inline-flex items-center gap-1 transition-colors"
                              >
                                <Lock className="w-3.5 h-3.5" />
                                <span>Suspend</span>
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setEditingDonor(d);
                                setEditDonorModalOpen(true);
                              }}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold inline-flex items-center gap-1"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-slate-400" />
                              <span>Edit Details</span>
                            </button>
                            <button
                              id={`donor-delete-btn-${d.id}`}
                              type="button"
                              onClick={() => handleOpenDeleteDonor(d)}
                              title="Delete donor"
                              className="px-2.5 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 hover:border-red-300 text-red-600 font-bold inline-flex items-center gap-1 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 3: DONOR VERIFICATION
        ======================================================== */}
        {activeTab === 'donor-verification' && (
          <div className="p-3 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 max-w-7xl mx-auto w-full min-w-0">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900">Donor Verification Desk</h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Review voluntary donor applications, inspect health screening & university affiliations, and verify or unverify donors with automated notification emails.
                </p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200">
                  Total Registered Donors: <strong className="text-slate-900">{donors.length}</strong>
                </span>
              </div>
            </div>

            {/* Search Bar - BEFORE the filters */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200/90 shadow-sm space-y-2.5 sm:space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search applicants by name, donor ID, email, phone, department, or session..."
                  value={verificationSearch}
                  onChange={(e) => setVerificationSearch(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C62828] bg-slate-50/50"
                />
                {verificationSearch && (
                  <button
                    onClick={() => setVerificationSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    title="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Status Filter Tabs - displayed all on screen, no horizontal scroll */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  onClick={() => setVerificationStatusFilter('Pending')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    verificationStatusFilter === 'Pending'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Pending Review ({pendingDonors.length})</span>
                </button>

                <button
                  onClick={() => setVerificationStatusFilter('Verified')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    verificationStatusFilter === 'Verified'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verified Donors ({verifiedDonors.length})</span>
                </button>

                <button
                  onClick={() => setVerificationStatusFilter('Unverified')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    verificationStatusFilter === 'Unverified' || verificationStatusFilter === 'Rejected'
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Unverified / Deferrals ({unverifiedDonors.length})</span>
                </button>

                <button
                  onClick={() => setVerificationStatusFilter('All')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    verificationStatusFilter === 'All'
                      ? 'bg-slate-800 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>All Applicants ({donors.length})</span>
                </button>
              </div>
            </div>

            {/* Donor Applications Grid */}
            {verificationDonors.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 sm:p-12 border border-slate-200 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                  <UserCheck className="w-6 h-6" />
                </div>
                <h3 className="font-extrabold text-slate-800 text-base">No donor applications match your filter</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {verificationSearch
                    ? `No donors found matching "${verificationSearch}". Try clearing your search keyword.`
                    : 'There are currently no donor applications in this category.'}
                </p>
                {(verificationSearch || verificationStatusFilter !== 'Pending') && (
                  <button
                    onClick={() => {
                      setVerificationSearch('');
                      setVerificationStatusFilter('Pending');
                    }}
                    className="mt-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
                  >
                    Reset Filter to Pending Applications
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {verificationDonors.map((d) => (
                  <div
                    key={d.id}
                    className="w-full min-w-0 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-sm flex flex-col justify-between space-y-3.5 sm:space-y-4 hover:border-slate-300 transition-all"
                  >
                    <div className="space-y-3 min-w-0">
                      {/* Top Bar: Blood Group + Name + Status */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 sm:gap-3 min-w-0">
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 w-full sm:w-auto">
                          <div className="shrink-0">
                            <BloodGroupBadge bloodGroup={d.bloodGroup} size="md" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="font-extrabold text-sm text-slate-900 leading-tight truncate" title={d.name}>
                              {d.name}
                            </h4>
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-0.5">
                              <span className="font-mono text-[10px] sm:text-[11px] text-[#C62828] font-bold shrink-0">
                                {d.donorId || 'ID Pending Verification'}
                              </span>
                              <span className="text-[10px] text-slate-400 select-none">•</span>
                              <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded truncate max-w-[120px]">
                                {d.affiliation || 'Student'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shrink-0 flex items-center gap-1 self-start sm:self-center ${
                            d.verificationStatus === 'Verified'
                              ? 'bg-emerald-100 text-emerald-800'
                              : d.verificationStatus === 'Pending'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {d.verificationStatus === 'Verified' && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                          {d.verificationStatus === 'Pending' && <Clock className="w-3 h-3 shrink-0" />}
                          {(d.verificationStatus === 'Rejected' || d.verificationStatus === 'Unverified') && (
                            <XCircle className="w-3 h-3 shrink-0" />
                          )}
                          <span>{d.verificationStatus}</span>
                        </span>
                      </div>

                      {/* Details Box */}
                      <div className="p-3 bg-slate-50 rounded-xl space-y-2 text-xs text-slate-600 min-w-0 overflow-hidden">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center gap-2 text-slate-700 min-w-0">
                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <a
                              href={`mailto:${d.email}`}
                              className="font-medium hover:text-[#C62828] hover:underline truncate block flex-1 min-w-0 text-[11px] sm:text-xs"
                              title={d.email}
                            >
                              {d.email}
                            </a>
                          </div>
                          <div className="flex items-center gap-2 text-slate-700 min-w-0">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="font-mono text-[11px] sm:text-xs truncate">{d.phone}</span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-200/60 space-y-1 text-[11px] sm:text-xs min-w-0">
                          <p className="truncate text-slate-700" title={d.department || 'Computer Science'}>
                            <strong className="text-slate-900">Department: </strong>
                            {d.department || 'Computer Science'}
                          </p>
                          <p className="truncate text-slate-700" title={d.campus}>
                            <strong className="text-slate-900">Campus: </strong>
                            {d.campus}
                          </p>
                          {d.studentBatch && (
                            <p className="truncate text-slate-700" title={d.studentBatch}>
                              <strong className="text-slate-900">Session/Batch: </strong>
                              {d.studentBatch}
                            </p>
                          )}
                        </div>

                        {/* Health Screening & Clinical Flag */}
                        <div className="pt-2 border-t border-slate-200/60 flex flex-wrap gap-1.5">
                          {d.hasDiseases ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-lg max-w-full break-words">
                              <AlertCircle className="w-3 h-3 text-rose-600 shrink-0" />
                              <span className="truncate">Medical Flag: {d.diseaseDetails || 'Reported Conditions'}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg shrink-0">
                              <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                              <span>Screening Clear</span>
                            </span>
                          )}

                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-600 bg-slate-200/70 px-2 py-0.5 rounded-lg shrink-0">
                            {d.hasDonatedBefore ? `Prior Donor (${d.donationCount}x)` : 'First-time Applicant'}
                          </span>

                          {d.emergencyAvailable && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-lg shrink-0">
                              <Radio className="w-2.5 h-2.5 text-red-600 shrink-0 animate-pulse" />
                              <span>Emergency On-Call</span>
                            </span>
                          )}
                        </div>

                        {d.additionalInfoRequested && (
                          <div className="p-2.5 rounded-lg bg-blue-50/80 border border-blue-200 text-[11px] text-blue-900 min-w-0">
                            <span className="font-bold block">Additional Info Requested:</span>
                            <p className="text-blue-800 leading-tight mt-0.5 break-words">{d.additionalInfoRequested}</p>
                          </div>
                        )}

                        {/* Reviewer Notes or Deferral reason if present */}
                        {d.verificationNotes && (
                          <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200/80 text-[11px] text-amber-900 min-w-0">
                            <span className="font-bold block">Review Notes:</span>
                            <p className="text-amber-800 leading-tight mt-0.5 break-words">{d.verificationNotes}</p>
                            {d.verifiedBy && (
                              <span className="text-[10px] text-amber-700/80 mt-1 block truncate">
                                Handled by: {d.verifiedBy}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Card Actions: Review Application + Verify / Request Info / Unverify */}
                    <div className="pt-3 border-t border-slate-100 space-y-2 w-full">
                      <button
                        onClick={() => {
                          setSelectedDonorForReview(d);
                          setDonorReviewNotes(d.verificationNotes || '');
                        }}
                        className="w-full py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>Review Full Application</span>
                      </button>

                      <div className="w-full text-xs">
                        {d.verificationStatus === 'Pending' ? (
                          <div className="space-y-2 w-full">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                              <button
                                onClick={() => handleVerifyDonorWithNotes(d)}
                                className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors text-center"
                                title="Approve donor and send automated confirmation email"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">Verify & Email</span>
                              </button>
                              <button
                                onClick={() => handleOpenUnverifyDonorModal(d)}
                                className="w-full py-2 px-3 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold transition-colors text-center"
                                title="Reject application and send status notification email"
                              >
                                <span className="truncate">Reject...</span>
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setDonorForInfoRequest(d);
                                setDonorRequestedInfoText(d.additionalInfoRequested || '');
                                setDonorRequestInfoModalOpen(true);
                              }}
                              className="w-full py-2 px-3 rounded-xl border border-amber-200 bg-amber-50/70 hover:bg-amber-100 text-amber-800 font-bold flex items-center justify-center gap-1.5 transition-colors"
                              title="Ask donor for additional verification details via email"
                            >
                              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                              <span>Request Additional Info</span>
                            </button>
                          </div>
                        ) : d.verificationStatus === 'Verified' ? (
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 w-full">
                            <div className="text-emerald-700 font-bold flex items-center justify-center sm:justify-start gap-1 text-[11px] py-1">
                              <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>Verified Certified</span>
                            </div>
                            <button
                              onClick={() => handleOpenUnverifyDonorModal(d)}
                              className="w-full sm:w-auto py-2 sm:py-1.5 px-3 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 font-bold text-xs transition-colors flex items-center justify-center gap-1 shrink-0"
                              title="Unverify donor and send automated notification email"
                            >
                              <XCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>Unverify Donor</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 w-full">
                            <div className="text-rose-600 font-bold text-[11px] flex items-center justify-center sm:justify-start gap-1 py-1">
                              <XCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>Unverified</span>
                            </div>
                            <button
                              onClick={() => handleVerifyDonorWithNotes(d)}
                              className="w-full sm:w-auto py-2 sm:py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1 shrink-0"
                              title="Re-verify donor and send automated confirmation email"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>Re-Verify</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            TAB 4: BLOOD REQUESTS
        ======================================================== */}
        {activeTab === 'requests' && (
          <div className="p-4 sm:p-8 space-y-6 max-w-7xl mx-auto w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-slate-900">Blood Requests Dispatch Center</h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Monitor hospital emergencies, find matching campus donors, and confirm dispatches
                </p>
              </div>

              <button
                onClick={() => setNewRequestModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-xs bg-[#C62828] hover:bg-[#7F1D1D] text-white shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Create Blood Request</span>
              </button>
            </div>

            {/* Filter Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search patient, hospital, city or case code..."
                  value={requestSearch}
                  onChange={(e) => setRequestSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#C62828] outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={requestUrgencyFilter}
                  onChange={(e) => setRequestUrgencyFilter(e.target.value as any)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
                >
                  <option value="All">All Urgencies</option>
                  <option value="Critical">Critical</option>
                  <option value="Urgent">Urgent</option>
                  <option value="Scheduled">Scheduled</option>
                </select>

                <select
                  value={requestStatusFilter}
                  onChange={(e) => setRequestStatusFilter(e.target.value as any)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
                >
                  <option value="All">All Statuses</option>
                  <option value="Donor Search Active">Search Active</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Donor Found">Donor Found</option>
                  <option value="Donation Confirmed">Donation Confirmed</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

            {/* Requests List */}
            <div className="space-y-4">
              {filteredRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm hover:border-slate-300 transition-all space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <BloodGroupBadge bloodGroup={req.bloodGroup} size="lg" />
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-extrabold text-base text-slate-900">{req.patientName}</h3>
                          <span
                            className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                              req.urgency === 'Critical'
                                ? 'bg-red-100 text-red-800'
                                : req.urgency === 'Urgent'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {req.urgency}
                          </span>
                          <span className="text-xs font-bold text-slate-600">
                            ({req.unitsRequired} Units Required)
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-2">
                          <span>
                            {req.hospitalName} ({req.hospitalCity})
                          </span>
                          <span>
                            Required by: {req.requiredDate} {req.requiredTime}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="text-left sm:text-right">
                      <span className="text-xs font-mono font-bold text-slate-500 block">{req.requestCode}</span>
                      <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800">
                        {req.status}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <strong className="text-slate-800">Clinical Case Note: </strong>
                    {req.caseDescription}
                  </p>

                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-4 text-slate-600">
                      <span>
                        <strong className="text-slate-800">Attendant: </strong> {req.requesterName}
                      </span>
                      {req.attendantBloodGroup && (
                        <span>
                          <strong className="text-slate-800">Attendant Group: </strong>
                          <span className="font-mono font-bold text-[#C62828]">{req.attendantBloodGroup}</span>
                        </span>
                      )}
                      {req.pickAndDropFacility && (
                        <span>
                          <strong className="text-slate-800">Facility: </strong> {req.pickAndDropFacility}
                        </span>
                      )}
                      <span>
                        <strong className="text-slate-800">Phone: </strong>
                        <a href={`tel:${req.requesterPhone}`} className="text-[#C62828] hover:underline font-mono">
                          {req.requesterPhone}
                        </a>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${req.requesterPhone}`}
                        className="py-1.5 px-3 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold transition-colors inline-flex items-center justify-center text-center"
                      >
                        <span>Call</span>
                      </a>

                      <button
                        onClick={() => {
                          setSelectedRequestForDispatch(req);
                          setDispatchModalOpen(true);
                        }}
                        className="py-1.5 px-4 rounded-lg bg-[#C62828] hover:bg-[#7F1D1D] text-white font-bold transition-colors inline-flex items-center justify-center text-center"
                      >
                        <span>Dispatch</span>
                      </button>

                      <select
                        value={req.status}
                        onChange={(e) => {
                          updateRequestStatus(req.id, e.target.value as RequestStatus, 'Status updated by coordinator.');
                          showToast('Status Updated', `Case ${req.requestCode} set to ${e.target.value}.`, 'info');
                        }}
                        className="py-1.5 px-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
                      >
                        <option value="Submitted">Submitted</option>
                        <option value="Under Review">Under Review</option>
                        <option value="Donor Search Active">Search Active</option>
                        <option value="Donor Found">Donor Found</option>
                        <option value="Donation Confirmed">Donation Confirmed</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 5: EMERGENCY MATCHING
        ======================================================== */}
        {activeTab === 'emergency-matching' && (
          <div className="p-4 sm:p-8 space-y-6 max-w-7xl mx-auto w-full">
            <div>
              <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                <Activity className="w-6 h-6 text-[#C62828]" />
                <span>Emergency Blood Matching Engine</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Real-time recipient-donor compatibility algorithm for trauma cases and urgent surgeries
              </p>
            </div>

            {/* Matching Criteria Card */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm space-y-5">
              <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider text-slate-400">
                1. Select Emergency Case or Custom Patient Blood Group
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Select Active Request</label>
                  <select
                    value={matchingSelectedRequest}
                    onChange={(e) => setMatchingSelectedRequest(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                  >
                    <option value="custom">Manual Emergency Simulation</option>
                    {requests.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.requestCode}: {r.patientName} ({r.bloodGroup})
                      </option>
                    ))}
                  </select>
                </div>

                {matchingSelectedRequest === 'custom' && (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Patient Blood Group Needed</label>
                    <select
                      value={matchingTargetBloodGroup}
                      onChange={(e) => setMatchingTargetBloodGroup(e.target.value as BloodGroup)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-black text-[#C62828]"
                    >
                      {(['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'] as BloodGroup[]).map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Destination Hospital</label>
                  <select
                    value={matchingTargetHospital}
                    onChange={(e) => setMatchingTargetHospital(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                  >
                    {MAJOR_HOSPITALS.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Compatibility Guide Banner */}
              <div className="p-4 rounded-xl bg-red-50 border border-red-200/80 text-xs text-red-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="font-extrabold block">Transfusion Compatibility Rule:</span>
                  <span className="text-[11px] text-red-800">
                    Patient requires red blood cells from compatible donors ({
                      COMPATIBILITY_DATA[
                        matchingSelectedRequest === 'custom'
                          ? matchingTargetBloodGroup
                          : requests.find((r) => r.id === matchingSelectedRequest)?.bloodGroup || 'O-'
                      ]?.canReceiveFrom.join(', ')
                    })
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-sm font-black text-[#C62828]">
                    {matchingCompatibleDonors.length} Compatible Donors Ready
                  </span>
                </div>
              </div>
            </div>

            {/* Compatible Donors Dispatch List */}
            <div className="space-y-3">
              <h3 className="font-extrabold text-sm text-slate-900">
                Compatible Campus Donors Mobilization Queue ({matchingCompatibleDonors.length})
              </h3>

              {matchingCompatibleDonors.length === 0 ? (
                <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 text-xs">
                  No donors currently flagged as Available for this blood group. Please reach out to volunteer reserves.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {matchingCompatibleDonors.map((d) => (
                    <div
                      key={d.id}
                      className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col justify-between space-y-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <BloodGroupBadge bloodGroup={d.bloodGroup} size="sm" />
                          <span className="text-[10px] bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                            Immediate Available
                          </span>
                        </div>
                        <div>
                          <h4 className="font-extrabold text-sm text-slate-900">{d.name}</h4>
                          <p className="text-xs text-slate-500">{d.department || 'UET Narowal'}</p>
                          <p className="text-[11px] text-slate-600 mt-1 flex items-center gap-1 font-mono">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{d.phone}</span>
                          </p>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                        <a
                          href={`tel:${d.phone}`}
                          className="flex-1 py-1.5 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1"
                        >
                          <Phone className="w-3 h-3 text-slate-500" />
                          <span>Call</span>
                        </a>

                        <a
                          href={generateWhatsAppUrl(d.phone, {
                            bloodGroup: matchingTargetBloodGroup,
                            hospital: matchingTargetHospital,
                            units: matchingUnitsNeeded,
                          })}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 6: DONORS DIRECTORY
        ======================================================== */}
        {activeTab === 'donors-directory' && (
          <div className="p-4 sm:p-8 space-y-6 max-w-7xl mx-auto w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-slate-900">Campus Donors Directory</h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Browse, search, and mobilize verified donors from UET Narowal and regional hostels
                </p>
              </div>

              {compatibilityCheckGroup !== 'None' && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-200 px-3 py-1.5 rounded-xl text-xs">
                  <span className="font-bold text-[#C62828]">Filtered for Patient: {compatibilityCheckGroup}</span>
                  <button
                    onClick={() => setCompatibilityCheckGroup('None')}
                    className="p-0.5 text-red-500 hover:text-red-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Filter Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
              <div className="flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search by donor name, phone, department, area..."
                    value={donorSearch}
                    onChange={(e) => setDonorSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#C62828] outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={donorGroupFilter}
                    onChange={(e) => setDonorGroupFilter(e.target.value as any)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
                  >
                    <option value="All">All Blood Types</option>
                    {(['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'] as BloodGroup[]).map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>

                  <select
                    value={donorAvailabilityFilter}
                    onChange={(e) => setDonorAvailabilityFilter(e.target.value as any)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Available">Available Only</option>
                    <option value="Unavailable">Unavailable</option>
                    <option value="Temporarily Ineligible">Temporarily Ineligible</option>
                  </select>

                  <select
                    value={donorCampusFilter}
                    onChange={(e) => setDonorCampusFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
                  >
                    <option value="All">All Campus Locations</option>
                    {UET_CAMPUSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Donors Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDonors.map((donor) => (
                <div
                  key={donor.id}
                  className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm hover:border-slate-300 transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <BloodGroupBadge bloodGroup={donor.bloodGroup} size="md" />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="font-extrabold text-sm text-slate-900">{donor.name}</h4>
                            {donor.verificationStatus === 'Verified' && (
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" title="Verified Donor" />
                            )}
                          </div>
                          <p className="text-xs text-slate-500 truncate max-w-[160px]">
                            {donor.department || 'UET Narowal'}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          donor.availabilityStatus === 'Available'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                            : 'bg-amber-50 text-amber-700 border border-amber-200/60'
                        }`}
                      >
                        {donor.availabilityStatus}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600 pt-1">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{donor.area || donor.campus || 'UET Campus'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Last Donated: {donor.lastDonationDate || 'None on record'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Award className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          Total Donations:{' '}
                          <strong className="text-slate-900">{donor.donationCount || 0} Units</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <a
                      href={`tel:${donor.phone}`}
                      className="py-1.5 px-3 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs transition-colors flex items-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      <span>Call</span>
                    </a>

                    <button
                      onClick={() => {
                        setSelectedDonorForContact(donor);
                        setContactDonorModalOpen(true);
                      }}
                      className="flex-1 py-1.5 px-3 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Contact / Dispatch</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 7: DONATION RECORD & CLINICAL HISTORY
        ======================================================== */}
        {activeTab === 'donation-record' && (
          <div className="p-4 sm:p-8 space-y-6 max-w-7xl mx-auto w-full">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                  <History className="w-6 h-6 text-[#C62828]" />
                  <span>Donation Records Log &amp; History</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Real-time unified ledger of every blood request intake, patient &amp; attendant details, donor fulfillment, and live arrangement status synced to Excel.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shrink-0">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Real-Time Excel Sync ({filteredDonationLedger.length} Rows)</span>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
                <span className="text-slate-400 text-xs font-bold uppercase">Total Logged Cases</span>
                <p className="text-2xl font-black text-slate-900 mt-1">
                  {unifiedDonationLedger.length} Records
                </p>
                <span className="text-[11px] text-slate-500 mt-0.5 block font-medium">All requests &amp; campus drives</span>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
                <span className="text-slate-400 text-xs font-bold uppercase">Total Units Tracked</span>
                <p className="text-2xl font-black text-[#C62828] mt-1">
                  {unifiedDonationLedger.reduce((sum, r) => sum + (r.unitsRequired || 1), 0)} Units
                </p>
                <span className="text-[11px] text-slate-500 mt-0.5 block font-medium">Requested &amp; collected bags</span>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
                <span className="text-slate-400 text-xs font-bold uppercase">arranged/completed</span>
                <p className="text-2xl font-black text-emerald-600 mt-1">
                  {unifiedDonationLedger.filter((r) => r.isArrangedOrCompleted).length} Completed
                </p>
                <span className="text-[11px] text-slate-500 mt-0.5 block font-medium">Confirmed by admin/coordinator</span>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
                <span className="text-slate-400 text-xs font-bold uppercase">Active / Pending</span>
                <p className="text-2xl font-black text-amber-600 mt-1">
                  {unifiedDonationLedger.filter((r) => !r.isArrangedOrCompleted).length} Open
                </p>
                <span className="text-[11px] text-slate-500 mt-0.5 block font-medium">Awaiting arrangement / search</span>
              </div>
            </div>

            {/* Records Search & Filter Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
              {/* Search Bar */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by Request Code, Patient, Attendant, Phone, Email, Facility, Hospital, Donor, or Status..."
                  value={recordSearch}
                  onChange={(e) => setRecordSearch(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm outline-none focus:ring-2 focus:ring-[#C62828] bg-slate-50/50"
                />
                {recordSearch && (
                  <button
                    onClick={() => setRecordSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    title="Clear Search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Status & Hospital Filters on screen */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
                    <Filter className="w-3.5 h-3.5" />
                    <span>Filter:</span>
                  </span>
                  {[
                    { label: 'All Records', value: 'All', count: unifiedDonationLedger.length },
                    {
                      label: 'arranged/completed',
                      value: 'ArrangedCompleted',
                      count: unifiedDonationLedger.filter((r) => r.isArrangedOrCompleted).length,
                    },
                    {
                      label: 'Active / Pending',
                      value: 'ActivePending',
                      count: unifiedDonationLedger.filter((r) => !r.isArrangedOrCompleted).length,
                    },
                  ].map((filterTab) => (
                    <button
                      key={filterTab.value}
                      onClick={() => setRecordStatusFilter(filterTab.value as any)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                        recordStatusFilter === filterTab.value
                          ? 'bg-[#C62828] text-white shadow-sm ring-2 ring-[#C62828]/20'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <span>{filterTab.label}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                          recordStatusFilter === filterTab.value
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-200 text-slate-700 font-semibold'
                        }`}
                      >
                        {filterTab.count}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={recordHospitalFilter}
                    onChange={(e) => setRecordHospitalFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white outline-none focus:ring-2 focus:ring-[#C62828]"
                  >
                    <option value="All">All Hospital Venues ({MAJOR_HOSPITALS.length})</option>
                    {MAJOR_HOSPITALS.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={exportDonationRecordsToExcel}
                    className="py-1.5 px-3 rounded-xl font-bold text-xs bg-emerald-700 hover:bg-emerald-800 text-white shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
                    title="Download complete real-time blood requests & donation ledger in Microsoft Excel (.xlsx) format"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-200" />
                    <span>Download Excel Sheet (.xlsx)</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Records Table (div:nth-of-type(4)) — All Blood Request Intake Details + Arrangement Status Last Column */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
              {filteredDonationLedger.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                    <History className="w-6 h-6" />
                  </div>
                  <h4 className="font-extrabold text-sm text-slate-800">No Records Found</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    {recordSearch
                      ? `No records matched "${recordSearch}". Try searching by another keyword or reset your filters.`
                      : 'No blood requests or donation records logged under this filter.'}
                  </p>
                  {(recordSearch || recordHospitalFilter !== 'All' || recordStatusFilter !== 'All') && (
                    <button
                      onClick={() => {
                        setRecordSearch('');
                        setRecordHospitalFilter('All');
                        setRecordStatusFilter('All');
                      }}
                      className="px-4 py-1.5 text-xs font-bold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Reset Filters</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-600 min-w-[1480px]">
                    <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 font-bold border-b border-slate-100">
                      <tr>
                        <th className="py-3 px-4">Request Code &amp; Urgency</th>
                        <th className="py-3 px-4">Patient &amp; Blood Need</th>
                        <th className="py-3 px-4">Hospital, Ward &amp; Schedule</th>
                        <th className="py-3 px-4">Attendant &amp; Contacts</th>
                        <th className="py-3 px-4">Attendant Group &amp; Facility</th>
                        <th className="py-3 px-4">Medical Case Summary</th>
                        <th className="py-3 px-4">Donor &amp; Verification Log</th>
                        <th className="py-3 px-4">Request / Arrangement Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredDonationLedger.map((row) => (
                        <tr key={row.id} className="hover:bg-slate-50/70 transition-colors align-top">
                          {/* 1. Request Code, Submitted Timestamp & Urgency */}
                          <td className="py-3.5 px-4 space-y-1.5 whitespace-nowrap">
                            <span className="inline-block text-[11px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200">
                              {row.requestCode}
                            </span>
                            <div>
                              <span
                                className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                                  row.urgency === 'Critical'
                                    ? 'bg-red-100 text-red-800 border border-red-200'
                                    : row.urgency === 'Urgent'
                                    ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                                }`}
                              >
                                {row.urgency}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 font-mono">
                              {row.submittedAt ? new Date(row.submittedAt).toLocaleString() : '—'}
                            </p>
                          </td>

                          {/* 2. Patient Full Name, Age, Blood Group & Units Required */}
                          <td className="py-3.5 px-4 space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md font-black text-[11px] bg-red-100 text-[#C62828] border border-red-200 shrink-0">
                                {row.bloodGroup}
                              </span>
                              <div>
                                <p className="font-bold text-slate-900 flex items-center gap-1">
                                  <Heart className="w-3 h-3 text-[#C62828] shrink-0" />
                                  <span>{row.patientName}</span>
                                </p>
                                <span className="text-[10px] text-slate-500 block">
                                  {row.patientAge ? `Age: ${row.patientAge} yrs • ` : ''}
                                  <strong className="text-[#C62828]">{row.unitsRequired} Unit(s) Required</strong>
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* 3. Hospital, City, Ward/Area, Required Date & Time */}
                          <td className="py-3.5 px-4 space-y-1 max-w-[230px]">
                            <p className="font-bold text-slate-800">{row.hospitalName}</p>
                            <p className="text-[11px] text-slate-500 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>
                                {row.hospitalCity}
                                {row.hospitalCampusArea ? ` • ${row.hospitalCampusArea}` : ''}
                              </span>
                            </p>
                            <p className="text-[11px] text-slate-600 flex items-center gap-1 font-medium">
                              <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>
                                {row.requiredDate || 'N/A'}
                                {row.requiredTime ? ` (${row.requiredTime})` : ''}
                              </span>
                            </p>
                          </td>

                          {/* 4. Attendant Name, Relationship, Primary Phone, Alt Phone, Email */}
                          <td className="py-3.5 px-4 space-y-1 max-w-[220px]">
                            <p className="font-bold text-slate-900">
                              {row.requesterName || '—'}
                              {row.relationshipToPatient && (
                                <span className="ml-1 text-[10px] font-semibold text-slate-500">
                                  ({row.relationshipToPatient})
                                </span>
                              )}
                            </p>
                            {row.requesterPhone && (
                              <a
                                href={`tel:${row.requesterPhone}`}
                                className="text-[11px] text-[#C62828] hover:underline font-mono font-semibold flex items-center gap-1"
                              >
                                <Phone className="w-3 h-3 shrink-0" />
                                <span>{row.requesterPhone}</span>
                              </a>
                            )}
                            {row.alternativePhone && (
                              <p className="text-[10px] text-slate-500 font-mono">
                                Alt: {row.alternativePhone}
                              </p>
                            )}
                            {row.requesterEmail && (
                              <p className="text-[10px] text-slate-500 flex items-center gap-1 break-all">
                                <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                                <span>{row.requesterEmail}</span>
                              </p>
                            )}
                          </td>

                          {/* 5. Attendant Blood Group & Pick/Drop Facility */}
                          <td className="py-3.5 px-4 space-y-1 max-w-[190px]">
                            <div>
                              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                                Attendant Group
                              </span>
                              <span className="font-mono font-bold text-slate-800">
                                {row.attendantBloodGroup || 'Not Known'}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                                Pick &amp; Drop / Facility
                              </span>
                              <span className="text-[11px] text-slate-700">
                                {row.pickAndDropFacility || 'None specified'}
                              </span>
                            </div>
                          </td>

                          {/* 6. Medical Case Summary & Coordinator */}
                          <td className="py-3.5 px-4 space-y-1 max-w-[240px]">
                            <p className="text-[11px] text-slate-700 leading-relaxed">
                              {row.caseDescription || 'No extra medical note provided.'}
                            </p>
                            {row.assignedCoordinatorName && (
                              <p className="text-[10px] text-slate-500 font-semibold pt-0.5">
                                Coordinator: {row.assignedCoordinatorName}
                              </p>
                            )}
                          </td>

                          {/* 7. Donor & Verification Log */}
                          <td className="py-3.5 px-4 space-y-1 max-w-[210px]">
                            {row.donorName || row.donorId ? (
                              <>
                                <p className="font-bold text-slate-900">
                                  {row.donorName || 'Verified Donor'}
                                  {row.donorBloodGroup ? ` (${row.donorBloodGroup})` : ''}
                                </p>
                                {row.donorId && (
                                  <span className="text-[10px] text-slate-500 font-mono block">
                                    ID: {row.donorId}
                                  </span>
                                )}
                                {row.donationDate && (
                                  <span className="text-[10px] text-slate-500 font-mono block">
                                    Date: {row.donationDate} • {row.unitsDonated || row.unitsRequired} Unit(s) ({row.donationType || 'Whole Blood'})
                                  </span>
                                )}
                                {row.certificateId && (
                                  <span className="text-[10px] text-emerald-700 font-mono font-semibold block">
                                    Cert: {row.certificateId}
                                  </span>
                                )}
                                {row.verifiedBy && (
                                  <span className="text-[10px] text-slate-500 block truncate max-w-[190px]">
                                    Verified by: {row.verifiedBy}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="text-[11px] text-slate-400 italic">
                                Awaiting donor assignment
                              </span>
                            )}
                          </td>

                          {/* 8. LAST COLUMN: Request / Arrangement Status */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                                row.isArrangedOrCompleted
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : row.arrangementStatusLabel === 'Cancelled' ||
                                    row.arrangementStatusLabel === 'Expired'
                                  ? 'bg-red-50 text-red-700 border border-red-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {row.isArrangedOrCompleted ? (
                                <CheckCircle className="w-3.5 h-3.5" />
                              ) : (
                                <Clock className="w-3.5 h-3.5" />
                              )}
                              <span>{row.arrangementStatusLabel}</span>
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 8: BLOOD DRIVES & EVENTS
        ======================================================== */}
        {activeTab === 'drives' && (
          <div className="p-4 sm:p-8 space-y-6 max-w-7xl mx-auto w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-slate-900">Campus Blood Drives & Camps</h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Organize, manage, and track donation campaigns across UET Narowal faculties and halls
                </p>
              </div>

              <button
                onClick={() => setNewCampModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-xs bg-[#C62828] hover:bg-[#7F1D1D] text-white shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Schedule New Camp</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {campaigns.map((camp) => (
                <div
                  key={camp.id}
                  className="bg-white rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm flex flex-col justify-between"
                >
                  <div className="h-44 w-full relative bg-slate-900">
                    <img
                      src={camp.featuredImage}
                      alt={camp.title}
                      className="w-full h-full object-cover opacity-80"
                    />
                    <div className="absolute top-3 right-3">
                      <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-white text-slate-900 shadow-sm">
                        {getEffectiveCampaignStatus(camp)}
                      </span>
                    </div>
                  </div>

                  <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <h3 className="font-extrabold text-base text-slate-900">{camp.title}</h3>
                      <p className="text-xs text-slate-600 line-clamp-2">{camp.description}</p>
                      <div className="space-y-1.5 pt-2 text-xs text-slate-600">
                        <p className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-[#C62828]" />
                          <span>
                            {camp.date} ({camp.startTime} - {camp.endTime})
                          </span>
                        </p>
                        <p className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#C62828]" />
                          <span>{camp.venue}</span>
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-bold text-slate-700">
                          <span>Target Progress</span>
                          <span>
                            {camp.registeredCount} / {camp.targetUnits} Units
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                          <div
                            className="bg-[#C62828] h-2.5 rounded-full"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.round((camp.registeredCount / (camp.targetUnits || 1)) * 100)
                              )}%`,
                            }}
                          />
                        </div>
                      </div>

                      {/* Event Authority Actions: Edit & Delete */}
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditCamp(camp)}
                          className="flex-1 py-2 px-3 rounded-xl border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                          id={`camp-edit-btn-${camp.id}`}
                          title="Edit this event"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                          <span>Edit Event</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenDeleteCamp(camp)}
                          className="py-2 px-3.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                          id={`camp-delete-btn-${camp.id}`}
                          title="Delete this event"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 9: DONATION VERIFICATIONS
        ======================================================== */}
        {activeTab === 'donation-verifications' && (
          <div className="p-4 sm:p-8 space-y-6 max-w-7xl mx-auto w-full">
            <div>
              <h2 className="text-2xl font-black text-slate-900">Donation Verification Desk</h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Audit and certify blood units logged by donors with official BDS accreditation certificates
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Total Records: {donationRecords.length} ({pendingDonationRecords.length} awaiting verification)
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 font-bold border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">Donor ID</th>
                      <th className="py-3 px-4">Donation Date</th>
                      <th className="py-3 px-4">Hospital / Venue</th>
                      <th className="py-3 px-4">Units</th>
                      <th className="py-3 px-4">Certificate ID</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {donationRecords.map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{rec.donorId.toUpperCase()}</td>
                        <td className="py-3.5 px-4">{rec.donationDate}</td>
                        <td className="py-3.5 px-4 font-medium text-slate-800">{rec.hospitalOrVenue}</td>
                        <td className="py-3.5 px-4 font-black text-[#C62828]">{rec.units} Unit</td>
                        <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500">
                          {rec.certificateId || '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              rec.verificationStatus === 'Verified'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {rec.verificationStatus}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {rec.verificationStatus === 'Pending' ? (
                            <button
                              onClick={() => {
                                setSelectedDonationForVerification(rec);
                                setVerifyDonationModalOpen(true);
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#C62828] hover:bg-[#7F1D1D] text-white transition-colors"
                            >
                              Verify & Issue Certificate
                            </button>
                          ) : (
                            <span className="text-emerald-600 font-bold flex items-center justify-end gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Verified</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 10: VOLUNTEER TEAM & APPLICATIONS
        ======================================================== */}
        {activeTab === 'volunteers' && (
          <div className="p-4 sm:p-8 space-y-6 max-w-7xl mx-auto w-full">
            {/* Header */}
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                Volunteer Applications & Team Management
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Review applicant credentials submitted via "Join Us / Volunteers", evaluate statements, and accept or reject candidates with automated email dispatches.
              </p>
            </div>

            {/* Search Bar before filters + Filters wrapped on screen */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={volunteerSearch}
                  onChange={(e) => setVolunteerSearch(e.target.value)}
                  placeholder="Search applicant by name, email, phone, department, batch, role, or skills..."
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#C62828] bg-slate-50/50"
                />
                {volunteerSearch && (
                  <button
                    onClick={() => setVolunteerSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    title="Clear Search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Filter Buttons displayed on screen without horizontal scroll */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5" />
                  <span>Filter Status:</span>
                </span>
                {[
                  { label: 'All Applications', value: 'All', count: (volunteers || []).length },
                  { label: 'Pending Review', value: 'Pending Review', count: volunteerPendingCount },
                  {
                    label: 'Approved / Active',
                    value: 'Approved',
                    count: (volunteers || []).filter(
                      (v) => v.status === 'Approved' || v.status === 'Active Coordinator'
                    ).length,
                  },
                  {
                    label: 'Rejected',
                    value: 'Rejected',
                    count: (volunteers || []).filter((v) => v.status === 'Rejected').length,
                  },
                ].map((tab) => (
                  <button
                    key={tab.value}
                    onClick={() => setVolunteerStatusFilter(tab.value as any)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      volunteerStatusFilter === tab.value
                        ? 'bg-[#C62828] text-white shadow-sm ring-2 ring-[#C62828]/20'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                        volunteerStatusFilter === tab.value
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-200 text-slate-700 font-semibold'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Volunteer Applications Grid */}
            {filteredVolunteers.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 border border-slate-200/90 text-center space-y-3">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                  <Users className="w-7 h-7" />
                </div>
                <h3 className="font-extrabold text-base text-slate-800">No Volunteer Applications Found</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {volunteerSearch
                    ? `No applications matched "${volunteerSearch}". Try adjusting your keywords or clearing the filter.`
                    : 'No applicant submissions currently under this filter. Prospective volunteers can apply from the "Join Us / Volunteers" page.'}
                </p>
                {(volunteerSearch || volunteerStatusFilter !== 'All') && (
                  <button
                    onClick={() => {
                      setVolunteerSearch('');
                      setVolunteerStatusFilter('All');
                    }}
                    className="mt-2 px-4 py-2 text-xs font-bold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Reset Search & Filters</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredVolunteers.map((vol) => {
                  const isApproved = vol.status === 'Approved' || vol.status === 'Active Coordinator';
                  const isRejected = vol.status === 'Rejected';
                  const isPending = vol.status === 'Pending Review';

                  return (
                    <div
                      key={vol.id}
                      className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow p-5 flex flex-col justify-between space-y-4"
                    >
                      {/* Top Header */}
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#C62828] to-[#8F1D22] text-white font-black text-sm flex items-center justify-center shadow-sm shrink-0">
                              {vol.name
                                .split(' ')
                                .map((n) => n[0])
                                .join('')
                                .substring(0, 2)
                                .toUpperCase()}
                            </div>
                            <div>
                              <h4 className="font-extrabold text-base text-slate-900 leading-tight">
                                {vol.name}
                              </h4>
                              <p className="text-xs text-slate-500 font-medium">
                                Batch {vol.batch} • {vol.department}
                              </p>
                            </div>
                          </div>

                          {/* Status Pill */}
                          <div>
                            {isPending && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                <Clock className="w-3 h-3 text-amber-600" />
                                <span>Pending Review</span>
                              </span>
                            )}
                            {isApproved && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <CheckCircle className="w-3 h-3 text-emerald-600" />
                                <span>Approved</span>
                              </span>
                            )}
                            {isRejected && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-200">
                                <XCircle className="w-3 h-3 text-rose-600" />
                                <span>Rejected</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Preferred Role Badge */}
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-red-50 text-[#C62828] border border-red-100 flex items-center gap-1">
                            <Award className="w-3 h-3" />
                            <span>{vol.preferredRole || 'Campus Volunteer'}</span>
                          </span>
                          <span className="text-[11px] text-slate-500 font-medium">
                            {vol.campus || 'UET Narowal Campus'}
                          </span>
                        </div>

                        {/* Contact details */}
                        <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs space-y-1.5">
                          <div className="flex items-center justify-between text-slate-700">
                            <span className="flex items-center gap-1.5 text-slate-500">
                              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>Email:</span>
                            </span>
                            <a
                              href={`mailto:${vol.email}`}
                              className="font-medium text-[#C62828] hover:underline truncate max-w-[190px]"
                              title={vol.email}
                            >
                              {vol.email}
                            </a>
                          </div>

                          <div className="flex items-center justify-between text-slate-700">
                            <span className="flex items-center gap-1.5 text-slate-500">
                              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>Phone:</span>
                            </span>
                            <a
                              href={`tel:${vol.phone}`}
                              className="font-mono text-slate-800 hover:text-[#C62828]"
                            >
                              {vol.phone}
                            </a>
                          </div>

                          <div className="flex items-center justify-between text-slate-500 text-[11px]">
                            <span>Applied Date:</span>
                            <span className="font-medium text-slate-700">
                              {vol.appliedAt ? new Date(vol.appliedAt).toLocaleDateString() : 'Recent'}
                            </span>
                          </div>
                        </div>

                        {/* Skills */}
                        {vol.skills && vol.skills.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-[11px] font-bold text-slate-600 block">Applicant Skills:</span>
                            <div className="flex flex-wrap gap-1">
                              {vol.skills.map((skill) => (
                                <span
                                  key={skill}
                                  className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Statement Excerpt */}
                        {vol.statement && (
                          <div className="bg-slate-50/80 p-2.5 rounded-xl border border-slate-200/60 text-xs text-slate-600 italic">
                            <p className="line-clamp-2">"{vol.statement}"</p>
                          </div>
                        )}

                        {/* Decision & Email status info */}
                        {isApproved && (
                          <div className="bg-emerald-50/80 rounded-xl p-2.5 border border-emerald-200/80 text-[11px] text-emerald-900 space-y-1">
                            <div className="flex items-center gap-1 font-bold text-emerald-800">
                              <Mail className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span>Automated Welcome Email Dispatched</span>
                            </div>
                            <p className="text-[10px] text-emerald-700">
                              Delivered to {vol.email} • {vol.reviewedBy ? `Reviewed by ${vol.reviewedBy}` : 'Approved by Admin'}
                            </p>
                          </div>
                        )}

                        {isRejected && (
                          <div className="bg-rose-50/80 rounded-xl p-2.5 border border-rose-200/80 text-[11px] text-rose-900 space-y-1">
                            <div className="flex items-center gap-1 font-bold text-rose-800">
                              <Mail className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                              <span>Automated Decision Email Dispatched</span>
                            </div>
                            <p className="text-[10px] text-rose-700 font-medium">
                              Reason: "{vol.rejectionReason || 'We are not accepting these applications right now'}"
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Card Footer Actions */}
                      <div className="pt-3 border-t border-slate-100 space-y-2">
                        {/* Authority Buttons */}
                        {isPending && (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => handleApproveVolunteer(vol)}
                              className="w-full py-2 px-3 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Accept & Email</span>
                            </button>

                            <button
                              onClick={() => handleOpenRejectVolunteerModal(vol)}
                              className="w-full py-2 px-3 rounded-xl font-bold text-xs bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Reject & Email</span>
                            </button>
                          </div>
                        )}

                        {isApproved && (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleOpenRejectVolunteerModal(vol)}
                              className="w-full py-1.5 px-3 rounded-xl text-xs font-bold bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 transition-colors flex items-center justify-center gap-1"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Revoke / Reject</span>
                            </button>
                          </div>
                        )}

                        {isRejected && (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleApproveVolunteer(vol)}
                              className="w-full py-1.5 px-3 rounded-xl text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 transition-colors flex items-center justify-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Re-evaluate & Accept</span>
                            </button>
                          </div>
                        )}

                        {/* View Full Dossier */}
                        <button
                          onClick={() => setSelectedVolunteerForView(vol)}
                          className="w-full py-1.5 text-center text-xs font-bold text-slate-600 hover:text-[#C62828] flex items-center justify-center gap-1"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>View Full Application Dossier</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Shift Roster & Active Duty Coordinators Section */}
            <div className="pt-6 border-t border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-slate-900">Active Duty Coordinators & Shift Roster</h3>
                  <p className="text-xs text-slate-600">
                    BDS Executive council members and deployed emergency shift leads across campus
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                  <Radio className="w-3 h-3 text-emerald-500 animate-pulse" />
                  <span>Live Roster</span>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  {
                    name: 'Fatima Noor',
                    role: 'Lead Emergency Coordinator',
                    dept: 'Computer Science, UET Narowal',
                    shift: 'Morning & Emergency On-Call (08:00 - 16:00)',
                    phone: '+92 321 4458921',
                    status: 'Active On-Duty',
                  },
                  {
                    name: 'Muhammad Rehan',
                    role: 'Hospital Liaison Lead',
                    dept: 'Electrical Engineering, UET Narowal',
                    shift: 'Evening Transfusion Shift (16:00 - 00:00)',
                    phone: '+92 300 1234567',
                    status: 'On Shift',
                  },
                  {
                    name: 'Areeba Khan',
                    role: 'BDS President & Field Director',
                    dept: 'Electrical Engineering, UET Narowal',
                    shift: 'Executive Oversight & Red Crescent Coordination',
                    phone: '+92 312 9901842',
                    status: 'Active',
                  },
                ].map((vol) => (
                  <div key={vol.name} className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800">
                        {vol.status}
                      </span>
                      <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                    </div>

                    <div>
                      <h4 className="font-extrabold text-base text-slate-900">{vol.name}</h4>
                      <p className="text-xs font-bold text-[#C62828] mt-0.5">{vol.role}</p>
                      <p className="text-[11px] text-slate-500">{vol.dept}</p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                      <p className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{vol.shift}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <a href={`tel:${vol.phone}`} className="font-mono text-slate-800 hover:text-[#C62828]">
                          {vol.phone}
                        </a>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================
            TAB: TEAM MANAGEMENT
        ======================================================== */}
        {activeTab === 'team-management' && (
          <div className="p-4 sm:p-8 space-y-8 max-w-7xl mx-auto w-full">
            {/* ADMIN ONLY: TEAM MEMBER PORTAL VERIFICATION & COORDINATOR ID ISSUANCE */}
            {isAdmin && (
              <section
                className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-5"
                id="admin-team-verification-section"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-[#C62828]" />
                      <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                        Team Member Verification &amp; Portal IDs
                      </h3>
                      {pendingTeamAccounts.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200">
                          {pendingTeamAccounts.length} Pending Approval
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      Approve registered team members to generate and issue their unique Team Coordinator IDs required to log in.
                    </p>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search name, email, Coordinator ID..."
                      value={teamAccountSearch}
                      onChange={(e) => setTeamAccountSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#C62828] focus:border-[#C62828] outline-hidden bg-slate-50/50"
                      id="team-accounts-search-input"
                    />
                  </div>
                </div>

                {/* Status Filter Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'All' as const, label: `All Accounts (${teamAccounts.length})` },
                    { id: 'Pending' as const, label: `Pending Approval (${pendingTeamAccounts.length})` },
                    { id: 'Verified' as const, label: `Verified & IDs Issued (${verifiedTeamAccounts.length})` },
                    { id: 'Rejected' as const, label: `Declined / Revoked (${rejectedTeamAccounts.length})` },
                  ].map((tabOpt) => (
                    <button
                      key={tabOpt.id}
                      type="button"
                      onClick={() => setTeamAccountStatusFilter(tabOpt.id)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        teamAccountStatusFilter === tabOpt.id
                          ? 'bg-[#C62828] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {tabOpt.label}
                    </button>
                  ))}
                </div>

                {/* Accounts Grid */}
                {filteredTeamAccounts.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <Users className="w-9 h-9 text-slate-300 mx-auto" />
                    <p className="text-sm font-bold text-slate-800">No team member accounts in this view</p>
                    <p className="text-xs text-slate-500">
                      New team members who register from Create Account appear here for Admin verification and ID assignment.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredTeamAccounts.map((acc) => {
                      const status = acc.verificationStatus || 'Pending';
                      const isPending = status === 'Pending';
                      const isVerified = status === 'Verified';
                      const isSuspended = acc.status === 'Suspended';

                      return (
                        <div
                          key={acc.id}
                          className={`rounded-2xl p-4 border flex flex-col justify-between space-y-4 transition-all ${
                            isPending
                              ? 'border-amber-200 bg-amber-50/25'
                              : isVerified
                              ? 'border-slate-200/90 bg-white'
                              : 'border-rose-200 bg-rose-50/20'
                          }`}
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="min-w-0">
                                <h4 className="font-extrabold text-sm text-slate-900 truncate">
                                  {acc.name}
                                </h4>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {acc.department || 'UET Narowal'} {acc.batch ? `• ${acc.batch}` : ''}
                                </p>
                              </div>
                              <div className="flex flex-col items-end gap-1 shrink-0">
                                <span
                                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
                                    isVerified
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : isPending
                                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                                      : 'bg-rose-50 text-rose-700 border-rose-200'
                                  }`}
                                >
                                  {isPending ? 'Pending Approval' : status}
                                </span>
                                {isSuspended && (
                                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                                    Suspended
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Assigned Team Coordinator ID Box */}
                            {isVerified && acc.specialId ? (
                              <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200/80 flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">
                                    Issued Coordinator ID
                                  </span>
                                  <span className="font-mono text-xs font-extrabold text-blue-950 truncate block">
                                    {acc.specialId}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleCopyTeamId(acc.specialId!)}
                                  className="p-1.5 rounded-lg bg-white border border-blue-200 text-blue-700 hover:bg-blue-100 cursor-pointer shrink-0"
                                  title="Copy Coordinator ID"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 flex items-center gap-2">
                                <KeyRound className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                <span>
                                  {isPending
                                    ? 'Coordinator ID will be issued upon Admin verification'
                                    : 'No active login ID (access disabled)'}
                                </span>
                              </div>
                            )}

                            <div className="space-y-1 text-[11px] text-slate-600">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-slate-400">Email:</span>
                                <span className="font-medium text-slate-800 truncate">{acc.email}</span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-slate-400">Phone:</span>
                                <span className="font-mono font-bold text-slate-800">{acc.phone || '—'}</span>
                              </div>
                              {acc.verifiedBy && (
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-slate-400">Reviewed by:</span>
                                  <span className="text-slate-700 truncate">{acc.verifiedBy}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Card Footer Actions */}
                          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                            {isPending || !isVerified ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenVerifyTeamModal(acc)}
                                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                                  id={`verify-team-btn-${acc.id}`}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Verify &amp; Issue ID</span>
                                </button>
                                {isPending && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setTeamRejectModalAccount(acc);
                                      setTeamRejectReason('');
                                    }}
                                    className="py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                                  >
                                    Decline
                                  </button>
                                )}
                                {!isPending && acc.id !== 'u-coord' && (
                                  <button
                                    type="button"
                                    onClick={() => deleteTeamAccount(acc.id)}
                                    className="p-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-600 cursor-pointer"
                                    title="Delete account"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleTeamAccountStatus(acc.id, isSuspended ? 'Active' : 'Suspended')
                                  }
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                                    isSuspended
                                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                                      : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                                  }`}
                                >
                                  <Lock className="w-3 h-3" />
                                  <span>{isSuspended ? 'Reactivate' : 'Suspend'}</span>
                                </button>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenVerifyTeamModal(acc)}
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                                    title="Edit Coordinator ID"
                                  >
                                    Edit ID
                                  </button>
                                  {acc.id !== 'u-coord' && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setTeamRejectModalAccount(acc);
                                        setTeamRejectReason('');
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer"
                                      title="Revoke access & ID"
                                    >
                                      Revoke
                                    </button>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* ADMIN ONLY: PUBLIC CORE TEAM & LEADERSHIP PORTRAIT MANAGEMENT (DRIVES TeamPage) */}
            {isAdmin && (
              <section
                className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-5"
                id="admin-core-team-showcase-section"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Camera className="w-5 h-5 text-[#C62828]" />
                      <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                        Public Team Page: Core Team &amp; Executive Portraits
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-red-50 text-[#C62828] border border-red-200">
                        {coreTeamMembers.length} Live Profiles
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      Add new Core Team members, update bios &amp; roles, or upload/change portrait photos displayed on the public Meet Our Team page.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('team')}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
                      id="admin-view-public-team-btn"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>View Team Page</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoreResetConfirmOpen(true)}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                      id="admin-reset-core-team-btn"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restore Defaults</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAddCoreMember('core')}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-[#C62828] hover:bg-[#8F1D22] text-white shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                      id="admin-add-core-team-btn"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Add Core Team Member</span>
                    </button>
                  </div>
                </div>

                {/* Section Filter Tabs & Search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'all' as const, label: `All (${coreTeamMembers.length})` },
                      {
                        id: 'leadership' as const,
                        label: `Executive Leadership (${coreTeamMembers.filter((m) => m.section === 'leadership').length})`,
                      },
                      {
                        id: 'core' as const,
                        label: `Core Team (${coreTeamMembers.filter((m) => m.section === 'core').length})`,
                      },
                      {
                        id: 'secretariat' as const,
                        label: `Secretariat (${coreTeamMembers.filter((m) => m.section === 'secretariat').length})`,
                      },
                      {
                        id: 'operations' as const,
                        label: `Media & Advisory (${coreTeamMembers.filter((m) => m.section === 'operations').length})`,
                      },
                      {
                        id: 'outreach' as const,
                        label: `BMT Directorate (${coreTeamMembers.filter((m) => m.section === 'outreach').length})`,
                      },
                      {
                        id: 'wing-1' as const,
                        label: `Campus Ops Wing (${coreTeamMembers.filter((m) => m.section === 'wing-1').length})`,
                      },
                      {
                        id: 'wing-2' as const,
                        label: `Secretariat Wing (${coreTeamMembers.filter((m) => m.section === 'wing-2').length})`,
                      },
                      {
                        id: 'wing-3' as const,
                        label: `Donor Outreach (${coreTeamMembers.filter((m) => m.section === 'wing-3').length})`,
                      },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCoreSectionFilter(opt.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          coreSectionFilter === opt.id
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search Core Team member..."
                      value={coreSearch}
                      onChange={(e) => setCoreSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#C62828] focus:border-[#C62828] outline-hidden bg-slate-50/50"
                      id="core-team-search-input"
                    />
                  </div>
                </div>

                {/* Core Team Cards */}
                {filteredCoreTeamMembers.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <Users className="w-9 h-9 text-slate-300 mx-auto" />
                    <p className="text-sm font-bold text-slate-800">No Core Team profiles match your filter</p>
                    <p className="text-xs text-slate-500">
                      Click "Add Core Team Member" to add a new public profile or clear your search filter.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredCoreTeamMembers.map((member) => {
                      const initials = member.name
                        .split(' ')
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((p) => p[0]?.toUpperCase() || '')
                        .join('');
                      const sectionBadge =
                        member.section === 'leadership'
                          ? { label: 'Executive Leadership', cls: 'bg-red-50 text-[#C62828] border-red-200' }
                          : member.section === 'secretariat'
                          ? { label: 'Secretariat', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' }
                          : member.section === 'operations'
                          ? { label: 'Media & Advisory', cls: 'bg-sky-50 text-sky-700 border-sky-200' }
                          : member.section === 'outreach'
                          ? { label: 'BMT Directorate', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                          : member.section === 'wing-1'
                          ? { label: 'Campus Ops Wing', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
                          : member.section === 'wing-2'
                          ? { label: 'Secretariat Wing', cls: 'bg-purple-50 text-purple-700 border-purple-200' }
                          : member.section === 'wing-3'
                          ? { label: 'Donor Outreach', cls: 'bg-teal-50 text-teal-700 border-teal-200' }
                          : { label: 'Core Team', cls: 'bg-amber-50 text-amber-800 border-amber-200' };

                      return (
                        <div
                          key={member.id}
                          id={`admin-core-card-${member.id}`}
                          className="rounded-2xl p-4 border border-slate-200/90 bg-white hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-gradient-to-br from-[#FDEEE9] to-[#FDF4F0] border border-slate-200 flex items-center justify-center shrink-0 relative">
                                  {member.photo ? (
                                    <img
                                      src={member.photo}
                                      alt={member.name}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover object-top"
                                    />
                                  ) : (
                                    <span className="font-black text-lg text-[#C62828]">
                                      {initials || 'BD'}
                                    </span>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <span
                                    className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full border mb-1 ${sectionBadge.cls}`}
                                  >
                                    {sectionBadge.label}
                                  </span>
                                  <h4 className="font-extrabold text-sm text-slate-900 truncate">
                                    {member.name}
                                  </h4>
                                  <p className="text-xs font-bold text-[#C62828] truncate">
                                    {member.role}
                                  </p>
                                </div>
                              </div>

                              <BloodGroupBadge bloodGroup={member.bloodGroup} size="sm" />
                            </div>

                            <div className="text-[11px] text-slate-600 space-y-1">
                              <p className="flex items-center gap-1.5 truncate font-medium">
                                <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="truncate">{member.department}</span>
                              </p>
                              <p className="flex items-center gap-1.5 truncate text-slate-500">
                                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="truncate">{member.session}</span>
                              </p>
                            </div>
                          </div>

                          {/* Card Footer: Quick Photo Upload / Remove + Edit + Delete */}
                          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <label
                                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-[#C62828] text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                                title="Upload portrait image for Team page"
                              >
                                <Upload className="w-3 h-3" />
                                <span>{member.photo ? 'Change Photo' : 'Add Photo'}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => handleQuickCorePhotoUpload(member, e)}
                                  className="sr-only"
                                />
                              </label>
                              {member.photo && (
                                <button
                                  type="button"
                                  onClick={() => updateCoreTeamMember(member.id, { photo: '' })}
                                  className="px-2 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 text-[11px] font-semibold cursor-pointer"
                                  title="Clear photo and revert to initials"
                                >
                                  Clear
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenEditCoreMember(member)}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                title="Edit member profile or paste photo URL"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setCoreMemberDeleteTarget(member)}
                                className="p-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 cursor-pointer"
                                title="Remove from public Team page"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Header & Stats Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    Executive Team & Council Management
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Society leadership, executive coordinators, shift duties, and authority privileges across UET Narowal
                </p>
              </div>

              <div className="flex items-center gap-3">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('admin-management')}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Shield className="w-4 h-4" />
                    <span>Manage Admins ({admins.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleOpenAddMemberModal}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#C62828] hover:bg-[#8F1D22] text-white shadow-sm transition-all flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Team Member</span>
                </button>
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Total Council</span>
                  <Users className="w-4 h-4 text-slate-500" />
                </div>
                <div className="text-2xl font-black text-slate-900 mt-2">{teamMembers.length}</div>
                <p className="text-[11px] text-slate-500 mt-0.5 font-medium">BDS leadership & leads</p>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                <div className="flex items-center justify-between text-emerald-600">
                  <span className="text-xs font-bold uppercase tracking-wider">On-Duty Active</span>
                  <Radio className="w-4 h-4 animate-pulse" />
                </div>
                <div className="text-2xl font-black text-emerald-700 mt-2">
                  {teamMembers.filter((m) => m.shiftStatus === 'On Duty').length} Active
                </div>
                <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Dispatch & helpline responsive</p>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Departments</span>
                  <Building2 className="w-4 h-4 text-slate-500" />
                </div>
                <div className="text-2xl font-black text-slate-900 mt-2">
                  {new Set(teamMembers.map((m) => m.department)).size} Facets
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 font-medium">CS, EE, ME, Civil & Basic Sci</p>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                <div className="flex items-center justify-between text-blue-600">
                  <span className="text-xs font-bold uppercase tracking-wider">Helpline Station</span>
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="text-2xl font-black text-slate-900 mt-2">24/7 Live</div>
                <p className="text-[11px] text-blue-700 font-semibold mt-0.5">Clinical Liaison active</p>
              </div>
            </div>

            {/* Filter Pills & Search Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                {/* Role Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  {['All', 'President', 'Operations', 'Outreach', 'Coordinator'].map((rf) => (
                    <button
                      key={rf}
                      onClick={() => setTeamRoleFilter(rf)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                        teamRoleFilter === rf
                          ? 'bg-[#C62828] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {rf === 'All' ? `All Members (${teamMembers.length})` : rf}
                    </button>
                  ))}
                </div>

                {/* Duty status filter & search */}
                <div className="flex items-center gap-2">
                  <select
                    value={teamShiftFilter}
                    onChange={(e) => setTeamShiftFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white outline-none"
                  >
                    <option value="All">All Shifts</option>
                    <option value="On Duty">On Duty</option>
                    <option value="Off Duty">Off Duty</option>
                    <option value="On Leave">On Leave</option>
                  </select>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search leader, role, dept..."
                      value={teamSearch}
                      onChange={(e) => setTeamSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#C62828] focus:border-[#C62828] outline-hidden bg-slate-50/50"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Team Members Grid */}
            {filteredTeamMembers.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="font-extrabold text-slate-800 text-base">No team members match your filter</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Try adjusting search query or selecting "All Members".
                </p>
                <button
                  onClick={() => {
                    setTeamRoleFilter('All');
                    setTeamShiftFilter('All');
                    setTeamSearch('');
                  }}
                  className="mt-4 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredTeamMembers.map((member) => (
                  <div
                    key={member.id}
                    className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      {/* Top Row: Avatar + Name + Blood Group */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${member.avatarBg} text-white font-black text-base flex items-center justify-center shadow-xs shrink-0`}
                          >
                            {member.name.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-extrabold text-base text-slate-900 leading-tight truncate">
                              {member.name}
                            </h4>
                            <span className="inline-block mt-0.5 text-xs font-bold text-[#C62828] bg-red-50 border border-red-200/60 px-2 py-0.5 rounded-md">
                              {member.role}
                            </span>
                          </div>
                        </div>

                        <BloodGroupBadge bloodGroup={member.bloodGroup} size="sm" />
                      </div>

                      {/* Department & Academic Session */}
                      <div className="text-xs text-slate-600 space-y-1 pt-1">
                        <div className="flex items-center gap-1.5 font-medium text-slate-700">
                          <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{member.department}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{member.session} • {member.campus}</span>
                        </div>
                      </div>

                      {/* Station Desk Assignment */}
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          Assigned Station Desk
                        </span>
                        <p className="font-semibold text-slate-800 text-[11px] mt-0.5 flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{member.station}</span>
                        </p>
                      </div>

                      {/* Contact Info */}
                      <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 text-[11px] flex items-center gap-1">
                            <Phone className="w-3 h-3" /> Phone:
                          </span>
                          <a
                            href={`tel:${member.phone}`}
                            className="font-mono text-slate-900 font-bold hover:text-[#C62828]"
                          >
                            {member.phone}
                          </a>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 text-[11px] flex items-center gap-1">
                            <Mail className="w-3 h-3" /> Email:
                          </span>
                          <a
                            href={`mailto:${member.email}`}
                            className="text-slate-700 font-medium hover:text-[#C62828] truncate max-w-[170px]"
                          >
                            {member.email}
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleMemberShift(member.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                          member.shiftStatus === 'On Duty'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                        title="Click to toggle on-duty / off-duty shift"
                      >
                        <Radio
                          className={`w-3 h-3 ${
                            member.shiftStatus === 'On Duty' ? 'text-emerald-600 animate-pulse' : 'text-slate-400'
                          }`}
                        />
                        <span>{member.shiftStatus}</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditMemberModal(member)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors"
                          title="Edit member details"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMember(member.id, member.name)}
                          className="p-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 hover:text-red-800 transition-colors"
                          title="Remove from leadership council"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            TAB: ADMIN MANAGEMENT (ADMIN CONSOLE ONLY)
        ======================================================== */}
        {activeTab === 'admin-management' && isAdmin && (
          <div className="p-4 sm:p-8 space-y-6 max-w-7xl mx-auto w-full" id="admin-management-panel">
            {/* Header & Primary Action */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <Shield className="w-6 h-6 text-[#C62828]" />
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    Administrator Accounts & Access
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Add co-administrators, issue Executive Council Admin IDs, and manage administrative access privileges
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenAddAdminModal}
                id="add-new-admin-btn"
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#C62828] hover:bg-[#8F1D22] text-white shadow-sm transition-all flex items-center gap-2 self-start sm:self-auto cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Add Another Admin</span>
              </button>
            </div>

            {/* Admin Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Total Admins</span>
                  <Shield className="w-4 h-4 text-slate-600" />
                </div>
                <div className="text-2xl font-black text-slate-900 mt-2">{admins.length}</div>
                <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Registered admin accounts</p>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                <div className="flex items-center justify-between text-emerald-600">
                  <span className="text-xs font-bold uppercase tracking-wider">Active Access</span>
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div className="text-2xl font-black text-emerald-700 mt-2">
                  {admins.filter((a) => (a.status || 'Active') === 'Active').length}
                </div>
                <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Authorized for Admin Console</p>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                <div className="flex items-center justify-between text-amber-600">
                  <span className="text-xs font-bold uppercase tracking-wider">Suspended</span>
                  <Lock className="w-4 h-4" />
                </div>
                <div className="text-2xl font-black text-amber-700 mt-2">
                  {admins.filter((a) => a.status === 'Suspended').length}
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Temporarily paused accounts</p>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                <div className="flex items-center justify-between text-blue-600">
                  <span className="text-xs font-bold uppercase tracking-wider">Sign-In Policy</span>
                  <KeyRound className="w-4 h-4" />
                </div>
                <div className="text-lg font-black text-slate-900 mt-2">Email + Admin ID</div>
                <p className="text-[11px] text-blue-700 font-semibold mt-0.5">Compulsory ID verification</p>
              </div>
            </div>

            {/* Search & Status Filter */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {(['All', 'Active', 'Suspended'] as const).map((statusOpt) => (
                  <button
                    key={statusOpt}
                    type="button"
                    onClick={() => setAdminStatusFilter(statusOpt)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      adminStatusFilter === statusOpt
                        ? 'bg-[#C62828] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {statusOpt}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search admin name, email, Admin ID..."
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#C62828] focus:border-[#C62828] outline-hidden bg-slate-50/50"
                />
              </div>
            </div>

            {/* Admin Directory Cards */}
            {filteredAdmins.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <Shield className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="font-extrabold text-slate-800 text-base">No administrator accounts match</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Try clearing your search filter or add a new administrator account.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredAdmins.map((admin) => {
                  const isSelf =
                    currentUser &&
                    (currentUser.id === admin.id ||
                      currentUser.email.toLowerCase() === admin.email.toLowerCase());
                  const isSuspended = admin.status === 'Suspended';

                  return (
                    <div
                      key={admin.id}
                      className={`bg-white rounded-2xl p-5 border shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 ${
                        isSuspended ? 'border-amber-200 bg-amber-50/20' : 'border-slate-200/90'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 text-white font-black text-base flex items-center justify-center shadow-xs shrink-0">
                              {admin.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h4 className="font-extrabold text-base text-slate-900 leading-tight truncate">
                                  {admin.name}
                                </h4>
                                {isSelf && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                    You
                                  </span>
                                )}
                              </div>
                              <span className="inline-block mt-0.5 text-[11px] font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md truncate max-w-full">
                                {admin.designation || 'Executive Administrator'}
                              </span>
                            </div>
                          </div>

                          <span
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border shrink-0 ${
                              isSuspended
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {isSuspended ? 'Suspended' : 'Active'}
                          </span>
                        </div>

                        {/* Executive Admin ID Box */}
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                              Executive Admin ID
                            </span>
                            <span className="font-mono text-xs font-extrabold text-[#C62828] truncate block">
                              {admin.specialId || 'BDS-A-0001'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyAdminId(admin.specialId || 'BDS-A-0001')}
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer shrink-0"
                            title="Copy Admin ID"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Department & Contact */}
                        <div className="text-xs text-slate-600 space-y-1.5 pt-1">
                          <div className="flex items-center gap-1.5 font-medium text-slate-700">
                            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{admin.department || 'Executive Council, UET Narowal'}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-400 text-[11px] flex items-center gap-1">
                              <Mail className="w-3 h-3" /> Email:
                            </span>
                            <span className="text-slate-800 font-medium truncate max-w-[185px]">
                              {admin.email}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-400 text-[11px] flex items-center gap-1">
                              <Phone className="w-3 h-3" /> Phone:
                            </span>
                            <span className="font-mono text-slate-900 font-bold">
                              {admin.phone || '—'}
                            </span>
                          </div>
                        </div>

                        <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1">
                          <span>Added by: {admin.addedBy || 'System'}</span>
                          <span>{new Date(admin.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>

                      {/* Actions Footer */}
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          disabled={Boolean(isSelf)}
                          onClick={() =>
                            updateAdmin(admin.id, {
                              status: isSuspended ? 'Active' : 'Suspended',
                            })
                          }
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                            isSelf
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : isSuspended
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 cursor-pointer'
                              : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer'
                          }`}
                          title={isSelf ? 'Cannot suspend your own active session' : 'Toggle admin status'}
                        >
                          <Lock className="w-3 h-3" />
                          <span>{isSuspended ? 'Reactivate' : 'Suspend'}</span>
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditAdminModal(admin)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                            title="Edit administrator details"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(isSelf) || admins.length <= 1}
                            onClick={() => removeAdmin(admin.id)}
                            className={`p-1.5 rounded-lg border transition-colors ${
                              isSelf || admins.length <= 1
                                ? 'border-slate-200 text-slate-300 cursor-not-allowed'
                                : 'border-red-200 hover:bg-red-50 text-red-600 hover:text-red-800 cursor-pointer'
                            }`}
                            title={isSelf ? 'Cannot remove your own account' : 'Revoke administrator access'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            TAB: GALLERY MANAGEMENT (ADMINS & COORDINATORS)
        ======================================================== */}
        {activeTab === 'gallery-management' && (
          <div className="p-4 sm:p-8 space-y-6 max-w-7xl mx-auto w-full" id="gallery-management-panel">
            {/* Header Banner */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                  Gallery & Story Album Management
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Add new photos, replace existing pictures, edit captions, or organize story stacks across the public gallery.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('gallery')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#C62828]" />
                  <span>Open Public Gallery</span>
                </button>
                <button
                  type="button"
                  onClick={resetGalleryToDefaults}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                  title="Restore initial BDS photos and albums"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore Defaults</span>
                </button>
                <button
                  type="button"
                  onClick={openDashCreateAlbum}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>New Album</span>
                </button>
                <button
                  type="button"
                  onClick={openDashAddPhoto}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C62828] hover:bg-[#8F1D22] text-white text-xs font-bold shadow-sm cursor-pointer"
                  id="dashboard-add-gallery-photo-btn"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Photo</span>
                </button>
              </div>
            </div>

            {pendingGallerySubmissions.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-amber-950">
                      {pendingGallerySubmissions.length} Gallery Moment
                      {pendingGallerySubmissions.length === 1 ? '' : 's'} Pending Verification
                    </h3>
                    <p className="text-xs text-amber-800 mt-0.5">
                      Review submitted campus photos and approve to publish live or reject with feedback.
                    </p>
                  </div>
                </div>
                {gallerySubTab !== 'pending' && (
                  <button
                    type="button"
                    onClick={() => {
                      setGallerySubTab('pending');
                      setGallerySubmissionStatusFilter('pending');
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs shrink-0 cursor-pointer"
                  >
                    Review Pending Queue
                  </button>
                )}
              </div>
            )}

            {/* Summary KPIs & Sub-tab Switch */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setGallerySubTab('pending')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    gallerySubTab === 'pending'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : pendingGallerySubmissions.length > 0
                      ? 'bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Pending Approvals ({pendingGallerySubmissions.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGallerySubTab('photos')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    gallerySubTab === 'photos'
                      ? 'bg-[#C62828] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Individual Photos ({galleryItems.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGallerySubTab('albums')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    gallerySubTab === 'albums'
                      ? 'bg-[#C62828] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Story Stack Albums ({galleryAlbums.length})</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={gallerySearch}
                    onChange={(e) => setGallerySearch(e.target.value)}
                    placeholder="Search title or location..."
                    className="pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-[#C62828]/20 w-52"
                  />
                </div>
                <select
                  value={galleryCategoryFilter}
                  onChange={(e) =>
                    setGalleryCategoryFilter(e.target.value as 'all' | GalleryItem['category'])
                  }
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white font-semibold outline-none"
                >
                  <option value="all">All Categories</option>
                  <option value="camps">Blood Camps</option>
                  <option value="volunteers">Volunteers & Honors</option>
                  <option value="rallies">Awareness Walks</option>
                  <option value="emergency">Emergency Transit</option>
                  <option value="campus">Campus Life</option>
                </select>
              </div>
            </div>

            {gallerySubTab === 'pending' ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      {
                        id: 'pending',
                        label: `Pending (${pendingGallerySubmissions.length})`,
                      },
                      {
                        id: 'approved',
                        label: `Approved (${gallerySubmissions.filter((s) => s.status === 'approved').length})`,
                      },
                      {
                        id: 'rejected',
                        label: `Rejected (${gallerySubmissions.filter((s) => s.status === 'rejected').length})`,
                      },
                      {
                        id: 'all',
                        label: `All Submissions (${gallerySubmissions.length})`,
                      },
                    ] as const
                  ).map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setGallerySubmissionStatusFilter(pill.id)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        gallerySubmissionStatusFilter === pill.id
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                {filteredGallerySubmissions.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
                    <ImageIcon className="w-8 h-8 text-slate-300 mx-auto" />
                    <h3 className="text-sm font-extrabold text-slate-800">
                      No gallery submissions in this filter
                    </h3>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      When students or donors submit a photo from the public Gallery page, it appears here immediately with a real-time Admin alert for verification.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredGallerySubmissions.map((sub) => (
                      <div
                        key={sub.id}
                        className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col justify-between"
                      >
                        <div>
                          <div
                            className="relative h-52 bg-slate-900 overflow-hidden cursor-pointer group"
                            onClick={() => setGalleryPreviewSubmission(sub)}
                          >
                            <img
                              src={sub.image}
                              alt={sub.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/95 text-[#C62828] text-[10px] font-black uppercase tracking-wider shadow-xs">
                              {sub.categoryLabel}
                            </span>
                            <span
                              className={`absolute top-3 right-3 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-xs ${
                                sub.status === 'pending'
                                  ? 'bg-amber-500 text-white'
                                  : sub.status === 'approved'
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-red-600 text-white'
                              }`}
                            >
                              {sub.status}
                            </span>
                            <div className="absolute bottom-2 right-2 px-2 py-1 rounded-lg bg-black/65 text-white text-[10px] font-bold flex items-center gap-1">
                              <Eye className="w-3 h-3" />
                              <span>Preview</span>
                            </div>
                          </div>

                          <div className="p-4 space-y-2">
                            <h3 className="text-sm font-extrabold text-slate-900">
                              {sub.title}
                            </h3>
                            <p className="text-xs text-slate-600 line-clamp-3">
                              {sub.description}
                            </p>
                            <div className="text-[11px] text-slate-500 space-y-1 pt-1">
                              <div className="flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-[#C62828] shrink-0" />
                                <span>{sub.location}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>
                                  Submitted by <strong>{sub.submittedBy}</strong>
                                  {sub.submitterEmail ? ` (${sub.submitterEmail})` : ''}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>{new Date(sub.submittedAt).toLocaleString()}</span>
                              </div>
                            </div>

                            {sub.status !== 'pending' && (
                              <div
                                className={`mt-2 p-2.5 rounded-xl text-[11px] border ${
                                  sub.status === 'approved'
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                    : 'bg-red-50 border-red-200 text-red-900'
                                }`}
                              >
                                <p className="font-bold">
                                  {sub.status === 'approved' ? 'Approved' : 'Rejected'} by{' '}
                                  {sub.reviewedBy || 'BDS Admin'}
                                </p>
                                {sub.rejectionReason && (
                                  <p className="mt-0.5 text-[11px]">Reason: {sub.rejectionReason}</p>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {sub.status === 'pending' && (
                          <div className="p-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => approveGallerySubmission(sub.id)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approve & Publish</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setGalleryRejectTarget(sub);
                                setGalleryRejectReason(
                                  'Photo could not be verified as a BDS UET Narowal campus moment.'
                                );
                              }}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold transition-colors cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : gallerySubTab === 'photos' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {galleryItems
                  .filter((item) => {
                    const matchCat =
                      galleryCategoryFilter === 'all' || item.category === galleryCategoryFilter;
                    const q = gallerySearch.trim().toLowerCase();
                    const matchQ =
                      !q ||
                      item.title.toLowerCase().includes(q) ||
                      item.location.toLowerCase().includes(q) ||
                      item.description.toLowerCase().includes(q);
                    return matchCat && matchQ;
                  })
                  .map((item) => (
                    <div
                      key={item.id}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
                    >
                      <div className="relative h-48 bg-slate-900 overflow-hidden">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/95 text-[#C62828] text-[10px] font-black uppercase tracking-wider shadow-xs">
                          {item.categoryLabel}
                        </span>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                        <div className="space-y-1">
                          <h3 className="text-sm font-extrabold text-slate-900 line-clamp-2">
                            {item.title}
                          </h3>
                          <p className="text-xs text-slate-500 line-clamp-2">{item.description}</p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 pt-1">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-[#C62828]" />
                              {item.location}
                            </span>
                            <span>•</span>
                            <span>{item.date}</span>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 space-y-2.5">
                          {isAdmin && (() => {
                            const globalIdx = galleryItems.findIndex((g) => g.id === item.id);
                            if (globalIdx === -1) return null;
                            return (
                              <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                <span className="text-[11px] font-extrabold text-slate-700">
                                  Priority #{globalIdx + 1}
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={globalIdx === 0}
                                    onClick={() => moveGalleryItem(item.id, 0)}
                                    className="px-1.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-red-50 hover:border-red-200 hover:text-[#C62828] disabled:opacity-35 text-slate-700 text-[10px] font-bold cursor-pointer disabled:cursor-not-allowed flex items-center gap-0.5"
                                    title="Move photo to top priority (#1)"
                                  >
                                    <ArrowUpToLine className="w-3 h-3" />
                                    <span>Top</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={globalIdx === 0}
                                    onClick={() => moveGalleryItem(item.id, 'up')}
                                    className="p-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-35 text-slate-700 cursor-pointer disabled:cursor-not-allowed"
                                    title="Move photo higher in priority"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={globalIdx >= galleryItems.length - 1}
                                    onClick={() => moveGalleryItem(item.id, 'down')}
                                    className="p-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-35 text-slate-700 cursor-pointer disabled:cursor-not-allowed"
                                    title="Move photo lower in priority"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                  <select
                                    aria-label={`Priority for ${item.title}`}
                                    value={globalIdx + 1}
                                    onChange={(e) => moveGalleryItem(item.id, Number(e.target.value) - 1)}
                                    className="px-1.5 py-0.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-800 outline-none cursor-pointer"
                                  >
                                    {galleryItems.map((_, idx) => (
                                      <option key={idx} value={idx + 1}>
                                        #{idx + 1}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            );
                          })()}

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openDashEditPhoto(item)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Replace / Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDashGalleryDeleteTarget({
                                  type: 'grid',
                                  id: item.id,
                                  title: item.title,
                                })
                              }
                              className="p-2 rounded-xl border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-600 transition-colors cursor-pointer"
                              title="Delete photo"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="space-y-5">
                {galleryAlbums
                  .filter((album) => {
                    const matchCat =
                      galleryCategoryFilter === 'all' || album.category === galleryCategoryFilter;
                    const q = gallerySearch.trim().toLowerCase();
                    const matchQ =
                      !q ||
                      album.title.toLowerCase().includes(q) ||
                      album.location.toLowerCase().includes(q) ||
                      album.curator.name.toLowerCase().includes(q);
                    return matchCat && matchQ;
                  })
                  .map((album) => (
                    <div
                      key={album.id}
                      className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                        <div className="flex items-start gap-4">
                          <img
                            src={album.coverImage}
                            alt={album.title}
                            className="w-20 h-20 rounded-2xl object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-red-50 text-[#C62828] text-[10px] font-black uppercase">
                                {album.categoryLabel}
                              </span>
                              <span className="text-xs font-semibold text-slate-400">
                                {album.date} &bull; {album.allImages.length} Photos
                              </span>
                            </div>
                            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 mt-1">
                              {album.title}
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {album.location} &bull; Curated by {album.curator.name}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {isAdmin && (() => {
                            const globalIdx = galleryAlbums.findIndex((a) => a.id === album.id);
                            if (globalIdx === -1) return null;
                            return (
                              <div className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                <span className="text-[11px] font-extrabold text-slate-700 mr-1">
                                  Priority #{globalIdx + 1}
                                </span>
                                <button
                                  type="button"
                                  disabled={globalIdx === 0}
                                  onClick={() => moveGalleryAlbum(album.id, 0)}
                                  className="px-1.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-red-50 hover:border-red-200 hover:text-[#C62828] disabled:opacity-35 text-slate-700 text-[10px] font-bold cursor-pointer disabled:cursor-not-allowed flex items-center gap-0.5"
                                  title="Move album to top priority (#1)"
                                >
                                  <ArrowUpToLine className="w-3 h-3" />
                                  <span>Top</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={globalIdx === 0}
                                  onClick={() => moveGalleryAlbum(album.id, 'up')}
                                  className="p-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-35 text-slate-700 cursor-pointer disabled:cursor-not-allowed"
                                  title="Move album up"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={globalIdx >= galleryAlbums.length - 1}
                                  onClick={() => moveGalleryAlbum(album.id, 'down')}
                                  className="p-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-35 text-slate-700 cursor-pointer disabled:cursor-not-allowed"
                                  title="Move album down"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <select
                                  aria-label={`Priority for ${album.title}`}
                                  value={globalIdx + 1}
                                  onChange={(e) =>
                                    moveGalleryAlbum(album.id, Number(e.target.value) - 1)
                                  }
                                  className="px-1.5 py-0.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-800 outline-none cursor-pointer"
                                >
                                  {galleryAlbums.map((_, idx) => (
                                    <option key={idx} value={idx + 1}>
                                      #{idx + 1}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => openDashAddAlbumPhoto(album)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#C62828] hover:bg-[#8F1D22] text-white text-xs font-bold cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Photo</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openDashEditAlbum(album)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit Album</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDashGalleryDeleteTarget({
                                type: 'album',
                                id: album.id,
                                title: album.title,
                              })
                            }
                            className="p-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-600 cursor-pointer"
                            title="Delete album"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                        {album.allImages.map((photo, photoIdx) => (
                          <div
                            key={photoIdx}
                            className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 flex flex-col justify-between"
                          >
                            <div className="relative h-36 bg-slate-900">
                              <img
                                src={photo.url}
                                alt={photo.title}
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-bold">
                                #{photoIdx + 1}{photoIdx === 0 ? ' Cover' : ''}
                              </span>
                            </div>
                            <div className="p-3 space-y-2">
                              <p className="text-xs font-bold text-slate-900 line-clamp-1">
                                {photo.title}
                              </p>
                              {isAdmin && album.allImages.length > 1 && (
                                <div className="flex items-center justify-between gap-1 bg-white border border-slate-200 rounded-lg px-1.5 py-1 text-[10px]">
                                  <button
                                    type="button"
                                    disabled={photoIdx === 0}
                                    onClick={() => moveAlbumPhoto(album.id, photoIdx, photoIdx - 1)}
                                    className="p-0.5 rounded hover:bg-slate-100 disabled:opacity-35 text-slate-700 cursor-pointer disabled:cursor-not-allowed"
                                    title="Move photo earlier"
                                  >
                                    <ChevronLeft className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={photoIdx === 0}
                                    onClick={() => moveAlbumPhoto(album.id, photoIdx, 0)}
                                    className="px-1.5 py-0.5 rounded font-bold text-[#C62828] hover:bg-red-50 disabled:text-slate-400 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed"
                                    title="Make this the album cover (#1)"
                                  >
                                    {photoIdx === 0 ? 'Cover #1' : 'Set Cover'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={photoIdx >= album.allImages.length - 1}
                                    onClick={() => moveAlbumPhoto(album.id, photoIdx, photoIdx + 1)}
                                    className="p-0.5 rounded hover:bg-slate-100 disabled:opacity-35 text-slate-700 cursor-pointer disabled:cursor-not-allowed"
                                    title="Move photo later"
                                  >
                                    <ChevronRight className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openDashEditAlbumPhoto(album, photoIdx)}
                                  className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-[11px] font-bold cursor-pointer"
                                >
                                  <RefreshCw className="w-3 h-3" />
                                  <span>Replace / Edit</span>
                                </button>
                                {album.allImages.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDashGalleryDeleteTarget({
                                        type: 'album-photo',
                                        albumId: album.id,
                                        photoIndex: photoIdx,
                                        title: photo.title || `Photo #${photoIdx + 1}`,
                                      })
                                    }
                                    className="p-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 cursor-pointer"
                                    title="Remove photo from album"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            TAB: GUIDE (ARTICLE) APPROVAL
        ======================================================== */}
        {activeTab === 'guide-approvals' && (
          <div className="p-4 sm:p-8 space-y-6 max-w-7xl mx-auto w-full">
            {/* Header & Stats Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    Guide (Article) Approvals & Editorial Desk
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Clinical review, author credentials verification, and publishing workflow for community donation guides
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-500 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
                  <BookOpen className="w-4 h-4 text-[#C62828]" />
                  <span>{articles.length} total educational guides</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setArticleToEdit(null);
                    setArticleEditorMode('create');
                    setArticleEditorOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C62828] hover:bg-[#8F1D25] text-white text-xs font-bold shadow-xs transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>New / Publish Guide</span>
                </button>
              </div>
            </div>

            {/* Filter Pills & Search Bar: Search bar before, and all filter buttons displayed on screen without horizontal scroll */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                {/* Search Bar (Placed Before Filters) */}
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search by title, author, author email, topic..."
                    value={guideSearch}
                    onChange={(e) => setGuideSearch(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#C62828] focus:border-[#C62828] outline-none bg-slate-50/50"
                  />
                  {guideSearch && (
                    <button
                      type="button"
                      onClick={() => setGuideSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full"
                      title="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Status Tabs (All on screen, no horizontal scroll) */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setGuideStatusFilter('All')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      guideStatusFilter === 'All'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span>All Submissions</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                        guideStatusFilter === 'All' ? 'bg-slate-700 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {articles.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGuideStatusFilter('pending')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      guideStatusFilter === 'pending'
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span>Pending Review</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                        guideStatusFilter === 'pending' ? 'bg-amber-600 text-white' : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {pendingArticles.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGuideStatusFilter('approved')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      guideStatusFilter === 'approved'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span>Approved & Live</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                        guideStatusFilter === 'approved' ? 'bg-emerald-700 text-white' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {articles.filter((a) => (a.approvalStatus || 'approved') === 'approved').length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGuideStatusFilter('rejected')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      guideStatusFilter === 'rejected'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span>Rejected</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                        guideStatusFilter === 'rejected' ? 'bg-rose-700 text-white' : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {articles.filter((a) => a.approvalStatus === 'rejected').length}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Articles List */}
            {filteredArticles.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="font-extrabold text-slate-800 text-base">No guides found</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {guideStatusFilter === 'pending'
                    ? 'No submissions are currently pending clinical verification.'
                    : 'Try clearing your search query or selecting a different filter tab.'}
                </p>
                {guideStatusFilter !== 'pending' && (
                  <button
                    onClick={() => {
                      setGuideStatusFilter('pending');
                      setGuideSearch('');
                    }}
                    className="mt-4 px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200"
                  >
                    View Pending Queue
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {filteredArticles.map((article) => {
                  const status = article.approvalStatus || 'approved';
                  return (
                    <div
                      key={article.id}
                      className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all p-5 flex flex-col md:flex-row gap-5"
                    >
                      {/* Image Thumbnail */}
                      <div className="w-full md:w-44 h-32 md:h-auto rounded-xl overflow-hidden shrink-0 bg-slate-100 border border-slate-200 relative">
                        <img
                          src={
                            article.featuredImage || '/images/guide/why-donate-blood.jpeg'
                          }
                          alt={article.title}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-slate-900/80 text-white backdrop-blur-xs">
                          {article.category}
                        </span>
                      </div>

                      {/* Content Details */}
                      <div className="flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            {status === 'pending' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-amber-600" />
                                <span>Pending Editorial Review</span>
                              </span>
                            )}
                            {status === 'approved' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Approved & Published Live</span>
                              </span>
                            )}
                            {status === 'rejected' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-900 border border-rose-300 flex items-center gap-1">
                                <XCircle className="w-3 h-3 text-rose-600" />
                                <span>Rejected</span>
                              </span>
                            )}

                            <span className="text-[11px] text-slate-500 font-medium">
                              {article.readTime || '4 min read'} • Published: {article.publishedDate}
                            </span>
                          </div>

                          <h3 className="text-base font-extrabold text-slate-900 leading-snug hover:text-[#C62828] transition-colors">
                            {article.title}
                          </h3>

                          <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                            {article.summary || article.content.slice(0, 180)}...
                          </p>

                          {/* Rejection notice if present */}
                          {status === 'rejected' && article.rejectionReason && (
                            <div className="mt-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
                              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                              <div>
                                <strong className="font-bold">Rejection Note:</strong> {article.rejectionReason}
                              </div>
                            </div>
                          )}

                          {/* Author credentials card */}
                          {(() => {
                            const authorEmail =
                              article.authorEmail ||
                              (article.author
                                ? `${article.author.toLowerCase().replace(/[^a-z0-9]/g, '.')}@narowal.uet.edu.pk`
                                : 'author@narowal.uet.edu.pk');

                            return (
                              <div className="mt-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5 text-xs">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <div>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                      Author & Title
                                    </span>
                                    <span className="font-extrabold text-slate-900 text-sm block">{article.author}</span>
                                    <span className="text-[11px] text-slate-600 block">{article.authorRole}</span>

                                    {/* Author Email */}
                                    <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                                      <Mail className="w-3.5 h-3.5 text-[#C62828] shrink-0" />
                                      <a
                                        href={`mailto:${authorEmail}?subject=${encodeURIComponent(
                                          `BDS UET Narowal - Educational Guide: "${article.title}"`
                                        )}`}
                                        className="text-[#C62828] hover:underline font-mono truncate"
                                        title={`Send email to ${authorEmail}`}
                                      >
                                        {authorEmail}
                                      </a>
                                    </div>
                                  </div>

                                  <div>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                      Verification & Credentials
                                    </span>
                                    <span className="font-semibold text-slate-800 block">
                                      {article.authorCnicOrRoll || article.authorAffiliation || 'UET Community Contributor'}
                                    </span>
                                    {article.authorPhone && (
                                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-1 font-mono">
                                        <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                                        <span>{article.authorPhone}</span>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Automated Email Status Pill */}
                                <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2 flex-wrap">
                                  <div className="flex items-center gap-1.5 text-[11px]">
                                    {status === 'approved' ? (
                                      <span className="inline-flex items-center gap-1.5 font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                        <span>Approval & publishing notification email sent to <strong>{authorEmail}</strong></span>
                                      </span>
                                    ) : status === 'rejected' ? (
                                      <span className="inline-flex items-center gap-1.5 font-bold text-rose-800 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                                        <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                        <span>Rejection feedback email dispatched to <strong>{authorEmail}</strong></span>
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1.5 font-bold text-amber-900 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                                        <Mail className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                        <span>Author will receive an automated email at <strong>{authorEmail}</strong> upon approval or rejection</span>
                                      </span>
                                    )}
                                  </div>

                                  <a
                                    href={`mailto:${authorEmail}?subject=${encodeURIComponent(
                                      `Inquiry regarding your BDS Guide: "${article.title}"`
                                    )}`}
                                    className="text-[11px] font-bold text-[#C62828] hover:underline flex items-center gap-1 shrink-0 bg-white px-2 py-1 rounded-md border border-slate-200"
                                  >
                                    <Mail className="w-3 h-3 text-[#C62828]" />
                                    <span>Compose Email</span>
                                  </a>
                                </div>
                              </div>
                            );
                          })()}
                        </div>

                        {/* Actions bar */}
                        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                          <button
                            onClick={() => setSelectedArticleForView(article)}
                            className="text-xs font-bold text-[#C62828] hover:text-[#7F1D1D] flex items-center gap-1.5 py-1 px-2 rounded-lg hover:bg-red-50"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Preview Full Article</span>
                          </button>

                          <div className="flex flex-wrap items-center gap-2">
                            {isAdmin && (() => {
                              const globalIdx = articles.findIndex((a) => a.id === article.id);
                              if (globalIdx === -1) return null;
                              return (
                                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                  <span className="text-[11px] font-extrabold text-slate-700 mr-0.5">
                                    Priority #{globalIdx + 1}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={globalIdx === 0}
                                    onClick={() => moveArticle(article.id, 0)}
                                    className="px-1.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-red-50 hover:border-red-200 hover:text-[#C62828] disabled:opacity-35 text-slate-700 text-[10px] font-bold cursor-pointer disabled:cursor-not-allowed flex items-center gap-0.5"
                                    title="Move guide to top priority (#1)"
                                  >
                                    <ArrowUpToLine className="w-3 h-3" />
                                    <span>Top</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={globalIdx === 0}
                                    onClick={() => moveArticle(article.id, 'up')}
                                    className="p-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-35 text-slate-700 cursor-pointer disabled:cursor-not-allowed"
                                    title="Move guide up"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={globalIdx >= articles.length - 1}
                                    onClick={() => moveArticle(article.id, 'down')}
                                    className="p-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-35 text-slate-700 cursor-pointer disabled:cursor-not-allowed"
                                    title="Move guide down"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                  <select
                                    aria-label={`Priority for ${article.title}`}
                                    value={globalIdx + 1}
                                    onChange={(e) =>
                                      moveArticle(article.id, Number(e.target.value) - 1)
                                    }
                                    className="px-1.5 py-0.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-800 outline-none cursor-pointer"
                                  >
                                    {articles.map((_, idx) => (
                                      <option key={idx} value={idx + 1}>
                                        #{idx + 1}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              );
                            })()}
                            <button
                              type="button"
                              onClick={() => {
                                setArticleToEdit(article);
                                setArticleEditorMode('edit');
                                setArticleEditorOpen(true);
                              }}
                              className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors flex items-center gap-1.5"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-[#C62828]" />
                              <span>Edit Article</span>
                            </button>

                            {status === 'pending' && (
                              <>
                                <button
                                  onClick={() => {
                                    setArticleToReject(article);
                                    setArticleRejectModalOpen(true);
                                  }}
                                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors"
                                >
                                  Reject...
                                </button>
                                <button
                                  onClick={() => approveArticle(article.id)}
                                  className="px-4 py-1.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-xs flex items-center gap-1.5"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Approve & Publish</span>
                                </button>
                              </>
                            )}

                            {status === 'approved' && (
                              <button
                                onClick={() => {
                                  setArticleToReject(article);
                                  setArticleRejectModalOpen(true);
                                }}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:text-rose-700 hover:bg-rose-50 border border-slate-200 transition-colors"
                              >
                                Revoke Approval
                              </button>
                            )}

                            {status === 'rejected' && (
                              <button
                                onClick={() => approveArticle(article.id)}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                              >
                                Re-Approve Article
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setArticleToDelete(article)}
                              className="p-1.5 rounded-xl text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Delete Article"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            TAB: CONTACT INQUIRIES
        ======================================================== */}
        {activeTab === 'contact-inquiries' && (
          <div className="p-4 sm:p-8 space-y-6 max-w-7xl mx-auto w-full">
            {/* Header & Stats */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    Contact Inquiries & Public Feedback Desk
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Messages, community partnership queries, and blood bank inquiries received via the contact portal
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs font-bold text-slate-500 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
                <Mail className="w-4 h-4 text-[#C62828]" />
                <span>{contactMessages.length} total received inquiries</span>
              </div>
            </div>

            {/* Filters Bar: Search bar before, and all filter buttons displayed on screen without horizontal scroll */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                {/* Search Input (Placed Before Filters) */}
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search by sender, subject, message text, phone..."
                    value={contactSearch}
                    onChange={(e) => setContactSearch(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#C62828] focus:border-[#C62828] outline-none bg-slate-50/50"
                  />
                  {contactSearch && (
                    <button
                      type="button"
                      onClick={() => setContactSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full"
                      title="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Status Filter Buttons (All on screen, no horizontal scroll) */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setContactStatusFilter('All')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      contactStatusFilter === 'All'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span>All Inquiries</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                        contactStatusFilter === 'All' ? 'bg-slate-700 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {contactMessages.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setContactStatusFilter('New')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      contactStatusFilter === 'New'
                        ? 'bg-[#C62828] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span>New Inquiries</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                        contactStatusFilter === 'New' ? 'bg-[#7F1D1D] text-white' : 'bg-red-200 text-[#7F1D1D]'
                      }`}
                    >
                      {newContactMessagesCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setContactStatusFilter('In Review')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      contactStatusFilter === 'In Review'
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span>In Review</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                        contactStatusFilter === 'In Review' ? 'bg-amber-600 text-white' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {contactMessages.filter((m) => m.status === 'In Review').length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setContactStatusFilter('Resolved')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      contactStatusFilter === 'Resolved'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span>Resolved</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                        contactStatusFilter === 'Resolved' ? 'bg-emerald-700 text-white' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {contactMessages.filter((m) => m.status === 'Resolved').length}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Inquiries List */}
            {filteredContactMessages.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <Mail className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="font-extrabold text-slate-800 text-base">No contact inquiries found</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {contactStatusFilter === 'New'
                    ? 'All incoming contact inquiries have been addressed or reviewed.'
                    : 'No messages match your selected filter or search keyword.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {filteredContactMessages.map((msg) => {
                  return (
                    <div
                      key={msg.id}
                      className={`bg-white rounded-2xl border transition-all p-5 space-y-4 shadow-2xs ${
                        msg.status === 'New'
                          ? 'border-red-200/90 bg-red-50/10 shadow-xs'
                          : 'border-slate-200/90'
                      }`}
                    >
                      {/* Top Row: Sender Info & Status Badge */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm text-white shrink-0 shadow-xs ${
                              msg.status === 'New'
                                ? 'bg-[#C62828]'
                                : msg.status === 'In Review'
                                ? 'bg-amber-500'
                                : 'bg-emerald-600'
                            }`}
                          >
                            {msg.name.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-extrabold text-slate-900 text-sm leading-tight">{msg.name}</h4>
                              <span className="text-[10px] text-slate-400 font-mono">#{msg.id}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-0.5">
                              <a
                                href={`mailto:${msg.email}`}
                                className="hover:text-[#C62828] font-medium flex items-center gap-1"
                              >
                                <Mail className="w-3 h-3 text-slate-400" />
                                <span>{msg.email}</span>
                              </a>
                              {msg.phone && (
                                <a
                                  href={`tel:${msg.phone}`}
                                  className="hover:text-[#C62828] font-mono flex items-center gap-1"
                                >
                                  <Phone className="w-3 h-3 text-slate-400" />
                                  <span>{msg.phone}</span>
                                </a>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-black border flex items-center gap-1.5 ${
                              msg.status === 'New'
                                ? 'bg-red-50 text-[#C62828] border-red-200'
                                : msg.status === 'In Review'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                msg.status === 'New'
                                  ? 'bg-[#C62828] animate-pulse'
                                  : msg.status === 'In Review'
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-600'
                              }`}
                            />
                            <span>{msg.status}</span>
                          </span>

                          <span className="text-[11px] text-slate-400 font-medium">
                            {new Date(msg.created_at).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>

                      {/* Subject & Body */}
                      <div>
                        <h5 className="font-extrabold text-sm text-slate-900 mb-1.5 flex items-center gap-2">
                          <MessageSquare className="w-4 h-4 text-slate-400 shrink-0" />
                          <span>{msg.subject}</span>
                        </h5>
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                          {msg.message}
                        </div>
                      </div>

                      {/* Resolved By Info */}
                      {msg.resolved_by && (
                        <div className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Handled by: {msg.resolved_by}</span>
                        </div>
                      )}

                      {/* Coordinator Actions */}
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                        {/* Status Change Buttons */}
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-slate-400">Update Status:</span>
                          {msg.status !== 'In Review' && (
                            <button
                              onClick={() => updateContactMessageStatus(msg.id, 'In Review')}
                              className="px-2.5 py-1 rounded-lg text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors"
                            >
                              Mark In Review
                            </button>
                          )}
                          {msg.status !== 'Resolved' && (
                            <button
                              onClick={() => updateContactMessageStatus(msg.id, 'Resolved')}
                              className="px-2.5 py-1 rounded-lg text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" />
                              <span>Mark Resolved</span>
                            </button>
                          )}
                          {msg.status === 'Resolved' && (
                            <button
                              onClick={() => updateContactMessageStatus(msg.id, 'New')}
                              className="px-2.5 py-1 rounded-lg text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                            >
                              Reopen Inquiry
                            </button>
                          )}
                        </div>

                        {/* Direct Responder Links */}
                        <div className="flex flex-wrap items-center gap-2">
                          {msg.phone && (
                            <>
                              <a
                                href={generateWhatsAppUrl(
                                  msg.phone,
                                  {
                                    bloodGroup: 'Inquiry',
                                    hospital: 'BDS Helpdesk',
                                    units: 1,
                                    code: `INQ-${msg.id.slice(-4)}`,
                                  }
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors flex items-center gap-1.5"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>WhatsApp Reply</span>
                              </a>
                              <a
                                href={`tel:${msg.phone}`}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors flex items-center gap-1.5"
                              >
                                <PhoneCall className="w-3.5 h-3.5" />
                                <span>Call</span>
                              </a>
                            </>
                          )}
                          <a
                            href={`mailto:${msg.email}?subject=${encodeURIComponent(
                              `Re: ${msg.subject} - BDS UET Narowal`
                            )}`}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold text-[#C62828] bg-red-50 hover:bg-red-100 border border-red-200 transition-colors flex items-center gap-1.5"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Email Response</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => setContactMessageToDelete(msg)}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold text-red-700 bg-white hover:bg-red-50 border border-red-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                            title="Delete inquiry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            TAB 11: NOTIFICATIONS
        ======================================================== */}
        {activeTab === 'notifications' && (
          <div className="p-4 sm:p-8 space-y-6 max-w-5xl mx-auto w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2.5">
                  <Bell className="w-6 h-6 text-[#C62828]" />
                  <span>Real-Time Notifications & Broadcasts</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Live dispatch notices for donor registrations, blood requests, emergency alerts, volunteer applications, article submissions, and contact inquiries
                </p>
              </div>

              {unreadNotificationCount > 0 && (
                <button
                  onClick={markAllNotificationsRead}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-red-50 text-[#C62828] hover:bg-red-100 transition-colors self-start sm:self-center cursor-pointer border border-red-200"
                >
                  Mark all {unreadNotificationCount} as read
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
              {(['All', 'Donors', 'Requests', 'Volunteers', 'Articles', 'Gallery', 'Inquiries'] as const).map((cat) => {
                const isSelected = notifTabFilter === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setNotifTabFilter(cat)}
                    className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Notifications List */}
            <div className="space-y-3">
              {filteredTabNotifications.length === 0 ? (
                <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <h4 className="font-extrabold text-sm text-slate-900">No alerts in this category</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    Real-time notifications for voluntary donor registration, blood requests, volunteer applications, articles, and inquiries are broadcasted here instantly.
                  </p>
                </div>
              ) : (
                filteredTabNotifications.map((notif) => {
                  const meta = getNotificationMeta(notif);
                  const IconComp = meta.icon;
                  return (
                    <div
                      key={notif.id}
                      onClick={() => markNotificationRead(notif.id)}
                      className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                        !notif.read
                          ? 'bg-red-50/30 border-red-200/90 shadow-2xs'
                          : 'bg-white border-slate-200/90 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="flex items-start gap-3.5">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-2xs mt-0.5 ${meta.iconBg}`}
                          >
                            <IconComp className="w-5 h-5" />
                          </div>

                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${meta.badgeColor}`}
                              >
                                {meta.label}
                              </span>
                              {!notif.read && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#C62828] bg-red-100 px-2 py-0.2 rounded-full">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#C62828] animate-pulse" />
                                  Unread
                                </span>
                              )}
                              <span className="text-[11px] text-slate-500 font-medium tabular-nums">
                                {formatNotificationRealTime(notif.timestamp, liveNowMs)}
                              </span>
                              {notif.actorName && (
                                <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                                  By {notif.actorName}
                                  {notif.actorRole ? ` (${notif.actorRole})` : ''}
                                </span>
                              )}
                            </div>

                            <h4 className="font-extrabold text-sm sm:text-base text-slate-900 leading-snug">
                              {notif.title}
                            </h4>
                            <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                              {notif.message}
                            </p>
                          </div>
                        </div>

                        {/* Action Navigation Button */}
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              markNotificationRead(notif.id);
                              setActiveTab(meta.tab);
                              if (meta.tab === 'gallery-management') {
                                setGallerySubTab('pending');
                              }
                            }}
                            className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-[#C62828] hover:bg-[#7F1D1D] shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
                          >
                            <span>Open & Review</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 12: SETTINGS (MY PROFILE, SUPABASE DATABASE & PREFERENCES)
        ======================================================== */}
        {(activeTab === 'settings' || activeTab === 'profile' || activeTab === 'supabase-database') && (
          <div className="p-4 sm:p-8 space-y-8 max-w-6xl mx-auto w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                  <Settings className="w-6 h-6 text-[#C62828]" />
                  <span>Settings</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Manage coordinator profile details, Supabase cloud database sync, and portal dispatch preferences
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all' as const, label: 'All Settings' },
                  { id: 'website' as const, label: 'Website Email & Phones' },
                  { id: 'profile' as const, label: 'My Profile' },
                  { id: 'supabase' as const, label: 'Supabase Database' },
                  { id: 'preferences' as const, label: 'Portal Preferences' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setActiveTab('settings');
                      setSettingsSection(opt.id);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      settingsSection === opt.id
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Section 0: Public Website Contact Email & Hotlines (Live Real-Time Sync) */}
            {(settingsSection === 'all' || settingsSection === 'website') && (
              <section id="settings-website-contact-section" className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
                      <Globe className="w-5 h-5 text-[#C62828]" />
                      <span>Public Website Email &amp; Emergency Helplines</span>
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      Changes saved here reflect immediately across the Contact Page, Footer, Top Emergency Banner, Campus Map, Track Request, and Donor Portal.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold self-start sm:self-center">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Real-Time Website Sync
                  </span>
                </div>

                <form
                  onSubmit={handleSaveSiteContact}
                  className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-5 text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Official Website Email <span className="text-[#C62828]">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={siteOfficialEmail}
                        onChange={(e) => setSiteOfficialEmail(e.target.value)}
                        placeholder="bdssuet@gmail.com"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-semibold focus:ring-2 focus:ring-[#C62828] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Primary 24/7 Emergency Hotline <span className="text-[#C62828]">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={sitePrimaryPhone}
                        onChange={(e) => setSitePrimaryPhone(e.target.value)}
                        placeholder="+92 340 3300032"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono font-bold text-slate-900 focus:ring-2 focus:ring-[#C62828] outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Secondary Hotline / WhatsApp
                      </label>
                      <input
                        type="tel"
                        value={siteSecondaryPhone}
                        onChange={(e) => setSiteSecondaryPhone(e.target.value)}
                        placeholder="+92 313 4129250"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono font-bold text-slate-900 focus:ring-2 focus:ring-[#C62828] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Third Hotline / Campus Desk Phone
                      </label>
                      <input
                        type="tel"
                        value={siteTertiaryPhone}
                        onChange={(e) => setSiteTertiaryPhone(e.target.value)}
                        placeholder="+92 325 9782399"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono font-bold text-slate-900 focus:ring-2 focus:ring-[#C62828] outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Campus Office Address (Footer &amp; Map Strip)
                    </label>
                    <input
                      type="text"
                      value={siteCampusLocation}
                      onChange={(e) => setSiteCampusLocation(e.target.value)}
                      placeholder="UET Narowal Campus, Adda Siraj, Muridke-Narowal Road, Narowal"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-medium focus:ring-2 focus:ring-[#C62828] outline-none"
                    />
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => void resetSiteContactToDefaults()}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restore Default Contact Info</span>
                    </button>

                    <button
                      type="submit"
                      disabled={isSavingSiteContact}
                      id="save-site-contact-btn"
                      className="px-6 py-2.5 rounded-xl bg-[#C62828] hover:bg-[#7F1D1D] text-white font-bold flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
                    >
                      <Save className="w-4 h-4" />
                      <span>{isSavingSiteContact ? 'Publishing Live...' : 'Save & Publish Live to Website'}</span>
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* Section 1: My Profile */}
            {(settingsSection === 'all' || settingsSection === 'profile') && (
              <section id="settings-profile-section" className="space-y-4">
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
                    <User className="w-5 h-5 text-[#C62828]" />
                    <span>My Profile</span>
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    Official coordinator identity, emergency hotline contact numbers, and campus dispatch station
                  </p>
                </div>

                <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-6 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-[#C62828] text-white font-black text-2xl flex items-center justify-center shadow-md shadow-red-500/20">
                        {profileName.charAt(0)}
                      </div>
                      <div>
                        <h4 className="text-xl font-extrabold text-slate-900">{profileName}</h4>
                        <p className="text-xs font-bold text-[#C62828]">
                          {isAdmin ? 'BDS Administrator / Executive Patron' : 'BDS Senior Emergency Coordinator'}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-slate-500 text-xs">
                          <span className="flex items-center gap-1 font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                            <MapPin className="w-3.5 h-3.5 text-[#C62828]" />
                            <span>{profileCity || 'Narowal'}</span>
                          </span>
                          {profileDepartment && (
                            <span className="text-slate-600">
                              • {profileDepartment}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {profileSocialLink && (
                      <a
                        href={profileSocialLink.startsWith('http') ? profileSocialLink : `https://${profileSocialLink}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-[#C62828] font-bold text-xs transition-colors self-start sm:self-center border border-slate-200/80"
                        title="Visit social account"
                      >
                        <Globe className="w-3.5 h-3.5 text-[#C62828]" />
                        <span>Social Profile</span>
                        <ExternalLink className="w-3 h-3 text-slate-400" />
                      </a>
                    )}
                  </div>

                  {/* Row 1: Name and Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Coordinator Full Name <span className="text-[#C62828]">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-semibold focus:ring-2 focus:ring-[#C62828] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Official Email Address <span className="text-[#C62828]">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={profileEmail}
                        onChange={(e) => setProfileEmail(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-semibold focus:ring-2 focus:ring-[#C62828] outline-none"
                      />
                    </div>
                  </div>

                  {/* Row 2: Social Media Account Link after Email & Compulsory Location (City) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                        <span>Social Media Account Link</span>
                        <span className="text-[11px] font-normal text-slate-400">LinkedIn, X, Instagram, Facebook</span>
                      </label>
                      <div className="relative">
                        <input
                          type="url"
                          placeholder="https://linkedin.com/in/... or social link"
                          value={profileSocialLink}
                          onChange={(e) => setProfileSocialLink(e.target.value)}
                          className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-medium focus:ring-2 focus:ring-[#C62828] outline-none"
                        />
                        <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                        {profileSocialLink && (
                          <a
                            href={profileSocialLink.startsWith('http') ? profileSocialLink : `https://${profileSocialLink}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="absolute right-2.5 top-2.5 p-1 text-slate-400 hover:text-[#C62828] rounded-md transition-colors"
                            title="Open link"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                        <span>
                          Location (City) <span className="text-[#C62828]">*</span>
                        </span>
                        <span className="text-[11px] font-semibold text-[#C62828]">Compulsory</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          required
                          placeholder="e.g. Narowal, Lahore, Sialkot"
                          value={profileCity}
                          onChange={(e) => setProfileCity(e.target.value)}
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-semibold focus:ring-2 focus:ring-[#C62828] outline-none"
                        />
                        <MapPin className="w-4 h-4 text-[#C62828] absolute left-3 top-3 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {/* Row 3: Emergency Hotline Phone & Alternate Phone */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Emergency Hotline Phone <span className="text-[#C62828]">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={profilePhone}
                        onChange={(e) => setProfilePhone(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono font-bold text-slate-900 focus:ring-2 focus:ring-[#C62828] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Alternate / WhatsApp Hotline</label>
                      <input
                        type="tel"
                        value={profileAltPhone}
                        onChange={(e) => setProfileAltPhone(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono font-bold text-slate-900 focus:ring-2 focus:ring-[#C62828] outline-none"
                      />
                    </div>
                  </div>

                  {/* Row 4: University Department (Optional) & Campus Dispatch Station */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                        <span>University Department</span>
                        <span className="text-[11px] font-semibold text-slate-400">Optional</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Department of Computer Science (Optional)"
                        value={profileDepartment}
                        onChange={(e) => setProfileDepartment(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-medium focus:ring-2 focus:ring-[#C62828] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Campus Dispatch Station</label>
                      <input
                        type="text"
                        value={profileStation}
                        onChange={(e) => setProfileStation(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-semibold focus:ring-2 focus:ring-[#C62828] outline-none"
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900">Active Shift Dispatch Status</h4>
                        <p className="text-slate-500">Flag yourself as actively answering emergency blood calls right now</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setProfileIsOnDuty(!profileIsOnDuty)}
                        className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-colors ${
                          profileIsOnDuty ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{profileIsOnDuty ? 'On-Duty Dispatcher' : 'Off-Duty'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={syncProfileToWebsite}
                        onChange={(e) => setSyncProfileToWebsite(e.target.checked)}
                        className="w-4 h-4 accent-[#C62828] rounded"
                      />
                      <span>Also update public website Official Email &amp; Emergency Hotline with these details</span>
                    </label>
                    <button
                      type="submit"
                      disabled={isSavingProfile}
                      className="px-6 py-2.5 rounded-xl bg-[#C62828] hover:bg-[#7F1D1D] text-white font-bold flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60 self-end sm:self-auto"
                    >
                      <Save className="w-4 h-4" />
                      <span>{isSavingProfile ? 'Saving...' : 'Save & Update Profile Authority'}</span>
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* Section 2: Supabase Database */}
            {(settingsSection === 'all' || settingsSection === 'supabase') && (
              <section id="settings-supabase-section" className="space-y-4">
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
                    <Database className="w-5 h-5 text-[#C62828]" />
                    <span>Supabase Cloud Database Console</span>
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    Inspect PostgreSQL schema tables, audit synchronization, and monitor database health
                  </p>
                </div>

                {/* Connection Banner */}
                <div className="bg-gradient-to-r from-slate-900 to-slate-950 text-white rounded-2xl p-6 sm:p-8 border border-slate-800 shadow-md space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                        <span className="text-xs uppercase font-extrabold tracking-widest text-emerald-400">
                          Cloud Database Connected
                        </span>
                      </div>
                      <h4 className="text-xl font-black">Project: {SUPABASE_PROJECT_ID}</h4>
                      <p className="text-xs text-slate-400 font-mono">{SUPABASE_URL}</p>
                    </div>

                    <button
                      type="button"
                      onClick={handleRefresh}
                      disabled={isRefreshing}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 shrink-0 shadow-sm cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                      <span>Sync Live Records</span>
                    </button>
                  </div>
                </div>

                {/* Tables Metric Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-3 text-xs">
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <span className="text-slate-400 font-bold block uppercase text-[10px]">donor_users</span>
                    <span className="text-xl font-black text-slate-900 mt-1 block">{donorAccounts.length}</span>
                    <span className="text-[10px] text-emerald-600 font-bold">Donor User Accounts</span>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <span className="text-slate-400 font-bold block uppercase text-[10px]">team_users</span>
                    <span className="text-xl font-black text-slate-900 mt-1 block">{teamAccounts.length}</span>
                    <span className="text-[10px] text-emerald-600 font-bold">Team User Accounts</span>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <span className="text-slate-400 font-bold block uppercase text-[10px]">admin_users</span>
                    <span className="text-xl font-black text-slate-900 mt-1 block">{admins.length}</span>
                    <span className="text-[10px] text-emerald-600 font-bold">Admin User Accounts</span>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <span className="text-slate-400 font-bold block uppercase text-[10px]">donors</span>
                    <span className="text-xl font-black text-slate-900 mt-1 block">{donors.length}</span>
                    <span className="text-[10px] text-emerald-600 font-bold">Records Synced</span>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <span className="text-slate-400 font-bold block uppercase text-[10px]">blood_requests</span>
                    <span className="text-xl font-black text-slate-900 mt-1 block">{requests.length}</span>
                    <span className="text-[10px] text-emerald-600 font-bold">Records Synced</span>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <span className="text-slate-400 font-bold block uppercase text-[10px]">donation_records</span>
                    <span className="text-xl font-black text-slate-900 mt-1 block">{donationRecords.length}</span>
                    <span className="text-[10px] text-emerald-600 font-bold">Records Synced</span>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <span className="text-slate-400 font-bold block uppercase text-[10px]">campaigns</span>
                    <span className="text-xl font-black text-slate-900 mt-1 block">{campaigns.length}</span>
                    <span className="text-[10px] text-emerald-600 font-bold">Records Synced</span>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <span className="text-slate-400 font-bold block uppercase text-[10px]">volunteers</span>
                    <span className="text-xl font-black text-slate-900 mt-1 block">{volunteers.length}</span>
                    <span className="text-[10px] text-emerald-600 font-bold">Records Synced</span>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <span className="text-slate-400 font-bold block uppercase text-[10px]">audit_logs</span>
                    <span className="text-xl font-black text-slate-900 mt-1 block">{auditLogs.length}</span>
                    <span className="text-[10px] text-emerald-600 font-bold">Records Synced</span>
                  </div>
                </div>
              </section>
            )}

            {/* Section 3: Coordinator Portal Preferences */}
            {(settingsSection === 'all' || settingsSection === 'preferences') && (
              <section id="settings-preferences-section" className="space-y-4">
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
                    <SlidersHorizontal className="w-5 h-5 text-[#C62828]" />
                    <span>Coordinator Portal Settings</span>
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    Manage emergency dispatch threshold, notifications, and campus coverage
                  </p>
                </div>

                <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-6 text-xs">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">Emergency SMS &amp; WhatsApp Alerts</h4>
                        <p className="text-slate-500">Receive instant push notification when Critical requests are logged</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-4 h-4 accent-[#C62828]" />
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">Automated Donor Recommendation</h4>
                        <p className="text-slate-500">Automatically filter and suggest available compatible campus donors</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-4 h-4 accent-[#C62828]" />
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">Hospital Transfusion Sync</h4>
                        <p className="text-slate-500">Sync with DHQ Hospital and Red Crescent Narowal databases</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-4 h-4 accent-[#C62828]" />
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* ========================================================
          MODAL 1: NEW EMERGENCY BLOOD REQUEST
      ======================================================== */}
      {newRequestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Droplet className="w-5 h-5 text-[#C62828]" />
                  <span>Log Emergency Blood Request</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter case details to dispatch alerts to available compatible donors
                </p>
              </div>
              <button
                onClick={() => setNewRequestModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRequest} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Patient Full Name *</label>
                  <input
                    type="text"
                    required
                    value={newPatientName}
                    onChange={(e) => setNewPatientName(e.target.value)}
                    placeholder="e.g. Tariq Mehmood"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Patient Age</label>
                  <input
                    type="number"
                    value={newPatientAge}
                    onChange={(e) => setNewPatientAge(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Blood Group Required *</label>
                  <select
                    value={newBloodGroup}
                    onChange={(e) => setNewBloodGroup(e.target.value as BloodGroup)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] font-bold text-[#C62828]"
                  >
                    {(['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'] as BloodGroup[]).map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Units Required *</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={newUnits}
                    onChange={(e) => setNewUnits(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hospital / Venue *</label>
                  <select
                    value={newHospital}
                    onChange={(e) => setNewHospital(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  >
                    {MAJOR_HOSPITALS.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Urgency Level *</label>
                  <select
                    value={newUrgency}
                    onChange={(e) => setNewUrgency(e.target.value as UrgencyLevel)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] font-bold text-red-700"
                  >
                    <option value="Critical">Critical (Immediate within 2h)</option>
                    <option value="Urgent">Urgent (Within 6-12h)</option>
                    <option value="Scheduled">Scheduled (Planned Transfusion)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Attendant Name</label>
                  <input
                    type="text"
                    value={newRequesterName}
                    onChange={(e) => setNewRequesterName(e.target.value)}
                    placeholder="e.g. Asif Ali (Brother)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Attendant Phone *</label>
                  <input
                    type="tel"
                    required
                    value={newRequesterPhone}
                    onChange={(e) => setNewRequesterPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Clinical Case Description</label>
                <textarea
                  rows={2}
                  value={newCaseDesc}
                  onChange={(e) => setNewCaseDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setNewRequestModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRequest}
                  className="px-5 py-2.5 rounded-xl bg-[#C62828] hover:bg-[#7F1D1D] text-white font-bold flex items-center gap-2 shadow-sm"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSubmittingRequest ? 'Dispatching...' : 'Dispatch Request'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 2: DISPATCH MATCHING DONORS
      ======================================================== */}
      {dispatchModalOpen && selectedRequestForDispatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-extrabold text-slate-900">Dispatch Compatible Donors</h3>
                  <BloodGroupBadge bloodGroup={selectedRequestForDispatch.bloodGroup} size="sm" />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Case: {selectedRequestForDispatch.requestCode} • {selectedRequestForDispatch.patientName} at {selectedRequestForDispatch.hospitalName}
                </p>
              </div>
              <button
                onClick={() => setDispatchModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Compatible Campus Donors Ready Right Now
              </h4>

              {(() => {
                const acceptableGroups =
                  (selectedRequestForDispatch?.bloodGroup &&
                    COMPATIBILITY_DATA[selectedRequestForDispatch.bloodGroup]?.canReceiveFrom) ||
                  [];
                const compatibleDonorsList = (donors || []).filter(
                  (d) => acceptableGroups.includes(d.bloodGroup) && d.availabilityStatus === 'Available'
                );

                if (compatibleDonorsList.length === 0) {
                  return (
                    <div className="p-6 text-center bg-slate-50 rounded-xl text-slate-500 text-xs">
                      No active donors currently flagged as &quot;Available&quot; for {selectedRequestForDispatch.bloodGroup}. Try contacting emergency reserves.
                    </div>
                  );
                }

                return compatibleDonorsList.map((d) => (
                  <div
                    key={d.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <BloodGroupBadge bloodGroup={d.bloodGroup} size="sm" />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-slate-900">{d.name}</span>
                          <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-bold">
                            Available
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">{d.campus} • {d.phone}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${d.phone}`}
                        className="py-1 px-3 rounded-lg border border-slate-200 text-slate-700 hover:bg-white font-bold"
                      >
                        Call
                      </a>
                      <a
                        href={generateWhatsAppUrl(d.phone, {
                          bloodGroup: selectedRequestForDispatch.bloodGroup,
                          hospital: selectedRequestForDispatch.hospitalName,
                          units: selectedRequestForDispatch.unitsRequired,
                          code: selectedRequestForDispatch.requestCode,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-1 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>WhatsApp Dispatch</span>
                      </a>
                    </div>
                  </div>
                ));
              })()}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <button
                onClick={() => {
                  matchDonorsToRequest(selectedRequestForDispatch.id, ['donor-101']);
                  updateRequestStatus(
                    selectedRequestForDispatch.id,
                    'Donor Found',
                    `Dispatched by ${coordinatorInfo.name}`
                  );
                  showToast('Dispatches Confirmed', 'Request updated to Donor Found status.', 'success');
                  setDispatchModalOpen(false);
                }}
                className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs"
              >
                Mark Donor Assigned
              </button>

              <button
                onClick={() => setDispatchModalOpen(false)}
                className="py-2.5 px-4 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 3: VERIFY DONATION RECORD
      ======================================================== */}
      {verifyDonationModalOpen && selectedDonationForVerification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <FileCheck className="w-5 h-5 text-amber-500" />
                  <span>Verify Blood Donation</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Confirm hospital transfusion record and issue official BDS certification
                </p>
              </div>
              <button
                onClick={() => setVerifyDonationModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Donor ID:</span>
                <span className="font-mono font-bold text-slate-900">{selectedDonationForVerification.donorId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Donation Date:</span>
                <span className="font-bold text-slate-900">{selectedDonationForVerification.donationDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Hospital / Center:</span>
                <span className="font-bold text-slate-900">{selectedDonationForVerification.hospitalOrVenue}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Units Transfused:</span>
                <span className="font-black text-[#C62828]">{selectedDonationForVerification.units} Whole Blood Unit</span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Official BDS Certificate ID</label>
                <input
                  type="text"
                  placeholder="e.g. BDS-CERT-2026-992 (Leave blank for auto-generate)"
                  value={customCertificateId}
                  onChange={(e) => setCustomCertificateId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] font-mono text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Verification Clinical Notes</label>
                <textarea
                  rows={2}
                  value={verificationNotes}
                  onChange={(e) => setVerificationNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3 text-xs">
              <button
                type="button"
                onClick={() => setVerifyDonationModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleVerifyDonation(selectedDonationForVerification)}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-2 shadow-sm"
              >
                <Check className="w-4 h-4" />
                <span>Approve & Verify Unit</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 4: SCHEDULE BLOOD CAMP (With Image Upload & Content)
      ======================================================== */}
      {newCampModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-[#C62828]" />
                  <span>Schedule Campus Blood Drive</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Publish a new blood donation event with custom banner image, highlights, and venue logistics
                </p>
              </div>
              <button
                onClick={() => setNewCampModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setIsSubmittingCamp(true);
                try {
                  await createCampaign({
                    title: campTitle.trim(),
                    slug: campTitle.toLowerCase().replace(/[^a-z0-9]/g, '-'),
                    subtitle: 'Organized by BDS UET Narowal',
                    description: campDescription.trim() || 'University-wide voluntary blood drive with refreshments and certificates.',
                    date: campDate,
                    venue: campVenue.trim(),
                    campus: 'UET Narowal Campus',
                    city: 'Narowal',
                    targetUnits: campTargetUnits,
                    collectedUnits: 0,
                    registeredCount: 0,
                    status: 'Upcoming',
                    startTime: campStartTime,
                    endTime: campEndTime,
                    featuredImage:
                      campImage.trim() || '/images/events/blood-drive-cs-dept-2026.jpeg',
                  });
                  showToast('Blood Drive Scheduled', 'Camp published successfully to community calendar.', 'success');
                  setNewCampModalOpen(false);
                  setCampTitle('');
                  setCampDescription('');
                } catch {
                  showToast('Error', 'Failed to create camp.', 'error');
                } finally {
                  setIsSubmittingCamp(false);
                }
              }}
              className="space-y-4 text-xs"
            >
              <div>
                <label className="block font-bold text-slate-700 mb-1">Camp Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. UET Narowal Autumn Mega Blood Camp 2026"
                  value={campTitle}
                  onChange={(e) => setCampTitle(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={campDate}
                    onChange={(e) => setCampDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Start Time *</label>
                  <input
                    type="text"
                    required
                    value={campStartTime}
                    onChange={(e) => setCampStartTime(e.target.value)}
                    placeholder="09:00 AM"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">End Time *</label>
                  <input
                    type="text"
                    required
                    value={campEndTime}
                    onChange={(e) => setCampEndTime(e.target.value)}
                    placeholder="05:00 PM"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Campus Venue *</label>
                  <input
                    type="text"
                    required
                    value={campVenue}
                    onChange={(e) => setCampVenue(e.target.value)}
                    placeholder="e.g. Main Auditorium Foyer, Admin Block"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Units *</label>
                  <input
                    type="number"
                    required
                    min={10}
                    value={campTargetUnits}
                    onChange={(e) => setCampTargetUnits(parseInt(e.target.value, 10) || 100)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] text-xs font-bold text-[#C62828]"
                  />
                </div>
              </div>

              {/* Event Content / Description ("a little bit content") */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Event Content & Details *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="A little bit content about this blood drive: target departments, donor screening guidelines, free CBC testing, refreshments, certificates of appreciation..."
                  value={campDescription}
                  onChange={(e) => setCampDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] text-xs resize-none"
                />
              </div>

              {/* Event Image Upload / URL */}
              <div className="space-y-2">
                <label className="block font-bold text-slate-700">
                  Event Banner Image
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="flex items-center justify-center gap-2 py-2.5 px-3 border border-slate-300 hover:border-slate-400 rounded-xl bg-slate-50 hover:bg-slate-100 cursor-pointer text-slate-700 font-bold transition-all text-xs">
                    <Upload className="w-4 h-4 text-[#C62828]" />
                    <span>Upload Image File</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageFileUpload(e, setCampImage)}
                      className="hidden"
                    />
                  </label>

                  <div className="relative">
                    <ImageIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      placeholder="Or paste Image URL..."
                      value={campImage}
                      onChange={(e) => setCampImage(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:ring-2 focus:ring-[#C62828]"
                    />
                  </div>
                </div>

                {campImage && (
                  <div className="relative h-28 w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-900 mt-2">
                    <img
                      src={campImage}
                      alt="Banner Preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                      Banner Preview
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setNewCampModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCamp}
                  className="px-5 py-2.5 rounded-xl bg-[#C62828] hover:bg-[#7F1D1D] text-white font-bold flex items-center gap-2 shadow-xs transition-colors"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSubmittingCamp ? 'Saving...' : 'Publish Camp'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 4B: EDIT BLOOD DRIVE EVENT
      ======================================================== */}
      {editCampModalOpen && editingCamp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Edit3 className="w-5 h-5 text-blue-600" />
                  <span>Edit Blood Drive Event</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update event title, schedule, venue, banner image, and descriptive content
                </p>
              </div>
              <button
                onClick={() => {
                  setEditCampModalOpen(false);
                  setEditingCamp(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditCamp} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Camp Title *</label>
                <input
                  type="text"
                  required
                  value={editCampTitle}
                  onChange={(e) => setEditCampTitle(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={editCampDate}
                    onChange={(e) => setEditCampDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Start Time</label>
                  <input
                    type="text"
                    value={editCampStartTime}
                    onChange={(e) => setEditCampStartTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">End Time</label>
                  <input
                    type="text"
                    value={editCampEndTime}
                    onChange={(e) => setEditCampEndTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Campus Venue *</label>
                  <input
                    type="text"
                    required
                    value={editCampVenue}
                    onChange={(e) => setEditCampVenue(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Units *</label>
                  <input
                    type="number"
                    required
                    min={10}
                    value={editCampTargetUnits}
                    onChange={(e) => setEditCampTargetUnits(parseInt(e.target.value, 10) || 100)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] text-xs font-bold text-[#C62828]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Event Status</label>
                <select
                  value={editCampStatus}
                  onChange={(e) => setEditCampStatus(e.target.value as Campaign['status'])}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] text-xs font-semibold bg-white"
                >
                  <option value="Upcoming">Upcoming (Active Registrations)</option>
                  <option value="Completed">Completed (Concluded Drive)</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              {/* Event Content / Description */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Event Content & Details *
                </label>
                <textarea
                  rows={3}
                  required
                  value={editCampDescription}
                  onChange={(e) => setEditCampDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] text-xs resize-none"
                />
              </div>

              {/* Event Image Upload / URL */}
              <div className="space-y-2">
                <label className="block font-bold text-slate-700">
                  Event Banner Image
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="flex items-center justify-center gap-2 py-2.5 px-3 border border-slate-300 hover:border-slate-400 rounded-xl bg-slate-50 hover:bg-slate-100 cursor-pointer text-slate-700 font-bold transition-all text-xs">
                    <Upload className="w-4 h-4 text-[#C62828]" />
                    <span>Upload Image File</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageFileUpload(e, setEditCampImage)}
                      className="hidden"
                    />
                  </label>

                  <div className="relative">
                    <ImageIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      placeholder="Or paste Image URL..."
                      value={editCampImage}
                      onChange={(e) => setEditCampImage(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:ring-2 focus:ring-[#C62828]"
                    />
                  </div>
                </div>

                {editCampImage && (
                  <div className="relative h-28 w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-900 mt-2">
                    <img
                      src={editCampImage}
                      alt="Banner Preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                      Banner Preview
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setEditCampModalOpen(false);
                    setEditingCamp(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEditCamp}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-2 shadow-xs transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingEditCamp ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 4C: DELETE BLOOD CAMP CONFIRMATION
      ======================================================== */}
      {deleteCampModalOpen && campToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Delete Blood Drive Event?</h3>
                <p className="text-xs text-slate-500">This action cannot be undone.</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="font-bold text-slate-900">{campToDelete.title}</div>
              <div className="text-slate-600 flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-[#C62828]" />
                <span>{campToDelete.date} • {campToDelete.venue}</span>
              </div>
              <div className="text-[11px] text-slate-500">
                Target: {campToDelete.targetUnits} Units • Registered: {campToDelete.registeredCount}
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently remove this blood drive campaign? It will be deleted from the university calendar and public schedules.
            </p>

            <div className="pt-2 flex items-center justify-end gap-3 text-xs">
              <button
                type="button"
                onClick={() => {
                  setDeleteCampModalOpen(false);
                  setCampToDelete(null);
                }}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingCamp}
                onClick={handleConfirmDeleteCamp}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold flex items-center gap-2 shadow-xs transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isDeletingCamp ? 'Deleting...' : 'Confirm Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 4D: DELETE DONOR CONFIRMATION
      ======================================================== */}
      {deleteDonorModalOpen && donorToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Delete Donor Record?</h3>
                <p className="text-xs text-slate-500">This action cannot be undone.</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900">{donorToDelete.name}</div>
                  <div className="font-mono text-[11px] text-slate-400">{donorToDelete.id.toUpperCase()}</div>
                </div>
                <BloodGroupBadge bloodGroup={donorToDelete.bloodGroup} size="sm" />
              </div>
              <div className="text-slate-600">
                {donorToDelete.department || 'UET'} • {donorToDelete.campus}
              </div>
              <div className="text-[11px] text-slate-500">
                Status: {donorToDelete.verificationStatus} • Donations: {donorToDelete.donationCount}
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete this donor from the BDS UET Narowal registry? They will no longer appear in the donor directory or emergency matching lists.
            </p>

            <div className="pt-2 flex items-center justify-end gap-3 text-xs">
              <button
                type="button"
                onClick={() => {
                  setDeleteDonorModalOpen(false);
                  setDonorToDelete(null);
                }}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingDonor}
                onClick={handleConfirmDeleteDonor}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold flex items-center gap-2 shadow-xs transition-colors disabled:opacity-60"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isDeletingDonor ? 'Deleting...' : 'Confirm Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 5: CONTACT DONOR MODAL
      ======================================================== */}
      {contactDonorModalOpen && selectedDonorForContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <BloodGroupBadge bloodGroup={selectedDonorForContact.bloodGroup} size="sm" />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">{selectedDonorForContact.name}</h3>
                  <span className="text-xs text-slate-500">{selectedDonorForContact.campus}</span>
                </div>
              </div>
              <button
                onClick={() => setContactDonorModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <span className="text-slate-400 font-bold uppercase text-[10px]">Registered Contact</span>
                <p className="font-mono font-bold text-slate-900 text-sm">{selectedDonorForContact.phone}</p>
                <p className="text-slate-600">{selectedDonorForContact.email}</p>
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-2.5 text-xs">
              <a
                href={`tel:${selectedDonorForContact.phone}`}
                className="w-full py-3 px-4 rounded-xl bg-[#C62828] hover:bg-[#7F1D1D] text-white font-bold flex items-center justify-center gap-2 transition-all shadow-sm"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Call Donor Directly</span>
              </a>

              <a
                href={`https://wa.me/${selectedDonorForContact.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                  `Assalam-o-Alaikum ${selectedDonorForContact.name}! BDS UET Narowal Emergency Dispatch Desk here. Are you available for a blood donation inquiry?`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2 transition-all shadow-sm"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Message on WhatsApp</span>
              </a>

              <button
                onClick={() => setContactDonorModalOpen(false)}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 6: EDIT DONOR PROFILE
      ======================================================== */}
      {editDonorModalOpen && editingDonor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Edit3 className="w-5 h-5 text-[#C62828]" />
                  <span>Edit Donor Record</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update donor contact details, availability status, and clinical notes
                </p>
              </div>
              <button
                onClick={() => setEditDonorModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await updateDonorProfile(editingDonor.id, {
                    email: editingDonor.email,
                    phone: editingDonor.phone,
                    campus: editingDonor.campus,
                    department: editingDonor.department,
                    availabilityStatus: editingDonor.availabilityStatus,
                    emergencyAvailable: editingDonor.emergencyAvailable,
                    notes: editingDonor.notes,
                  });
                  showToast('Donor Updated', `${editingDonor.name}'s record saved.`, 'success');
                  setEditDonorModalOpen(false);
                } catch {
                  showToast('Error', 'Failed to update donor record.', 'error');
                }
              }}
              className="space-y-4 text-xs"
            >
              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={editingDonor.email}
                  onChange={(e) => setEditingDonor({ ...editingDonor, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={editingDonor.phone}
                    onChange={(e) => setEditingDonor({ ...editingDonor, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Availability</label>
                  <select
                    value={editingDonor.availabilityStatus}
                    onChange={(e) =>
                      setEditingDonor({
                        ...editingDonor,
                        availabilityStatus: e.target.value as DonorAvailability,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  >
                    <option value="Available">Available</option>
                    <option value="Unavailable">Unavailable</option>
                    <option value="Temporarily Ineligible">Temporarily Ineligible</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Campus / Location</label>
                <input
                  type="text"
                  value={editingDonor.campus}
                  onChange={(e) => setEditingDonor({ ...editingDonor, campus: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Clinical Deferral / Notes</label>
                <textarea
                  rows={2}
                  value={editingDonor.notes || ''}
                  onChange={(e) => setEditingDonor({ ...editingDonor, notes: e.target.value })}
                  placeholder="Medical conditions, screening observations, or travel availability..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditDonorModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#C62828] hover:bg-[#7F1D1D] text-white font-bold flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 7: FULL ARTICLE PREVIEW FOR EDITORIAL DESK
      ======================================================== */}
      {selectedArticleForView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 my-8 max-h-[90vh] flex flex-col">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold bg-[#C62828] text-white">
                    {selectedArticleForView.category}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    {selectedArticleForView.readTime || '4 min read'}
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 leading-snug">
                  {selectedArticleForView.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedArticleForView(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Author Credential Card */}
            {(() => {
              const previewAuthorEmail =
                selectedArticleForView.authorEmail ||
                (selectedArticleForView.author
                  ? `${selectedArticleForView.author.toLowerCase().replace(/[^a-z0-9]/g, '.')}@narowal.uet.edu.pk`
                  : 'author@narowal.uet.edu.pk');

              return (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2.5 shrink-0">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Submitted By</span>
                      <span className="font-extrabold text-slate-900 text-sm block">{selectedArticleForView.author}</span>
                      <span className="text-slate-500 block">{selectedArticleForView.authorRole}</span>
                      <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#C62828]">
                        <Mail className="w-3.5 h-3.5 shrink-0" />
                        <a href={`mailto:${previewAuthorEmail}`} className="hover:underline font-mono">
                          {previewAuthorEmail}
                        </a>
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Credentials / Contact</span>
                      <span className="font-semibold text-slate-800 block">
                        {selectedArticleForView.authorCnicOrRoll || selectedArticleForView.authorAffiliation || 'Contributor'}
                      </span>
                      {selectedArticleForView.authorPhone && (
                        <span className="text-slate-500 font-mono block mt-0.5">
                          Phone: {selectedArticleForView.authorPhone}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/60 text-[11px] flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="text-slate-600">
                      Automated email notification: Author will receive status updates at{' '}
                      <strong className="text-slate-800 font-mono">{previewAuthorEmail}</strong>
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-2 text-slate-700 text-sm leading-relaxed border-b border-slate-100 pb-4">
              {selectedArticleForView.summary && (
                <div className="p-4 rounded-xl bg-red-50/50 border border-red-100 text-[#7F1D1D] font-medium text-xs italic">
                  <strong>Summary:</strong> {selectedArticleForView.summary}
                </div>
              )}
              <div className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-slate-700 space-y-2">
                {selectedArticleForView.content}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 shrink-0">
              <span className="text-xs text-slate-500">
                Status:{' '}
                <strong className="text-slate-900 capitalize">
                  {selectedArticleForView.approvalStatus || 'approved'}
                </strong>
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setArticleToEdit(selectedArticleForView);
                    setArticleEditorMode('edit');
                    setSelectedArticleForView(null);
                    setArticleEditorOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-800 bg-slate-100 hover:bg-slate-200 font-bold text-xs flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#C62828]" />
                  <span>Edit Article</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedArticleForView(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 text-xs"
                >
                  Close
                </button>
                {selectedArticleForView.approvalStatus === 'pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setArticleToReject(selectedArticleForView);
                        setSelectedArticleForView(null);
                        setArticleRejectModalOpen(true);
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200"
                    >
                      Reject Submission
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        approveArticle(selectedArticleForView.id);
                        setSelectedArticleForView(null);
                      }}
                      className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>Approve & Publish Live</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 8: REJECT ARTICLE REASON MODAL
      ======================================================== */}
      {articleRejectModalOpen && articleToReject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                <XCircle className="w-5 h-5 text-rose-600" />
                <span>Reject Guide Submission</span>
              </h3>
              <button
                onClick={() => setArticleRejectModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Provide constructive feedback for <strong>{articleToReject.author}</strong> regarding{' '}
              <em>"{articleToReject.title}"</em>:
            </p>

            {/* Email dispatch alert */}
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
              <Mail className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-bold">Automated Email Notification:</strong>
                <span>
                  An official rejection email with your feedback will be dispatched to{' '}
                  <strong className="font-mono text-slate-900">
                    {articleToReject.authorEmail ||
                      (articleToReject.author
                        ? `${articleToReject.author.toLowerCase().replace(/[^a-z0-9]/g, '.')}@narowal.uet.edu.pk`
                        : 'author@narowal.uet.edu.pk')}
                  </strong>
                  .
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Reason for Rejection / Deferral</label>
              <textarea
                rows={3}
                value={articleRejectionReason}
                onChange={(e) => setArticleRejectionReason(e.target.value)}
                placeholder="e.g., Unverified medical statistics, references required, or formatting needs revision..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#C62828] outline-hidden"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setArticleRejectModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  rejectArticle(articleToReject.id, articleRejectionReason);
                  setArticleRejectModalOpen(false);
                  setArticleToReject(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 9: ADD / EDIT TEAM MEMBER
      ======================================================== */}
      {memberModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#C62828]" />
                  <span>{editingMember ? 'Edit Team Member' : 'Add Executive Team Member'}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update society leadership, designation, and campus dispatch desk assignment
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMemberModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formMemberName}
                  onChange={(e) => setFormMemberName(e.target.value)}
                  placeholder="e.g. Areeba Khan"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Role / Designation *</label>
                  <input
                    type="text"
                    required
                    value={formMemberRole}
                    onChange={(e) => setFormMemberRole(e.target.value)}
                    placeholder="e.g. Operations Lead"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Blood Group *</label>
                  <select
                    value={formMemberBloodGroup}
                    onChange={(e) => setFormMemberBloodGroup(e.target.value as BloodGroup)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] font-bold text-[#C62828]"
                  >
                    {(['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'] as BloodGroup[]).map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Department *</label>
                  <input
                    type="text"
                    required
                    value={formMemberDept}
                    onChange={(e) => setFormMemberDept(e.target.value)}
                    placeholder="e.g. Department of Electrical Engineering"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Session / Batch</label>
                  <input
                    type="text"
                    value={formMemberSession}
                    onChange={(e) => setFormMemberSession(e.target.value)}
                    placeholder="e.g. Session 2022-2026"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Contact Phone *</label>
                  <input
                    type="text"
                    required
                    value={formMemberPhone}
                    onChange={(e) => setFormMemberPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Official Email</label>
                  <input
                    type="email"
                    value={formMemberEmail}
                    onChange={(e) => setFormMemberEmail(e.target.value)}
                    placeholder="name@narowal.uet.edu.pk"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Assigned Station Desk</label>
                <input
                  type="text"
                  value={formMemberStation}
                  onChange={(e) => setFormMemberStation(e.target.value)}
                  placeholder="e.g. Emergency Dispatch & Hospital Liaison Desk"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Shift / Duty Status</label>
                <div className="flex items-center gap-4">
                  {(['On Duty', 'Off Duty', 'On Leave'] as const).map((st) => (
                    <label key={st} className="flex items-center gap-1.5 cursor-pointer font-medium text-slate-700">
                      <input
                        type="radio"
                        name="memberShift"
                        checked={formMemberShift === st}
                        onChange={() => setFormMemberShift(st)}
                        className="accent-[#C62828]"
                      />
                      <span>{st}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setMemberModalOpen(false)}
                  className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold bg-[#C62828] hover:bg-[#8F1D22] text-white shadow-sm flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingMember ? 'Save Changes' : 'Register Member'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 9B: ADD / EDIT PUBLIC CORE TEAM MEMBER & PORTRAIT
      ======================================================== */}
      {coreMemberModalOpen && isAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => setCoreMemberModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Camera className="w-5 h-5 text-[#C62828]" />
                  <span>
                    {editingCoreMember ? 'Edit Core Team Member & Photo' : 'Add Core Team Member'}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Updates reflect immediately on the public Meet Our Team page.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCoreMemberModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCoreMember} className="space-y-4 text-xs">
              {/* Portrait Upload & URL Preview Box */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl overflow-hidden bg-gradient-to-br from-[#FDEEE9] to-[#FDF4F0] border-2 border-white shadow-sm flex items-center justify-center shrink-0">
                    {corePhoto ? (
                      <img
                        src={corePhoto}
                        alt={coreName || 'Member preview'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="font-black text-xl text-[#C62828]">
                        {(coreName || 'BD')
                          .split(' ')
                          .filter(Boolean)
                          .slice(0, 2)
                          .map((p) => p[0]?.toUpperCase() || '')
                          .join('')}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <label className="block font-bold text-slate-800">
                      Member Portrait Image (Optional)
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-[#C62828] text-white font-bold flex items-center gap-1.5 cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{corePhoto ? 'Change Photo File' : 'Upload Photo File'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleCorePhotoUpload}
                          className="sr-only"
                        />
                      </label>
                      {corePhoto && (
                        <button
                          type="button"
                          onClick={() => setCorePhoto('')}
                          className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                        >
                          Remove Photo
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Upload a portrait (PNG, JPG, WEBP) or paste an image URL below. Leave blank to display society initials.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Or Paste Image URL</label>
                  <input
                    type="text"
                    value={corePhoto}
                    onChange={(e) => setCorePhoto(e.target.value)}
                    placeholder="https://example.com/portrait.jpg"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={coreName}
                    onChange={(e) => setCoreName(e.target.value)}
                    placeholder="e.g. Zainab Fatima"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Role / Designation *</label>
                  <input
                    type="text"
                    required
                    value={coreRole}
                    onChange={(e) => setCoreRole(e.target.value)}
                    placeholder="e.g. Operations Lead"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Team Page Section *</label>
                  <select
                    value={coreSection}
                    onChange={(e) => setCoreSection(e.target.value as CoreTeamSection)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] font-semibold"
                  >
                    <option value="core">Core Team Grid</option>
                    <option value="leadership">Executive Leadership (Top Podium)</option>
                    <option value="secretariat">Executive Cabinet / Secretariat</option>
                    <option value="operations">Media &amp; Advisory Wing</option>
                    <option value="outreach">BMT Directorate Wing</option>
                    <option value="wing-1">Campus Operations Wing (Mobile Card 1)</option>
                    <option value="wing-2">Secretariat (Mobile Card 2)</option>
                    <option value="wing-3">Donor Outreach Wing (Mobile Card 3)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Blood Group *</label>
                  <select
                    value={coreBloodGroup}
                    onChange={(e) => setCoreBloodGroup(e.target.value as BloodGroup)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] font-bold text-[#C62828]"
                  >
                    {(['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'] as BloodGroup[]).map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Department</label>
                  <input
                    type="text"
                    value={coreDept}
                    onChange={(e) => setCoreDept(e.target.value)}
                    placeholder="Department of Electrical Engineering"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Session / Batch</label>
                  <input
                    type="text"
                    value={coreSession}
                    onChange={(e) => setCoreSession(e.target.value)}
                    placeholder="Session 2023-2027"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Official Email</label>
                  <input
                    type="email"
                    value={coreEmail}
                    onChange={(e) => setCoreEmail(e.target.value)}
                    placeholder="member@narowal.uet.edu.pk"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={corePhone}
                    onChange={(e) => setCorePhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Executive Responsibilities / Bio</label>
                <textarea
                  rows={2}
                  value={coreBio}
                  onChange={(e) => setCoreBio(e.target.value)}
                  placeholder="Describe this member's leadership responsibilities..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">LinkedIn URL</label>
                  <input
                    type="text"
                    value={coreLinkedin}
                    onChange={(e) => setCoreLinkedin(e.target.value)}
                    placeholder="https://linkedin.com/in/..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Instagram URL</label>
                  <input
                    type="text"
                    value={coreInstagram}
                    onChange={(e) => setCoreInstagram(e.target.value)}
                    placeholder="https://instagram.com/..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">X / Twitter URL</label>
                  <input
                    type="text"
                    value={coreTwitter}
                    onChange={(e) => setCoreTwitter(e.target.value)}
                    placeholder="https://twitter.com/..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCoreMemberModalOpen(false)}
                  className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold bg-[#C62828] hover:bg-[#8F1D22] text-white shadow-sm flex items-center gap-1.5 cursor-pointer"
                  id="save-core-team-member-btn"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingCoreMember ? 'Save Changes' : 'Add to Team Page'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 9C: CONFIRM REMOVE CORE TEAM MEMBER
      ======================================================== */}
      {coreMemberDeleteTarget && isAdmin && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setCoreMemberDeleteTarget(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-extrabold text-slate-900">Remove Team Member</h4>
                <p className="text-xs text-slate-500">Updates the public Meet Our Team page.</p>
              </div>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              Are you sure you want to remove <strong>{coreMemberDeleteTarget.name}</strong> ({coreMemberDeleteTarget.role}) from the public Team page?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCoreMemberDeleteTarget(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteCoreTeamMember(coreMemberDeleteTarget.id);
                  setCoreMemberDeleteTarget(null);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 9D: CONFIRM RESET CORE TEAM TO DEFAULTS
      ======================================================== */}
      {coreResetConfirmOpen && isAdmin && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setCoreResetConfirmOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-extrabold text-slate-900">Restore Default Core Team</h4>
                <p className="text-xs text-slate-500">Resets custom Core Team edits and photos.</p>
              </div>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              This will restore the default Executive Leadership, Core Team, and Secretariat roster on the public Team page.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCoreResetConfirmOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetCoreTeamToDefaults();
                  setCoreResetConfirmOpen(false);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-[#C62828] rounded-xl cursor-pointer"
              >
                Restore Defaults
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: VIEW VOLUNTEER APPLICATION DOSSIER
      ======================================================== */}
      {selectedVolunteerForView && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-6 my-8 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#C62828] to-[#8F1D22] text-white font-black text-base flex items-center justify-center shadow-md">
                  {selectedVolunteerForView.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .substring(0, 2)
                    .toUpperCase()}
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900">
                    {selectedVolunteerForView.name}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Volunteer Application Dossier • Batch {selectedVolunteerForView.batch}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedVolunteerForView(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Status Pill & Preferred Role */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div>
                <span className="text-[11px] font-bold text-slate-500 block">Status:</span>
                {selectedVolunteerForView.status === 'Pending Review' && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-100/80 px-2.5 py-1 rounded-full border border-amber-300">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    <span>Pending Administrative Review</span>
                  </span>
                )}
                {(selectedVolunteerForView.status === 'Approved' || selectedVolunteerForView.status === 'Active Coordinator') && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-100/80 px-2.5 py-1 rounded-full border border-emerald-300">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Approved & Onboarded</span>
                  </span>
                )}
                {selectedVolunteerForView.status === 'Rejected' && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-800 bg-rose-100/80 px-2.5 py-1 rounded-full border border-rose-300">
                    <XCircle className="w-3.5 h-3.5 text-rose-600" />
                    <span>Rejected</span>
                  </span>
                )}
              </div>

              <div className="text-right">
                <span className="text-[11px] font-bold text-slate-500 block">Applied Role:</span>
                <span className="text-xs font-extrabold text-[#C62828] bg-red-50 px-2.5 py-1 rounded-lg border border-red-100 inline-block">
                  {selectedVolunteerForView.preferredRole || 'Campus Volunteer'}
                </span>
              </div>
            </div>

            {/* Applicant Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1">
                <span className="text-slate-500 font-bold block">Email Address (Notice Target):</span>
                <div className="flex items-center justify-between">
                  <a
                    href={`mailto:${selectedVolunteerForView.email}`}
                    className="font-medium text-[#C62828] hover:underline truncate"
                  >
                    {selectedVolunteerForView.email}
                  </a>
                  <Mail className="w-4 h-4 text-slate-400 shrink-0 ml-1.5" />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1">
                <span className="text-slate-500 font-bold block">Phone Number:</span>
                <div className="flex items-center justify-between">
                  <a
                    href={`tel:${selectedVolunteerForView.phone}`}
                    className="font-mono text-slate-800 hover:text-[#C62828]"
                  >
                    {selectedVolunteerForView.phone}
                  </a>
                  <Phone className="w-4 h-4 text-slate-400 shrink-0 ml-1.5" />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1">
                <span className="text-slate-500 font-bold block">Academic Department:</span>
                <p className="font-semibold text-slate-800">
                  {selectedVolunteerForView.department}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1">
                <span className="text-slate-500 font-bold block">Campus & Batch:</span>
                <p className="font-semibold text-slate-800">
                  {selectedVolunteerForView.campus} (Batch {selectedVolunteerForView.batch})
                </p>
              </div>
            </div>

            {/* Skills */}
            {selectedVolunteerForView.skills && selectedVolunteerForView.skills.length > 0 && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-slate-700">Declared Skills & Capabilities:</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedVolunteerForView.skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Statement of Interest */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-slate-700">Statement of Interest & Purpose:</h4>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 leading-relaxed italic">
                "{selectedVolunteerForView.statement || 'No statement provided.'}"
              </div>
            </div>

            {/* Email dispatch history info */}
            {selectedVolunteerForView.status === 'Approved' && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Welcome Email Successfully Delivered</span>
                </div>
                <p className="text-[11px] text-emerald-700">
                  Official confirmation and onboarding instructions were dispatched to{' '}
                  <strong className="font-mono">{selectedVolunteerForView.email}</strong>
                  {selectedVolunteerForView.reviewedBy && ` by ${selectedVolunteerForView.reviewedBy}`}.
                </p>
              </div>
            )}

            {selectedVolunteerForView.status === 'Rejected' && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-rose-800">
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Formal Status Notice Email Delivered</span>
                </div>
                <p className="text-[11px] text-rose-700">
                  Delivered to: <strong className="font-mono">{selectedVolunteerForView.email}</strong>
                </p>
                <p className="text-[11px] text-rose-800 font-semibold bg-white/70 p-2 rounded-lg mt-1 border border-rose-200">
                  Reason provided: "{selectedVolunteerForView.rejectionReason || 'We are not accepting these applications right now'}"
                </p>
              </div>
            )}

            {/* Footer Buttons */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setSelectedVolunteerForView(null)}
                className="px-4 py-2.5 rounded-xl font-bold text-xs text-slate-600 hover:bg-slate-100"
              >
                Close Dossier
              </button>

              <div className="flex items-center gap-2">
                {selectedVolunteerForView.status === 'Pending Review' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        handleOpenRejectVolunteerModal(selectedVolunteerForView);
                      }}
                      className="px-4 py-2.5 rounded-xl font-bold text-xs bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1.5"
                    >
                      <X className="w-4 h-4" />
                      <span>Reject Application</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleApproveVolunteer(selectedVolunteerForView)}
                      className="px-5 py-2.5 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-md flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>Accept Application & Dispatch Email</span>
                    </button>
                  </>
                )}

                {selectedVolunteerForView.status === 'Approved' && (
                  <button
                    type="button"
                    onClick={() => {
                      handleOpenRejectVolunteerModal(selectedVolunteerForView);
                    }}
                    className="px-4 py-2 rounded-xl font-bold text-xs bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1.5"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Revoke / Reject</span>
                  </button>
                )}

                {selectedVolunteerForView.status === 'Rejected' && (
                  <button
                    type="button"
                    onClick={() => handleApproveVolunteer(selectedVolunteerForView)}
                    className="px-4 py-2 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Re-evaluate & Accept</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: REJECT VOLUNTEER APPLICATION (WITH EMAIL DISPATCH)
      ======================================================== */}
      {volunteerRejectModalOpen && volunteerToReject && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-5 my-8 animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                  <X className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    Reject Volunteer Application
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Select rejection reason to include in the automated email
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setVolunteerRejectModalOpen(false);
                  setVolunteerToReject(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Target Applicant Info */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-600">Applicant:</span>
                <span className="font-extrabold text-slate-900">{volunteerToReject.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-600">Email (Notice Target):</span>
                <span className="font-mono text-[#C62828] font-bold">{volunteerToReject.email}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-600">Applied Role:</span>
                <span className="font-semibold text-slate-800">{volunteerToReject.preferredRole}</span>
              </div>
            </div>

            {/* Rejection Reason Selection */}
            <div className="space-y-2.5">
              <label className="block text-xs font-black text-slate-800">
                Select Reason for Email Notification:
              </label>

              <div className="space-y-2">
                {[
                  {
                    id: 'not_accepting',
                    title: 'We are not accepting these applications right now',
                    description: 'Standard institutional notice sent to candidate.',
                  },
                  {
                    id: 'roster_full',
                    title: 'We are not accepting these applications right now (Semester roster is full)',
                    description: 'Notice that active volunteer capacity for this academic semester is at maximum.',
                  },
                  {
                    id: 'prerequisites',
                    title: 'Application does not currently meet semester availability / prerequisites',
                    description: 'Notice requesting applicant to re-apply in the next academic term.',
                  },
                  {
                    id: 'custom',
                    title: 'Custom feedback / specific reason',
                    description: 'Enter your personalized message to the applicant.',
                  },
                ].map((option) => (
                  <label
                    key={option.id}
                    className={`block p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                      volunteerRejectReasonOption === option.id
                        ? 'border-[#C62828] bg-red-50/40 ring-1 ring-[#C62828]/20'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="volunteerRejectReason"
                        checked={volunteerRejectReasonOption === option.id}
                        onChange={() => setVolunteerRejectReasonOption(option.id)}
                        className="mt-0.5 accent-[#C62828]"
                      />
                      <div>
                        <span className="font-bold text-slate-900 block">{option.title}</span>
                        <span className="text-[11px] text-slate-500 mt-0.5 block">{option.description}</span>
                      </div>
                    </div>
                  </label>
                ))}
              </div>

              {volunteerRejectReasonOption === 'custom' && (
                <div className="pt-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Custom Message to Applicant:
                  </label>
                  <textarea
                    rows={3}
                    value={volunteerCustomReasonText}
                    onChange={(e) => setVolunteerCustomReasonText(e.target.value)}
                    placeholder="Provide specific feedback or explanation for the rejection..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#C62828] bg-slate-50/50"
                  />
                </div>
              )}
            </div>

            {/* Email Dispatch Notice */}
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
              <Mail className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-bold text-amber-800">Automated Email Dispatch:</span>
                <p className="text-[11px] text-amber-700">
                  Clicking "Confirm Rejection" will automatically log an email event and dispatch a formal status notification to{' '}
                  <strong className="font-mono">{volunteerToReject.email}</strong>.
                </p>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setVolunteerRejectModalOpen(false);
                  setVolunteerToReject(null);
                }}
                className="px-4 py-2 rounded-xl font-bold text-xs text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmRejectVolunteer}
                className="px-5 py-2 rounded-xl font-bold text-xs bg-rose-600 hover:bg-rose-700 text-white shadow-sm flex items-center gap-1.5 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Confirm Rejection & Send Email</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: FULL DONOR APPLICATION DOSSIER & REVIEW
      ======================================================== */}
      {selectedDonorForReview && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-5 my-8 animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3.5">
                <BloodGroupBadge bloodGroup={selectedDonorForReview.bloodGroup} size="lg" />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-black text-slate-900">{selectedDonorForReview.name}</h3>
                    <span
                      className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                        selectedDonorForReview.verificationStatus === 'Verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : selectedDonorForReview.verificationStatus === 'Pending'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {selectedDonorForReview.verificationStatus}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-mono text-xs text-[#C62828] font-bold">
                      {selectedDonorForReview.donorId || 'ID Assigned on Verification'}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-xs text-slate-500 font-semibold">
                      Registered: {new Date(selectedDonorForReview.createdAt || Date.now()).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDonorForReview(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Dossier Content */}
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
              {/* Section 1: Contact Information */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">Contact & Location</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Email Address (Official):</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <a
                        href={`mailto:${selectedDonorForReview.email}`}
                        className="font-bold text-slate-900 hover:text-[#C62828] hover:underline truncate"
                      >
                        {selectedDonorForReview.email}
                      </a>
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[11px]">Primary Phone:</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-mono font-bold text-slate-900">{selectedDonorForReview.phone}</span>
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[11px]">City / Residential Area:</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-semibold text-slate-800">
                        {selectedDonorForReview.area || selectedDonorForReview.city}, {selectedDonorForReview.city}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[11px]">Listing Visibility:</span>
                    <span className="font-semibold text-slate-800 block mt-0.5">
                      {selectedDonorForReview.isPublic !== false ? 'Public Directory' : 'Private / Confidential Standby'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Section 2: University Affiliation */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Campus & Academic Affiliation
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Affiliation Type:</span>
                    <span className="font-bold text-slate-900 block mt-0.5">
                      {selectedDonorForReview.affiliation || 'Student'}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[11px]">Department / Faculty:</span>
                    <span className="font-semibold text-slate-800 block mt-0.5">
                      {selectedDonorForReview.department || 'Department of Computer Science'}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[11px]">Campus:</span>
                    <span className="font-semibold text-slate-800 block mt-0.5">
                      {selectedDonorForReview.campus}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[11px]">Session / Batch:</span>
                    <span className="font-semibold text-slate-800 block mt-0.5">
                      {selectedDonorForReview.studentBatch || 'Session 2023-2027'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Section 3: Clinical & Health Screening */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Clinical & Health Screening Dossier
                </h4>
                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded-xl border bg-white">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-bold text-slate-900 block">Chronic Conditions & Disease History:</span>
                        <p className="text-slate-600 mt-0.5">
                          {selectedDonorForReview.hasDiseases
                            ? `Reported condition: ${selectedDonorForReview.diseaseDetails || 'Clinical check required'}`
                            : 'No known chronic diseases, infectious illnesses, or active contraindications.'}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                          selectedDonorForReview.hasDiseases
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {selectedDonorForReview.hasDiseases ? 'Flagged for Review' : 'Health Screening Passed'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-slate-500 block text-[10px]">Prior Donations:</span>
                      <span className="font-bold text-slate-900 text-sm">
                        {selectedDonorForReview.hasDonatedBefore
                          ? `${selectedDonorForReview.donationCount || 1} times`
                          : 'First Time Donor'}
                      </span>
                    </div>

                    <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="text-slate-500 block text-[10px]">Last Donated:</span>
                      <span className="font-semibold text-slate-800 text-xs">
                        {selectedDonorForReview.lastDonationDate || 'None recorded'}
                      </span>
                    </div>

                    <div className="bg-white p-2.5 rounded-xl border border-slate-200 col-span-2 sm:col-span-1">
                      <span className="text-slate-500 block text-[10px]">Travel Radius:</span>
                      <span className="font-semibold text-slate-800 text-xs">
                        Up to {selectedDonorForReview.willingToTravelKm || 25} km
                      </span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl border bg-white flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 block">24/7 Emergency Readiness:</span>
                      <span className="text-slate-500 text-[11px]">
                        Available for urgent hospital calls at night and critical alerts.
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        selectedDonorForReview.emergencyAvailable
                          ? 'bg-red-100 text-red-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {selectedDonorForReview.emergencyAvailable ? 'Emergency Ready' : 'Routine Only'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Section 4: Coordinator Review Notes */}
              <div className="space-y-1.5">
                <label className="block text-xs font-black text-slate-800">
                  Coordinator Verification Notes / Observations:
                </label>
                <textarea
                  rows={2}
                  value={donorReviewNotes}
                  onChange={(e) => setDonorReviewNotes(e.target.value)}
                  placeholder="Enter clinical review notes, verified student card info, or deferral reasons..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#C62828] bg-slate-50/50"
                />
              </div>

              {/* Automated Email Notice */}
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-bold text-amber-900">Automated Status Email Dispatch:</span>
                  <p className="text-[11px] text-amber-800">
                    Whenever you <strong>Verify</strong> or <strong>Unverify</strong> this donor, an official notification email will be dispatched automatically to{' '}
                    <strong className="font-mono text-amber-950">{selectedDonorForReview.email}</strong> detailing their status and certified Donor ID.
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setSelectedDonorForReview(null)}
                className="px-4 py-2 rounded-xl font-bold text-xs text-slate-600 hover:bg-slate-100"
              >
                Close Dossier
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {selectedDonorForReview.verificationStatus !== 'Verified' && (
                  <button
                    type="button"
                    onClick={() => {
                      setDonorForInfoRequest(selectedDonorForReview);
                      setDonorRequestedInfoText(selectedDonorForReview.additionalInfoRequested || '');
                      setDonorRequestInfoModalOpen(true);
                    }}
                    className="px-4 py-2 rounded-xl font-bold text-xs bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1.5 transition-colors"
                    title="Request additional information from donor via email"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Request Info...</span>
                  </button>
                )}

                {selectedDonorForReview.verificationStatus !== 'Unverified' &&
                  selectedDonorForReview.verificationStatus !== 'Rejected' && (
                    <button
                      type="button"
                      onClick={() => {
                        handleOpenUnverifyDonorModal(selectedDonorForReview);
                      }}
                      className="px-4 py-2 rounded-xl font-bold text-xs bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1.5 transition-colors"
                      title="Unverify donor application and notify via email"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Unverify / Defer...</span>
                    </button>
                  )}

                {selectedDonorForReview.verificationStatus !== 'Verified' && (
                  <button
                    type="button"
                    onClick={() => handleVerifyDonorWithNotes(selectedDonorForReview)}
                    className="px-5 py-2 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-md flex items-center gap-1.5 transition-colors"
                    title="Certify donor and send automated approval email"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approve & Verify (Send Email)</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: UNVERIFY DONOR APPLICATION (WITH EMAIL DISPATCH)
      ======================================================== */}
      {donorUnverifyModalOpen && donorToUnverify && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-5 my-8 animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                  <XCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Unverify Donor Application</h3>
                  <p className="text-xs text-slate-500">
                    Set donor status to Unverified and notify candidate via email
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDonorUnverifyModalOpen(false);
                  setDonorToUnverify(null);
                }}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Donor Quick Summary */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-slate-900 text-sm">{donorToUnverify.name}</span>
                <span className="font-mono text-[#C62828] font-bold">
                  {donorToUnverify.donorId || donorToUnverify.id.toUpperCase()}
                </span>
              </div>
              <p className="text-slate-600">
                Blood Group: <strong className="text-slate-900">{donorToUnverify.bloodGroup}</strong> • Department:{' '}
                {donorToUnverify.department || 'Computer Science'}
              </p>
              <div className="flex items-center gap-1.5 text-slate-500 font-mono text-[11px] pt-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>{donorToUnverify.email}</span>
              </div>
            </div>

            {/* Unverification Reason Selection */}
            <div className="space-y-2.5">
              <label className="block text-xs font-black text-slate-800">
                Select Reason for Email Notification:
              </label>

              <div className="space-y-2">
                {[
                  {
                    id: 'medical_deferral',
                    title: 'Health screening / clinical criteria deferral',
                    description: 'Temporary deferral due to clinical history, travel, medication, or hemoglobin criteria.',
                  },
                  {
                    id: 'incomplete_credentials',
                    title: 'Incomplete university credentials or roll number',
                    description: 'Departmental affiliation or student card confirmation was unverified.',
                  },
                  {
                    id: 'contact_unreachable',
                    title: 'Emergency telephone unreachable for on-call readiness',
                    description: 'Applicant could not be contacted to confirm 24/7 emergency dispatch availability.',
                  },
                  {
                    id: 'custom',
                    title: 'Custom feedback / specific reason',
                    description: 'Provide a personalized explanation to be dispatched to the applicant.',
                  },
                ].map((option) => (
                  <label
                    key={option.id}
                    className={`block p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                      donorUnverifyReasonOption === option.id
                        ? 'border-[#C62828] bg-red-50/40 ring-1 ring-[#C62828]/20'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="donorUnverifyReason"
                        checked={donorUnverifyReasonOption === option.id}
                        onChange={() => setDonorUnverifyReasonOption(option.id)}
                        className="mt-0.5 accent-[#C62828]"
                      />
                      <div>
                        <span className="font-bold text-slate-900 block">{option.title}</span>
                        <span className="text-[11px] text-slate-500 mt-0.5 block">{option.description}</span>
                      </div>
                    </div>
                  </label>
                ))}
              </div>

              {donorUnverifyReasonOption === 'custom' && (
                <div className="pt-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Custom Message to Applicant:
                  </label>
                  <textarea
                    rows={3}
                    value={donorCustomUnverifyReason}
                    onChange={(e) => setDonorCustomUnverifyReason(e.target.value)}
                    placeholder="Enter specific feedback or reason for unverifying..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#C62828] bg-slate-50/50"
                  />
                </div>
              )}
            </div>

            {/* Email Dispatch Notice */}
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
              <Mail className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-bold text-amber-800">Automated Email Dispatch:</span>
                <p className="text-[11px] text-amber-700">
                  Clicking "Confirm Unverification" will automatically log an email event and dispatch a formal status notification to{' '}
                  <strong className="font-mono">{donorToUnverify.email}</strong>.
                </p>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setDonorUnverifyModalOpen(false);
                  setDonorToUnverify(null);
                }}
                className="px-4 py-2 rounded-xl font-bold text-xs text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmUnverifyDonor}
                className="px-5 py-2 rounded-xl font-bold text-xs bg-rose-600 hover:bg-rose-700 text-white shadow-sm flex items-center gap-1.5 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Confirm Unverification & Dispatch Email</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: REQUEST ADDITIONAL INFORMATION FROM DONOR
      ======================================================== */}
      {donorRequestInfoModalOpen && donorForInfoRequest && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-5 my-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Request Additional Information</h3>
                  <p className="text-xs text-slate-500">
                    Ask {donorForInfoRequest.name} to clarify or update missing verification details
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDonorRequestInfoModalOpen(false);
                  setDonorForInfoRequest(null);
                }}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-slate-900 text-sm">{donorForInfoRequest.name}</span>
                <span className="font-mono text-[#C62828] font-bold">
                  {donorForInfoRequest.donorId || donorForInfoRequest.id.toUpperCase()}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-500 font-mono text-[11px] pt-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>{donorForInfoRequest.email}</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-black text-slate-800">
                Information / Documents Required *
              </label>
              <textarea
                rows={4}
                value={donorRequestedInfoText}
                onChange={(e) => setDonorRequestedInfoText(e.target.value)}
                placeholder="e.g. Please confirm your current semester roll number, updated WhatsApp contact, or recent hemoglobin screening report."
                className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#C62828] bg-slate-50/50"
              />
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
              <Mail className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-800">
                An email and dashboard prompt will be sent to <strong className="font-mono">{donorForInfoRequest.email}</strong> requesting these details.
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setDonorRequestInfoModalOpen(false);
                  setDonorForInfoRequest(null);
                }}
                className="px-4 py-2 rounded-xl font-bold text-xs text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingInfoRequest || !donorRequestedInfoText.trim()}
                onClick={async () => {
                  if (!donorForInfoRequest || !donorRequestedInfoText.trim()) return;
                  setIsSubmittingInfoRequest(true);
                  try {
                    await requestDonorAdditionalInfo(donorForInfoRequest.id, donorRequestedInfoText.trim());
                    setDonorRequestInfoModalOpen(false);
                    setDonorForInfoRequest(null);
                    setDonorRequestedInfoText('');
                  } finally {
                    setIsSubmittingInfoRequest(false);
                  }
                }}
                className="px-5 py-2 rounded-xl font-bold text-xs bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white shadow-sm flex items-center gap-1.5 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmittingInfoRequest ? 'Sending...' : 'Send Request & Email'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: SUSPEND DONOR ACCOUNT
      ======================================================== */}
      {donorSuspendModalOpen && donorToSuspend && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-5 my-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Suspend Donor Account</h3>
                  <p className="text-xs text-slate-500">
                    Temporarily pause dispatch eligibility for {donorToSuspend.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDonorSuspendModalOpen(false);
                  setDonorToSuspend(null);
                }}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-slate-900 text-sm">{donorToSuspend.name}</span>
                <span className="font-mono text-[#C62828] font-bold">
                  {donorToSuspend.donorId || donorToSuspend.id.toUpperCase()}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-500 font-mono text-[11px] pt-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>{donorToSuspend.email}</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-black text-slate-800">
                Suspension Reason (Included in Donor Email)
              </label>
              <textarea
                rows={3}
                value={donorSuspendReason}
                onChange={(e) => setDonorSuspendReason(e.target.value)}
                placeholder="e.g. Temporary administrative hold pending medical interval or contact confirmation."
                className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#C62828] bg-slate-50/50"
              />
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
              <Mail className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-800">
                Confirming suspension will notify <strong className="font-mono">{donorToSuspend.email}</strong> and place their donor portal on hold until reactivated.
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setDonorSuspendModalOpen(false);
                  setDonorToSuspend(null);
                }}
                className="px-4 py-2 rounded-xl font-bold text-xs text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isUpdatingDonorAccountStatus}
                onClick={async () => {
                  if (!donorToSuspend) return;
                  setIsUpdatingDonorAccountStatus(true);
                  try {
                    await toggleDonorAccountStatus(
                      donorToSuspend.id,
                      'Suspended',
                      donorSuspendReason.trim() || undefined
                    );
                    setDonorSuspendModalOpen(false);
                    setDonorToSuspend(null);
                    setDonorSuspendReason('');
                  } finally {
                    setIsUpdatingDonorAccountStatus(false);
                  }
                }}
                className="px-5 py-2 rounded-xl font-bold text-xs bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white shadow-sm flex items-center gap-1.5 transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{isUpdatingDonorAccountStatus ? 'Suspending...' : 'Confirm Suspension & Email'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: ADD / EDIT ADMINISTRATOR (ADMIN ONLY)
      ======================================================== */}
      {adminModalOpen && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-[#C62828]" />
                  <span>{editingAdmin ? 'Edit Administrator Account' : 'Add Another Administrator'}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Grant Executive Console access and issue a unique login Admin ID
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdminModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {adminFormError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{adminFormError}</span>
              </div>
            )}

            <form onSubmit={handleSaveAdmin} className="space-y-4 text-xs" id="add-admin-form">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formAdminName}
                  onChange={(e) => setFormAdminName(e.target.value)}
                  placeholder="e.g. Dr. Muhammad Usman"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  id="admin-form-name"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Official Email *</label>
                  <input
                    type="email"
                    required
                    value={formAdminEmail}
                    onChange={(e) => setFormAdminEmail(e.target.value)}
                    placeholder="admin.name@narowal.uet.edu.pk"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                    id="admin-form-email"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone / WhatsApp *</label>
                  <input
                    type="text"
                    required
                    value={formAdminPhone}
                    onChange={(e) => setFormAdminPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                    id="admin-form-phone"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Admin Designation *</label>
                  <input
                    type="text"
                    required
                    value={formAdminDesignation}
                    onChange={(e) => setFormAdminDesignation(e.target.value)}
                    placeholder="e.g. Faculty Co-Advisor"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                    id="admin-form-designation"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Campus *</label>
                  <input
                    type="text"
                    required
                    value={formAdminCampus}
                    onChange={(e) => setFormAdminCampus(e.target.value)}
                    placeholder="UET Narowal Campus"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                    id="admin-form-campus"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Department / Office</label>
                <input
                  type="text"
                  value={formAdminDept}
                  onChange={(e) => setFormAdminDept(e.target.value)}
                  placeholder="e.g. Department of Computer Science, UET Narowal"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                  id="admin-form-dept"
                />
              </div>

              {/* Executive Admin ID */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/90 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-[#C62828]" />
                    <span>Executive Council Admin ID *</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setFormAdminSpecialId(createSuggestedAdminId())}
                    className="text-[11px] font-bold text-[#C62828] hover:underline cursor-pointer"
                  >
                    Generate New ID
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={formAdminSpecialId}
                  onChange={(e) => setFormAdminSpecialId(e.target.value.toUpperCase())}
                  placeholder="e.g. BDS-A-0002"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-[#C62828] bg-white uppercase outline-none focus:ring-2 focus:ring-[#C62828]"
                  id="admin-form-special-id"
                />
                <p className="text-[11px] text-slate-500">
                  Required alongside email and password when signing in through the Administrator login tab.
                </p>
              </div>

              {/* Password */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {editingAdmin ? 'New Password (leave blank to keep existing)' : 'Login Password (min 6 characters) *'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type={showAdminPassword ? 'text' : 'password'}
                    required={!editingAdmin}
                    value={formAdminPassword}
                    onChange={(e) => setFormAdminPassword(e.target.value)}
                    placeholder={editingAdmin ? 'Leave empty to keep unchanged' : 'Enter temporary password'}
                    className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                    id="admin-form-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPassword(!showAdminPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(false)}
                  className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingAdmin}
                  id="admin-form-submit-btn"
                  className="px-5 py-2.5 rounded-xl font-bold bg-[#C62828] hover:bg-[#8F1D22] disabled:opacity-60 text-white shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {isSavingAdmin
                      ? 'Saving...'
                      : editingAdmin
                      ? 'Save Admin Changes'
                      : 'Create Admin Account'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: VERIFY TEAM MEMBER & ISSUE COORDINATOR ID (ADMIN ONLY)
      ======================================================== */}
      {teamVerifyModalAccount && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-emerald-600" />
                  <span>Verify Team Member &amp; Issue ID</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Assign a unique Coordinator ID so {teamVerifyModalAccount.name} can log in
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTeamVerifyModalAccount(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {teamVerifyError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{teamVerifyError}</span>
              </div>
            )}

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
              <p className="font-bold text-slate-900">{teamVerifyModalAccount.name}</p>
              <p className="text-slate-600">{teamVerifyModalAccount.email}</p>
              <p className="text-slate-500">
                {teamVerifyModalAccount.department || 'UET Narowal'} • {teamVerifyModalAccount.phone}
              </p>
            </div>

            <form onSubmit={handleConfirmVerifyTeam} className="space-y-4 text-xs" id="verify-team-member-form">
              <div className="p-3.5 bg-blue-50/60 rounded-2xl border border-blue-200/80 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-blue-600" />
                    <span>BDS Team Coordinator ID *</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setTeamVerifyCustomId(createSuggestedCoordinatorId())}
                    className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
                  >
                    Generate New ID
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={teamVerifyCustomId}
                  onChange={(e) => {
                    setTeamVerifyCustomId(e.target.value.toUpperCase());
                    setTeamVerifyError('');
                  }}
                  placeholder="e.g. BDS-T-0002"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-blue-950 bg-white uppercase outline-none focus:ring-2 focus:ring-blue-500"
                  id="verify-team-id-input"
                />
                <p className="text-[11px] text-slate-500">
                  The team member will use this exact ID alongside email and password to log in.
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Approval Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={teamVerifyNotes}
                  onChange={(e) => setTeamVerifyNotes(e.target.value)}
                  placeholder="Verification remarks..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#C62828]"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setTeamVerifyModalAccount(null)}
                  className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isVerifyingTeam}
                  id="confirm-verify-team-btn"
                  className="px-5 py-2.5 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isVerifyingTeam ? 'Approving...' : 'Approve & Issue ID'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: DECLINE / REVOKE TEAM MEMBER (ADMIN ONLY)
      ======================================================== */}
      {teamRejectModalAccount && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <XCircle className="w-5 h-5 text-rose-600" />
                <span>Decline / Revoke Team Access</span>
              </h3>
              <button
                type="button"
                onClick={() => setTeamRejectModalAccount(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Declining or revoking <strong>{teamRejectModalAccount.name}</strong> ({teamRejectModalAccount.email}) will prevent them from logging in to the Team Portal.
            </p>

            <form onSubmit={handleConfirmRejectTeam} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Reason / Remarks</label>
                <textarea
                  rows={3}
                  value={teamRejectReason}
                  onChange={(e) => setTeamRejectReason(e.target.value)}
                  placeholder="Enter reason for declining or revoking team access..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setTeamRejectModalAccount(null)}
                  className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                >
                  Confirm Decline / Revoke
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: GALLERY PHOTO ADD / EDIT / REPLACE
      ======================================================== */}
      {dashPhotoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs overflow-y-auto"
          onClick={() => setDashPhotoModal(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-4 my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {dashPhotoModal.mode === 'grid-add' && 'Add New Gallery Photo'}
                  {dashPhotoModal.mode === 'grid-edit' && 'Replace or Edit Gallery Photo'}
                  {dashPhotoModal.mode === 'album-add' && `Add Photo to "${dashPhotoModal.albumTitle}"`}
                  {dashPhotoModal.mode === 'album-edit' && `Replace / Edit Photo in "${dashPhotoModal.albumTitle}"`}
                </h3>
                <p className="text-xs text-slate-500">
                  Changes sync immediately across the public Gallery and Home showcase
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDashPhotoModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDashPhoto} className="space-y-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                {dashPhotoUrl ? (
                  <div className="h-44 rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
                    <img src={dashPhotoUrl} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="h-32 rounded-xl border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400">
                    <Camera className="w-6 h-6 mb-1" />
                    <span>No image selected</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {isUploadingDashPhoto
                        ? 'Processing...'
                        : dashPhotoUrl
                        ? 'Replace With Uploaded Photo'
                        : 'Upload Photo File'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleDashGalleryFileUpload(e, setDashPhotoUrl, setIsUploadingDashPhoto)
                      }
                    />
                  </label>
                  <span className="text-[11px] text-slate-500">PNG, JPG, WEBP up to 10MB</span>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Or Image URL / Path</label>
                  <input
                    type="text"
                    value={dashPhotoUrl}
                    onChange={(e) => setDashPhotoUrl(e.target.value)}
                    placeholder="/images/gallery/... or https://..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Photo Title *</label>
                <input
                  type="text"
                  required
                  value={dashPhotoTitle}
                  onChange={(e) => setDashPhotoTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                />
              </div>

              {(dashPhotoModal.mode === 'grid-add' || dashPhotoModal.mode === 'grid-edit') && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Category</label>
                      <select
                        value={dashPhotoCategory}
                        onChange={(e) => {
                          const cat = e.target.value as GalleryItem['category'];
                          setDashPhotoCategory(cat);
                          setDashPhotoCategoryLabel(galleryCategoryLabelMap[cat]);
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none"
                      >
                        <option value="camps">Blood Camps</option>
                        <option value="volunteers">Volunteers & Honors</option>
                        <option value="rallies">Awareness Walks</option>
                        <option value="emergency">Emergency Transit</option>
                        <option value="campus">Campus Life</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Category Badge Label</label>
                      <input
                        type="text"
                        value={dashPhotoCategoryLabel}
                        onChange={(e) => setDashPhotoCategoryLabel(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Location</label>
                      <input
                        type="text"
                        value={dashPhotoLocation}
                        onChange={(e) => setDashPhotoLocation(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Date</label>
                      <input
                        type="text"
                        value={dashPhotoDate}
                        onChange={(e) => setDashPhotoDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Impact Stat</label>
                      <input
                        type="text"
                        value={dashPhotoStats}
                        onChange={(e) => setDashPhotoStats(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Caption / Description</label>
                <textarea
                  rows={3}
                  value={dashPhotoDesc}
                  onChange={(e) => setDashPhotoDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none resize-none"
                />
              </div>

              {isAdmin && dashPhotoModal.mode === 'grid-add' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Admin Display Priority (Position)
                  </label>
                  <select
                    value={dashPhotoPriority}
                    onChange={(e) => setDashPhotoPriority(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none font-bold"
                  >
                    {Array.from({ length: galleryItems.length + 1 }, (_, idx) => (
                      <option key={idx} value={idx + 1}>
                        #{idx + 1}{idx === 0 ? ' (Top Priority / First)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDashPhotoModal(null)}
                  className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl font-bold bg-[#C62828] hover:bg-[#8F1D22] text-white cursor-pointer"
                >
                  {dashPhotoModal.mode === 'grid-edit' || dashPhotoModal.mode === 'album-edit'
                    ? 'Save Photo Changes'
                    : 'Add Photo to Gallery'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: CREATE / EDIT STORY ALBUM
      ======================================================== */}
      {dashAlbumModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs overflow-y-auto"
          onClick={() => setDashAlbumModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-4 my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                {editingDashAlbum ? `Edit Album: ${editingDashAlbum.title}` : 'Create Story Stack Album'}
              </h3>
              <button
                type="button"
                onClick={() => setDashAlbumModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDashAlbum} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Album Title *</label>
                <input
                  type="text"
                  required
                  value={dashAlbumTitle}
                  onChange={(e) => setDashAlbumTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={dashAlbumCategory}
                    onChange={(e) =>
                      setDashAlbumCategory(e.target.value as GalleryAlbum['category'])
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none"
                  >
                    <option value="camps">Blood Camps</option>
                    <option value="volunteers">Volunteers & Honors</option>
                    <option value="rallies">Awareness Walks</option>
                    <option value="emergency">Emergency Transit</option>
                    <option value="campus">Campus Life</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Date</label>
                  <input
                    type="text"
                    value={dashAlbumDate}
                    onChange={(e) => setDashAlbumDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Impact Stat</label>
                  <input
                    type="text"
                    value={dashAlbumStats}
                    onChange={(e) => setDashAlbumStats(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Location</label>
                  <input
                    type="text"
                    value={dashAlbumLocation}
                    onChange={(e) => setDashAlbumLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Curator Name</label>
                  <input
                    type="text"
                    value={dashAlbumCurator}
                    onChange={(e) => setDashAlbumCurator(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
                  />
                </div>
              </div>

              {!editingDashAlbum && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <label className="block font-bold text-slate-700">Cover & Album Photos *</label>
                  {dashAlbumCoverUrl && (
                    <div className="h-32 rounded-xl overflow-hidden bg-slate-900">
                      <img src={dashAlbumCoverUrl} alt="Cover" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {isUploadingDashAlbumCover ? 'Processing...' : 'Upload Cover Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleDashGalleryFileUpload(
                            e,
                            setDashAlbumCoverUrl,
                            setIsUploadingDashAlbumCover
                          )
                        }
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-800 font-bold cursor-pointer hover:bg-slate-100">
                      <Plus className="w-3.5 h-3.5 text-[#C62828]" />
                      <span>Add Multiple Photos</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={handleDashAlbumMultiUpload}
                      />
                    </label>
                    <input
                      type="text"
                      value={dashAlbumCoverUrl}
                      onChange={(e) => setDashAlbumCoverUrl(e.target.value)}
                      placeholder="Or paste image URL/path"
                      className="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    value={dashAlbumFirstCaption}
                    onChange={(e) => setDashAlbumFirstCaption(e.target.value)}
                    placeholder="First photo caption (optional)"
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white outline-none"
                  />
                  {dashAlbumExtraPhotos.length > 0 && (
                    <div className="pt-1 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                        <span>{dashAlbumExtraPhotos.length} extra photo(s) queued</span>
                        <button
                          type="button"
                          onClick={() => setDashAlbumExtraPhotos([])}
                          className="text-red-600 hover:underline cursor-pointer"
                        >
                          Clear extras
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        {dashAlbumExtraPhotos.map((extra, idx) => (
                          <div key={idx} className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                            <img src={extra.url} alt={extra.title} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() =>
                                setDashAlbumExtraPhotos((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                              title="Remove queued photo"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {isAdmin && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Admin Album Priority (Display Position)
                  </label>
                  <select
                    value={dashAlbumPriority}
                    onChange={(e) => setDashAlbumPriority(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none font-bold"
                  >
                    {Array.from(
                      { length: editingDashAlbum ? galleryAlbums.length : galleryAlbums.length + 1 },
                      (_, idx) => (
                        <option key={idx} value={idx + 1}>
                          #{idx + 1}{idx === 0 ? ' (Top Priority / First)' : ''}
                        </option>
                      )
                    )}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Journal Story / Note</label>
                <textarea
                  rows={3}
                  value={dashAlbumNote}
                  onChange={(e) => setDashAlbumNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDashAlbumModalOpen(false)}
                  className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl font-bold bg-[#C62828] hover:bg-[#8F1D22] text-white cursor-pointer"
                >
                  {editingDashAlbum ? 'Save Album Details' : 'Create Album'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: GALLERY SUBMISSION PREVIEW & VERIFICATION
      ======================================================== */}
      {galleryPreviewSubmission && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setGalleryPreviewSubmission(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-72 sm:h-80 bg-slate-950 shrink-0">
              <img
                src={galleryPreviewSubmission.image}
                alt={galleryPreviewSubmission.title}
                className="w-full h-full object-contain"
              />
              <button
                type="button"
                onClick={() => setGalleryPreviewSubmission(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 sm:p-6 space-y-3 overflow-y-auto">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md bg-red-50 text-[#C62828] text-[10px] font-black uppercase">
                  {galleryPreviewSubmission.categoryLabel}
                </span>
                <span className="text-xs text-slate-500">
                  {galleryPreviewSubmission.location} &bull; {galleryPreviewSubmission.date}
                </span>
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">
                {galleryPreviewSubmission.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {galleryPreviewSubmission.description}
              </p>
              <p className="text-xs text-slate-500">
                Submitted by <strong>{galleryPreviewSubmission.submittedBy}</strong>
                {galleryPreviewSubmission.submitterEmail
                  ? ` (${galleryPreviewSubmission.submitterEmail})`
                  : ''}
              </p>
              {galleryPreviewSubmission.status === 'pending' && (
                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = galleryPreviewSubmission;
                      setGalleryPreviewSubmission(null);
                      setGalleryRejectTarget(target);
                      setGalleryRejectReason(
                        'Photo could not be verified as a BDS UET Narowal campus moment.'
                      );
                    }}
                    className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      approveGallerySubmission(galleryPreviewSubmission.id);
                      setGalleryPreviewSubmission(null);
                    }}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Approve & Publish Live
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: GALLERY SUBMISSION REJECTION REASON
      ======================================================== */}
      {galleryRejectTarget && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setGalleryRejectTarget(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-100 text-red-600 flex items-center justify-center">
                  <XCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">Reject Gallery Moment</h4>
                  <p className="text-[11px] text-slate-500 line-clamp-1">
                    {galleryRejectTarget.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGalleryRejectTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Rejection Feedback / Reason
              </label>
              <textarea
                rows={3}
                value={galleryRejectReason}
                onChange={(e) => setGalleryRejectReason(e.target.value)}
                placeholder="Explain why this photo is not approved for gallery display..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:ring-2 focus:ring-red-500/20 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setGalleryRejectTarget(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  rejectGallerySubmission(galleryRejectTarget.id, galleryRejectReason);
                  setGalleryRejectTarget(null);
                  setGalleryRejectReason('');
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: GALLERY DELETE CONFIRMATION
      ======================================================== */}
      {dashGalleryDeleteTarget && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDashGalleryDeleteTarget(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-extrabold text-slate-900">Remove From Gallery</h4>
                <p className="text-xs text-slate-500">This action updates the live website.</p>
              </div>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              Are you sure you want to remove <strong>"{dashGalleryDeleteTarget.title}"</strong>?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDashGalleryDeleteTarget(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (dashGalleryDeleteTarget.type === 'grid') {
                    deleteGalleryItem(dashGalleryDeleteTarget.id);
                  } else if (dashGalleryDeleteTarget.type === 'album') {
                    deleteGalleryAlbum(dashGalleryDeleteTarget.id);
                  } else if (dashGalleryDeleteTarget.type === 'album-photo') {
                    deleteAlbumPhoto(
                      dashGalleryDeleteTarget.albumId,
                      dashGalleryDeleteTarget.photoIndex
                    );
                  }
                  setDashGalleryDeleteTarget(null);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: CREATE / EDIT ARTICLE (ADMIN & TEAM DESK)
      ======================================================== */}
      <ArticleEditorModal
        isOpen={articleEditorOpen}
        mode={articleEditorMode}
        article={articleToEdit}
        onClose={() => {
          setArticleEditorOpen(false);
          setArticleToEdit(null);
        }}
      />

      {/* ========================================================
          MODAL: DELETE ARTICLE CONFIRMATION
      ======================================================== */}
      {articleToDelete && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setArticleToDelete(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-extrabold text-slate-900">Delete Educational Guide</h4>
                <p className="text-xs text-slate-500">This removes the article from the live library.</p>
              </div>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              Are you sure you want to delete <strong>"{articleToDelete.title}"</strong>?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setArticleToDelete(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteArticle(articleToDelete.id);
                  setArticleToDelete(null);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer"
              >
                Delete Guide
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: DELETE CONTACT INQUIRY CONFIRMATION
      ======================================================== */}
      {contactMessageToDelete && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setContactMessageToDelete(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-extrabold text-slate-900">Delete Contact Inquiry</h4>
                <p className="text-xs text-slate-500">This permanently removes the inquiry.</p>
              </div>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              Are you sure you want to delete the inquiry from <strong>{contactMessageToDelete.name}</strong> (
              <strong>"{contactMessageToDelete.subject}"</strong>)?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setContactMessageToDelete(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const idToDelete = contactMessageToDelete.id;
                  if (selectedContactMessage?.id === idToDelete) {
                    setSelectedContactMessage(null);
                  }
                  setContactMessageToDelete(null);
                  void deleteContactMessage(idToDelete);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer"
              >
                Delete Inquiry
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
