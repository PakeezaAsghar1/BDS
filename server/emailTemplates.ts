// ==============================================================================
// Centralized Email Templates, Medical PII Sanitizer & Workflow Guardrails
// BDS UET Narowal — Transactional Email Engine
// ==============================================================================

export type EmailCategory = 'team' | 'donor' | 'recipient' | 'admin' | 'system';

export type EmailEventType =
  // A. Team Recruitment Emails (13)
  | 'team.application_submitted'
  | 'team.application_received'
  | 'team.application_approved'
  | 'team.application_rejected'
  | 'team.application_under_review'
  | 'team.additional_info_requested'
  | 'team.invitation_sent'
  | 'team.invitation_accepted'
  | 'team.membership_activated'
  | 'team.membership_suspended'
  | 'team.membership_restored'
  | 'team.membership_revoked'
  | 'team.role_changed'
  // B. Donor Emails (12)
  | 'donor.registration_confirmation'
  | 'donor.email_verification'
  | 'donor.profile_submitted'
  | 'donor.verification_pending'
  | 'donor.approved'
  | 'donor.rejected'
  | 'donor.additional_info_requested'
  | 'donor.profile_updated'
  | 'donor.status_changed'
  | 'donor.suspended_or_reactivated'
  | 'donor.donation_recorded'
  | 'donor.donation_history_updated'
  // C. Recipient Emails (10)
  | 'recipient.account_registered'
  | 'recipient.email_verification'
  | 'recipient.request_submitted'
  | 'recipient.request_approved'
  | 'recipient.request_rejected'
  | 'recipient.request_matched'
  | 'recipient.donor_response_received'
  | 'recipient.request_status_changed'
  | 'recipient.request_fulfilled'
  | 'recipient.request_cancelled'
  // D. Admin Emails (7)
  | 'admin.new_team_application'
  | 'admin.new_donor_application'
  | 'admin.new_recipient_request'
  | 'admin.new_urgent_blood_request'
  | 'admin.new_team_member'
  | 'admin.security_alert'
  | 'admin.activity_notification'
  // E. General System & Community Emails (12)
  | 'system.password_reset'
  | 'system.account_security_notification'
  | 'system.login_security_alert'
  | 'system.email_change_confirmation'
  | 'system.important_announcement'
  | 'system.event_registration_confirmation'
  | 'system.event_reminder'
  | 'system.event_rescheduled_or_cancelled'
  | 'system.contact_form_confirmation'
  | 'system.volunteer_decision'
  | 'system.article_decision'
  | 'system.transactional_notification';

export interface EmailTemplateDefinition {
  category: EmailCategory;
  isEssential: boolean;
  preferenceKey:
    | 'essential_security_enabled'
    | 'status_updates_enabled'
    | 'event_reminders_enabled'
    | 'announcements_enabled'
    | 'admin_digests_enabled';
  defaultSubject: string;
  headline: string;
  ctaLabel: string;
  ctaPath: string;
}

const FORBIDDEN_MEDICAL_KEYS = new Set([
  'hasdiseases',
  'has_diseases',
  'diseasedetails',
  'disease_details',
  'casedescription',
  'case_description',
  'medicalhistory',
  'medical_history',
  'medicalnotes',
  'medical_notes',
  'diagnosis',
  'symptoms',
  'cnic',
  'authorcnicorroll',
  'hemoglobin',
  'hiv',
  'hepatitis',
]);

export function sanitizeEmailPayload(raw: Record<string, any> | undefined | null): Record<string, any> {
  if (!raw || typeof raw !== 'object') return {};
  const cleaned: Record<string, any> = {};
  for (const [key, value] of Object.entries(raw)) {
    const normalized = key.toLowerCase().trim();
    if (FORBIDDEN_MEDICAL_KEYS.has(normalized)) {
      continue; // Never leak medical or CNIC sensitive data in emails
    }
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      cleaned[key] = sanitizeEmailPayload(value);
    } else if (typeof value === 'string') {
      // Strip inline clinical/CNIC strings if accidentally injected
      cleaned[key] = value
        .replace(/\b\d{5}-\d{7}-\d\b/g, '[REDACTED]')
        .trim();
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const EMAIL_EVENT_CATALOG: Record<EmailEventType, EmailTemplateDefinition> = {
  // A. Team Recruitment (13)
  'team.application_submitted': {
    category: 'team',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Team Application Submitted',
    headline: 'Team Application Successfully Submitted',
    ctaLabel: 'Check Application Status',
    ctaPath: '/?page=login',
  },
  'team.application_received': {
    category: 'team',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Team Application Received Confirmation',
    headline: 'Team Application Received by Executive Council',
    ctaLabel: 'Visit BDS Portal',
    ctaPath: '/',
  },
  'team.application_approved': {
    category: 'team',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Team Application Approved & Coordinator ID Issued',
    headline: 'Team Application Approved',
    ctaLabel: 'Sign In to Team Portal',
    ctaPath: '/?page=login',
  },
  'team.application_rejected': {
    category: 'team',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Team Application Status Update',
    headline: 'Team Application Decision Update',
    ctaLabel: 'Contact BDS Council',
    ctaPath: '/?page=contact',
  },
  'team.application_under_review': {
    category: 'team',
    isEssential: false,
    preferenceKey: 'status_updates_enabled',
    defaultSubject: 'BDS UET Narowal — Team Application Under Review',
    headline: 'Your Team Application Is Under Review',
    ctaLabel: 'View Portal',
    ctaPath: '/?page=login',
  },
  'team.additional_info_requested': {
    category: 'team',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Additional Information Requested for Team Application',
    headline: 'Additional Information Required',
    ctaLabel: 'Respond to Council',
    ctaPath: '/?page=contact',
  },
  'team.invitation_sent': {
    category: 'team',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Official Team Coordinator Invitation',
    headline: 'You Are Invited to Join the BDS Coordination Team',
    ctaLabel: 'Accept Team Invitation',
    ctaPath: '/?page=login',
  },
  'team.invitation_accepted': {
    category: 'team',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Team Invitation Accepted',
    headline: 'Team Invitation Confirmed',
    ctaLabel: 'Open Team Portal',
    ctaPath: '/?page=team-dashboard',
  },
  'team.membership_activated': {
    category: 'team',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Team Membership Activated',
    headline: 'Team Membership Activated',
    ctaLabel: 'Open Team Dashboard',
    ctaPath: '/?page=team-dashboard',
  },
  'team.membership_suspended': {
    category: 'team',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Team Membership Temporarily Suspended',
    headline: 'Team Membership Suspended',
    ctaLabel: 'Contact Administration',
    ctaPath: '/?page=contact',
  },
  'team.membership_restored': {
    category: 'team',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Team Membership Restored',
    headline: 'Team Membership Reactivated',
    ctaLabel: 'Sign In to Team Portal',
    ctaPath: '/?page=login',
  },
  'team.membership_revoked': {
    category: 'team',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Team Membership Revoked',
    headline: 'Team Membership Revoked',
    ctaLabel: 'Contact BDS Executive Council',
    ctaPath: '/?page=contact',
  },
  'team.role_changed': {
    category: 'team',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Team Role & Designation Updated',
    headline: 'Team Role Assignment Updated',
    ctaLabel: 'Open Portal',
    ctaPath: '/?page=login',
  },

  // B. Donor Emails (12)
  'donor.registration_confirmation': {
    category: 'donor',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Donor Account Registration Confirmation',
    headline: 'Welcome to Blood Donors Society UET Narowal',
    ctaLabel: 'Open Donor Portal',
    ctaPath: '/?page=donor-dashboard',
  },
  'donor.email_verification': {
    category: 'donor',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Verify Your Donor Email Address',
    headline: 'Confirm Your Email Address',
    ctaLabel: 'Verify Email',
    ctaPath: '/?page=login',
  },
  'donor.profile_submitted': {
    category: 'donor',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Donor Profile Submitted for Screening',
    headline: 'Donor Profile Submitted',
    ctaLabel: 'View Donor Status',
    ctaPath: '/?page=donor-dashboard',
  },
  'donor.verification_pending': {
    category: 'donor',
    isEssential: false,
    preferenceKey: 'status_updates_enabled',
    defaultSubject: 'BDS UET Narowal — Donor Verification Pending Review',
    headline: 'Donor Verification Pending',
    ctaLabel: 'Check Donor Portal',
    ctaPath: '/?page=donor-dashboard',
  },
  'donor.approved': {
    category: 'donor',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Donor Profile Approved & Unique Donor ID Issued',
    headline: 'Donor Profile Approved & Verified',
    ctaLabel: 'Open Verified Donor Card',
    ctaPath: '/?page=donor-dashboard',
  },
  'donor.rejected': {
    category: 'donor',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Donor Verification Status Update',
    headline: 'Donor Application Status Update',
    ctaLabel: 'Contact BDS Clinical Desk',
    ctaPath: '/?page=contact',
  },
  'donor.additional_info_requested': {
    category: 'donor',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Additional Information Requested for Donor Verification',
    headline: 'Additional Donor Verification Details Needed',
    ctaLabel: 'Update Profile',
    ctaPath: '/?page=donor-dashboard',
  },
  'donor.profile_updated': {
    category: 'donor',
    isEssential: false,
    preferenceKey: 'status_updates_enabled',
    defaultSubject: 'BDS UET Narowal — Donor Profile Updated',
    headline: 'Your Donor Profile Was Updated',
    ctaLabel: 'Review Donor Profile',
    ctaPath: '/?page=donor-dashboard',
  },
  'donor.status_changed': {
    category: 'donor',
    isEssential: false,
    preferenceKey: 'status_updates_enabled',
    defaultSubject: 'BDS UET Narowal — Donor Availability Status Changed',
    headline: 'Donor Status Updated',
    ctaLabel: 'Manage Availability',
    ctaPath: '/?page=donor-dashboard',
  },
  'donor.suspended_or_reactivated': {
    category: 'donor',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Donor Account Status Notification',
    headline: 'Donor Account Status Changed',
    ctaLabel: 'Open Donor Portal',
    ctaPath: '/?page=donor-dashboard',
  },
  'donor.donation_recorded': {
    category: 'donor',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Blood Donation Successfully Recorded',
    headline: 'Thank You — Donation Successfully Recorded',
    ctaLabel: 'View Donation History',
    ctaPath: '/?page=donor-dashboard',
  },
  'donor.donation_history_updated': {
    category: 'donor',
    isEssential: false,
    preferenceKey: 'status_updates_enabled',
    defaultSubject: 'BDS UET Narowal — Donation History & Certificate Updated',
    headline: 'Donation History Updated',
    ctaLabel: 'View Verified History',
    ctaPath: '/?page=donor-dashboard',
  },

  // C. Recipient Emails (10)
  'recipient.account_registered': {
    category: 'recipient',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Recipient Account Registration Confirmed',
    headline: 'Recipient Account Registered',
    ctaLabel: 'Open Requester Portal',
    ctaPath: '/?page=requester-dashboard',
  },
  'recipient.email_verification': {
    category: 'recipient',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Verify Your Recipient Account Email',
    headline: 'Verify Your Email Address',
    ctaLabel: 'Sign In to Portal',
    ctaPath: '/?page=login',
  },
  'recipient.request_submitted': {
    category: 'recipient',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Blood Request Submitted Successfully',
    headline: 'Blood Request Logged & Under Coordination',
    ctaLabel: 'Track Blood Request',
    ctaPath: '/?page=requester-dashboard',
  },
  'recipient.request_approved': {
    category: 'recipient',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Blood Request Approved for Donor Dispatch',
    headline: 'Blood Request Approved for Dispatch',
    ctaLabel: 'Track Donor Matching',
    ctaPath: '/?page=requester-dashboard',
  },
  'recipient.request_rejected': {
    category: 'recipient',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Blood Request Status Update',
    headline: 'Blood Request Could Not Proceed',
    ctaLabel: 'Contact Emergency Desk',
    ctaPath: '/?page=contact',
  },
  'recipient.request_matched': {
    category: 'recipient',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Compatible Donor Matched for Your Request',
    headline: 'Compatible Blood Donor Matched',
    ctaLabel: 'View Request Status',
    ctaPath: '/?page=requester-dashboard',
  },
  'recipient.donor_response_received': {
    category: 'recipient',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Donor Response Received for Blood Request',
    headline: 'Donor Response Confirmed',
    ctaLabel: 'Open Requester Portal',
    ctaPath: '/?page=requester-dashboard',
  },
  'recipient.request_status_changed': {
    category: 'recipient',
    isEssential: false,
    preferenceKey: 'status_updates_enabled',
    defaultSubject: 'BDS UET Narowal — Blood Request Status Updated',
    headline: 'Blood Request Progress Update',
    ctaLabel: 'Track Request',
    ctaPath: '/?page=requester-dashboard',
  },
  'recipient.request_fulfilled': {
    category: 'recipient',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Blood Request Fulfilled',
    headline: 'Blood Request Successfully Fulfilled',
    ctaLabel: 'View Case Summary',
    ctaPath: '/?page=requester-dashboard',
  },
  'recipient.request_cancelled': {
    category: 'recipient',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Blood Request Cancelled',
    headline: 'Blood Request Cancelled',
    ctaLabel: 'Submit New Request',
    ctaPath: '/?page=request',
  },

  // D. Admin Emails (7)
  'admin.new_team_application': {
    category: 'admin',
    isEssential: false,
    preferenceKey: 'admin_digests_enabled',
    defaultSubject: '[BDS Admin] New Team Member Application Pending Verification',
    headline: 'New Team Application Awaiting Admin Review',
    ctaLabel: 'Review Team Applicants',
    ctaPath: '/?page=admin',
  },
  'admin.new_donor_application': {
    category: 'admin',
    isEssential: false,
    preferenceKey: 'admin_digests_enabled',
    defaultSubject: '[BDS Admin] New Donor Profile Submitted for Verification',
    headline: 'New Voluntary Donor Application',
    ctaLabel: 'Open Donor Verification Queue',
    ctaPath: '/?page=admin',
  },
  'admin.new_recipient_request': {
    category: 'admin',
    isEssential: false,
    preferenceKey: 'admin_digests_enabled',
    defaultSubject: '[BDS Admin] New Blood Request Logged',
    headline: 'New Blood Request Requires Coordination',
    ctaLabel: 'Open Requests Desk',
    ctaPath: '/?page=admin',
  },
  'admin.new_urgent_blood_request': {
    category: 'admin',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: '[BDS URGENT ALERT] Critical Blood Request Submitted',
    headline: 'Critical Emergency Blood Request Logged',
    ctaLabel: 'Open Emergency Dispatch',
    ctaPath: '/?page=admin',
  },
  'admin.new_team_member': {
    category: 'admin',
    isEssential: false,
    preferenceKey: 'admin_digests_enabled',
    defaultSubject: '[BDS Admin] New Team Member / Coordinator Activated',
    headline: 'New Verified Team Coordinator Joined',
    ctaLabel: 'View Team Directory',
    ctaPath: '/?page=admin',
  },
  'admin.security_alert': {
    category: 'admin',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: '[BDS SECURITY ALERT] Unauthorized or Suspicious Action Blocked',
    headline: 'Executive Security Alert',
    ctaLabel: 'Inspect Audit Log',
    ctaPath: '/?page=admin',
  },
  'admin.activity_notification': {
    category: 'admin',
    isEssential: false,
    preferenceKey: 'admin_digests_enabled',
    defaultSubject: '[BDS Admin] Administrative Activity Notification',
    headline: 'Administrative Action Recorded',
    ctaLabel: 'Open Admin Console',
    ctaPath: '/?page=admin',
  },

  // E. General System & Community Emails (12)
  'system.password_reset': {
    category: 'system',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Password Reset & Account Recovery',
    headline: 'Password Reset Confirmation',
    ctaLabel: 'Sign In to BDS',
    ctaPath: '/?page=login',
  },
  'system.account_security_notification': {
    category: 'system',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Important Account Security Notice',
    headline: 'Account Security Notification',
    ctaLabel: 'Review Account Security',
    ctaPath: '/?page=login',
  },
  'system.login_security_alert': {
    category: 'system',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — New Portal Sign-In Security Alert',
    headline: 'New Account Sign-In Detected',
    ctaLabel: 'Verify Your Activity',
    ctaPath: '/?page=login',
  },
  'system.email_change_confirmation': {
    category: 'system',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Confirm Email Address Change',
    headline: 'Email Address Change Notification',
    ctaLabel: 'Open Account Settings',
    ctaPath: '/?page=login',
  },
  'system.important_announcement': {
    category: 'system',
    isEssential: false,
    preferenceKey: 'announcements_enabled',
    defaultSubject: 'BDS UET Narowal — Important Community Announcement',
    headline: 'Official BDS Society Announcement',
    ctaLabel: 'View Announcements',
    ctaPath: '/',
  },
  'system.event_registration_confirmation': {
    category: 'system',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Blood Drive Slot Registration Confirmed',
    headline: 'Campus Blood Drive Slot Confirmed',
    ctaLabel: 'View Events Schedule',
    ctaPath: '/?page=campaigns',
  },
  'system.event_reminder': {
    category: 'system',
    isEssential: false,
    preferenceKey: 'event_reminders_enabled',
    defaultSubject: 'BDS UET Narowal — Reminder: Upcoming Blood Donation Drive',
    headline: 'Upcoming Campus Blood Drive Reminder',
    ctaLabel: 'View Event Venue & Slots',
    ctaPath: '/?page=campaigns',
  },
  'system.event_rescheduled_or_cancelled': {
    category: 'system',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Important Event Schedule Update',
    headline: 'Blood Drive Schedule Update',
    ctaLabel: 'View Updated Schedule',
    ctaPath: '/?page=campaigns',
  },
  'system.contact_form_confirmation': {
    category: 'system',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — We Received Your Inquiry',
    headline: 'Contact Inquiry Confirmation',
    ctaLabel: 'Visit BDS Website',
    ctaPath: '/',
  },
  'system.volunteer_decision': {
    category: 'system',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Volunteer Application Decision Update',
    headline: 'Volunteer Application Status Update',
    ctaLabel: 'Explore Volunteer Portal',
    ctaPath: '/?page=volunteers',
  },
  'system.article_decision': {
    category: 'system',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Editorial Guide Submission Update',
    headline: 'Educational Guide Review Decision',
    ctaLabel: 'View Blood Literacy Guides',
    ctaPath: '/?page=guide',
  },
  'system.transactional_notification': {
    category: 'system',
    isEssential: true,
    preferenceKey: 'essential_security_enabled',
    defaultSubject: 'BDS UET Narowal — Account Notification',
    headline: 'BDS Official Notification',
    ctaLabel: 'Open BDS Portal',
    ctaPath: '/',
  },
};

export interface RenderedEmailTemplate {
  subject: string;
  html: string;
  text: string;
  category: EmailCategory;
  isEssential: boolean;
  preferenceKey: EmailTemplateDefinition['preferenceKey'];
}

export function validateEmailWorkflowGuard(
  eventType: EmailEventType,
  rawPayload: Record<string, any>
): void {
  const payload = rawPayload || {};
  if (
    eventType === 'team.application_approved' &&
    ['Rejected', 'Unverified'].includes(String(payload.applicationStatus || ''))
  ) {
    throw new Error('Workflow guard blocked sending approval email for a rejected or unverified application.');
  }
  if (
    eventType === 'team.invitation_sent' &&
    String(payload.applicationStatus || '') !== 'Verified'
  ) {
    throw new Error('Workflow guard blocked sending team invitation to an unapproved applicant.');
  }
}

export function renderBdsEmailTemplate(
  eventType: EmailEventType,
  rawPayload: Record<string, any> = {},
  appBaseUrl = 'https://bdsuet.org'
): RenderedEmailTemplate {
  validateEmailWorkflowGuard(eventType, rawPayload);

  const def = EMAIL_EVENT_CATALOG[eventType] || EMAIL_EVENT_CATALOG['system.transactional_notification'];
  const payload = sanitizeEmailPayload(rawPayload);

  const recipientName = String(payload.recipientName || payload.name || 'BDS Member');
  const applicationOrRequestId = String(
    payload.membershipId ||
      payload.donorId ||
      payload.requestId ||
      payload.applicationId ||
      payload.registrationCode ||
      payload.issuedId ||
      ''
  );
  const idLabel = String(
    payload.idLabel ||
      (payload.membershipId
        ? 'Membership / Coordinator ID'
        : payload.donorId
        ? 'Unique Donor ID'
        : payload.requestId
        ? 'Request Tracking Code'
        : payload.registrationCode
        ? 'Registration Code'
        : payload.applicationId
        ? 'Application Reference ID'
        : 'Reference ID')
  );

  const subject = String(
    payload.customSubject ||
      (applicationOrRequestId
        ? `${def.defaultSubject} (${applicationOrRequestId})`
        : def.defaultSubject)
  );

  const headline = String(payload.statusTitle || def.headline);
  const roleLabel = String(payload.roleLabel || '');
  const reviewerName = String(payload.reviewerName || payload.reviewer || '');
  const notes = String(payload.notes || payload.remarks || '');
  const customMessage = String(
    payload.message ||
      buildDefaultMessageForEvent(eventType, recipientName, payload)
  );

  const ctaUrl = `${appBaseUrl.replace(/\/$/, '')}${payload.ctaPath || def.ctaPath}`;
  const ctaLabel = String(payload.ctaLabel || def.ctaLabel);

  const metaRows: Array<{ label: string; value: string }> = [];
  if (payload.applicationId) metaRows.push({ label: 'Application ID', value: String(payload.applicationId) });
  if (payload.membershipId) metaRows.push({ label: 'Membership / Coordinator ID', value: String(payload.membershipId) });
  if (payload.donorId) metaRows.push({ label: 'Unique Donor ID', value: String(payload.donorId) });
  if (payload.requestId) metaRows.push({ label: 'Request Reference', value: String(payload.requestId) });
  if (payload.bloodGroup) metaRows.push({ label: 'Blood Group', value: String(payload.bloodGroup) });
  if (payload.hospitalName) metaRows.push({ label: 'Hospital / Venue', value: String(payload.hospitalName) });
  if (payload.eventTitle) metaRows.push({ label: 'Event / Drive', value: String(payload.eventTitle) });
  if (payload.eventDate) metaRows.push({ label: 'Schedule Date', value: String(payload.eventDate) });
  if (payload.newRole) metaRows.push({ label: 'Updated Role', value: String(payload.newRole) });
  if (payload.status) metaRows.push({ label: 'Current Status', value: String(payload.status) });

  const safeName = escapeHtml(recipientName);
  const safeRole = roleLabel ? ` (${escapeHtml(roleLabel)})` : '';
  const safeHeadline = escapeHtml(headline);
  const safeMsg = escapeHtml(customMessage);
  const safeIdValue = escapeHtml(applicationOrRequestId);
  const safeIdLabel = escapeHtml(idLabel);
  const safeReviewer = escapeHtml(reviewerName);
  const safeNotes = escapeHtml(notes);

  const metaHtml = metaRows.length
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0; border-collapse:collapse; border:1px solid #e2e8f0; border-radius:10px; overflow:hidden;">
        ${metaRows
          .map(
            (row, idx) => `<tr style="background:${idx % 2 === 0 ? '#f8fafc' : '#ffffff'};">
              <td style="padding:10px 14px; font-size:12px; font-weight:700; color:#475569; border-bottom:1px solid #e2e8f0; width:42%;">${escapeHtml(row.label)}</td>
              <td style="padding:10px 14px; font-size:13px; font-weight:700; color:#0f172a; border-bottom:1px solid #e2e8f0;">${escapeHtml(row.value)}</td>
            </tr>`
          )
          .join('')}
      </table>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0; padding:0; background-color:#f8fafc; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc; padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px; background-color:#ffffff; border:1px solid #e2e8f0; border-radius:16px; overflow:hidden; box-shadow:0 4px 18px rgba(15,23,42,0.06);">
          <tr>
            <td style="background-color:#c62828; background:linear-gradient(135deg, #9e161c 0%, #c62828 100%); padding:22px 28px; color:#ffffff;">
              <div style="font-size:11px; font-weight:800; letter-spacing:1.2px; text-transform:uppercase; color:#fecaca;">
                Blood Donors Society (BDS) &bull; UET Narowal
              </div>
              <h1 style="margin:8px 0 0; font-size:20px; font-weight:800; line-height:1.3; color:#ffffff;">
                ${safeHeadline}
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px; font-size:14px; line-height:1.65; color:#334155;">
              <p style="margin:0 0 14px;">Dear <strong style="color:#0f172a;">${safeName}</strong>${safeRole},</p>
              <p style="margin:0 0 16px;">${safeMsg}</p>

              ${
                safeIdValue
                  ? `<div style="margin:18px 0; padding:14px 18px; background-color:#fef2f2; border:1px solid #fecaca; border-left:4px solid #c62828; border-radius:10px;">
                      <div style="font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:0.6px; color:#991b1b;">${safeIdLabel}</div>
                      <div style="margin-top:4px; font-family:ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size:20px; font-weight:900; color:#b4232c;">${safeIdValue}</div>
                    </div>`
                  : ''
              }

              ${metaHtml}

              ${safeReviewer ? `<p style="margin:10px 0 4px; font-size:12px; color:#475569;"><strong>Processed / Verified By:</strong> ${safeReviewer}</p>` : ''}
              ${safeNotes ? `<p style="margin:4px 0 16px; font-size:12px; color:#475569;"><strong>Remarks:</strong> ${safeNotes}</p>` : ''}

              <div style="margin:24px 0 8px;">
                <a href="${escapeHtml(ctaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block; background-color:#c62828; color:#ffffff; font-size:13px; font-weight:800; text-decoration:none; padding:12px 22px; border-radius:10px;">
                  ${escapeHtml(ctaLabel)}
                </a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px; background-color:#f8fafc; border-top:1px solid #e2e8f0; font-size:12px; color:#64748b; line-height:1.5;">
              <strong style="color:#334155;">Blood Donors Society (BDS) &mdash; University of Engineering &amp; Technology, Narowal Campus</strong><br />
              24/7 Emergency Coordination Desk: +92 312 9901842 &bull; Official Email: bdssuet@gmail.com<br />
              <span style="font-size:11px; color:#94a3b8;">This transactional email contains no private medical records. Security and decision notices remain enabled to protect your account.</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `Blood Donors Society (BDS) — UET Narowal`,
    `${headline}`,
    ``,
    `Dear ${recipientName},`,
    ``,
    customMessage,
    applicationOrRequestId ? `\n${idLabel}: ${applicationOrRequestId}` : '',
    ...metaRows.map((r) => `${r.label}: ${r.value}`),
    reviewerName ? `Processed By: ${reviewerName}` : '',
    notes ? `Remarks: ${notes}` : '',
    ``,
    `${ctaLabel}: ${ctaUrl}`,
    ``,
    `— Blood Donors Society, UET Narowal (bdssuet@gmail.com)`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject,
    html,
    text,
    category: def.category,
    isEssential: def.isEssential,
    preferenceKey: def.preferenceKey,
  };
}

function buildDefaultMessageForEvent(
  eventType: EmailEventType,
  recipientName: string,
  payload: Record<string, any>
): string {
  switch (eventType) {
    case 'team.application_submitted':
    case 'team.application_received':
      return `Thank you for applying to serve with the BDS UET Narowal coordination team. Your application has been recorded and queued for Executive Council review.`;
    case 'team.application_approved':
      return `Congratulations! Your BDS Team Member application has been approved. Use your registered credentials and assigned Coordinator ID below to access the Team Portal.`;
    case 'team.application_rejected':
      return `Thank you for your interest in serving with BDS UET Narowal. After review by the Executive Council, your team application could not be approved at this time.`;
    case 'team.application_under_review':
      return `Your BDS Team Member application is currently under active review by an authorized Executive Council administrator.`;
    case 'team.additional_info_requested':
      return `The BDS Executive Council requires additional verification details to continue processing your team application.`;
    case 'team.invitation_sent':
      return `Following your team approval, you are officially invited to activate your BDS Coordination Portal access.`;
    case 'team.invitation_accepted':
      return `Thank you for accepting your BDS Team Coordinator invitation. Your portal credentials are now ready.`;
    case 'team.membership_activated':
      return `Your BDS Team Membership is active and ready for emergency blood coordination.`;
    case 'team.membership_suspended':
      return `Your BDS Team Portal membership has been temporarily suspended by Executive Administration.`;
    case 'team.membership_restored':
      return `Your BDS Team Portal membership has been restored to Active status.`;
    case 'team.membership_revoked':
      return `Your BDS Team Membership and portal access have been revoked by Executive Administration.`;
    case 'team.role_changed':
      return `Your official BDS Team role/designation has been updated${payload.newRole ? ` to ${payload.newRole}` : ''}.`;
    case 'donor.registration_confirmation':
      return `Your BDS Donor account has been created successfully. Thank you for stepping forward to help save lives at UET Narowal and across District Narowal.`;
    case 'donor.email_verification':
      return `Please confirm your donor email address to keep your verified account active for blood coordination updates.`;
    case 'donor.profile_submitted':
      return `Your voluntary blood donor registration profile has been submitted for administrative and clinical verification.`;
    case 'donor.verification_pending':
      return `Your donor profile is currently pending verification by the BDS team.`;
    case 'donor.approved':
      return `Your voluntary blood donor profile has been verified and approved! Keep your Unique Donor ID below safe for donor portal sign-in and emergency dispatch.`;
    case 'donor.rejected':
      return `Your voluntary donor profile could not be granted active verified status at this time. Contact the BDS committee if you need a follow-up review.`;
    case 'donor.additional_info_requested':
      return `Please provide additional confirmation details so our team can complete your donor verification.`;
    case 'donor.profile_updated':
      return `Your BDS donor registry contact details have been updated.`;
    case 'donor.status_changed':
      return `Your donor availability status has been updated${payload.status ? ` to "${payload.status}"` : ''}.`;
    case 'donor.suspended_or_reactivated':
      return `Your donor account status has been updated${payload.status ? ` to "${payload.status}"` : ''}.`;
    case 'donor.donation_recorded':
      return `Your life-saving blood donation has been recorded in the BDS UET Narowal registry. Thank you for your service.`;
    case 'donor.donation_history_updated':
      return `Your verified blood donation history and certificate ledger have been updated.`;
    case 'recipient.account_registered':
      return `Your recipient/requester account has been registered on BDS UET Narowal.`;
    case 'recipient.email_verification':
      return `Please confirm your email address for recipient request notifications.`;
    case 'recipient.request_submitted':
      return `Your blood request${payload.requestId ? ` (${payload.requestId})` : ''} has been submitted and assigned to the BDS Emergency Coordination Desk.`;
    case 'recipient.request_approved':
      return `Your blood request has been verified and approved for active donor outreach.`;
    case 'recipient.request_rejected':
      return `Your blood request could not be processed at this time. Please contact our 24/7 hotline for immediate assistance.`;
    case 'recipient.request_matched':
      return `A compatible voluntary donor has been matched for your blood request.`;
    case 'recipient.donor_response_received':
      return `A matched BDS donor has responded regarding availability for your blood request.`;
    case 'recipient.request_status_changed':
      return `Your blood request status has been updated${payload.status ? ` to "${payload.status}"` : ''}.`;
    case 'recipient.request_fulfilled':
      return `Your blood request has been marked as fulfilled. We wish the patient a swift and complete recovery.`;
    case 'recipient.request_cancelled':
      return `Your blood request has been cancelled as requested or updated by a coordinator.`;
    case 'admin.new_team_application':
      return `A new Team Member application was submitted and requires Executive Admin review.`;
    case 'admin.new_donor_application':
      return `A new voluntary blood donor application is awaiting verification in the Admin Console.`;
    case 'admin.new_recipient_request':
      return `A new blood request has been submitted and requires coordinator assignment.`;
    case 'admin.new_urgent_blood_request':
      return `URGENT: A critical/urgent blood request has been logged and requires immediate donor dispatch.`;
    case 'admin.new_team_member':
      return `A new Team Coordinator account has been activated in the BDS portal.`;
    case 'admin.security_alert':
      return `Security safeguard triggered: An unauthorized, duplicate, or invalid administrative action was automatically blocked and logged.`;
    case 'admin.activity_notification':
      return `An important administrative action was recorded in the immutable BDS audit log.`;
    case 'system.password_reset':
      return `A password reset action was initiated for your BDS UET Narowal account.`;
    case 'system.account_security_notification':
      return `This is an important security notification regarding your BDS account credentials or access status.`;
    case 'system.login_security_alert':
      return `A sign-in to your BDS UET Narowal account was recorded.`;
    case 'system.email_change_confirmation':
      return `Your BDS account email address update request is recorded. If you did not authorize this change, contact Administration immediately.`;
    case 'system.important_announcement':
      return `An official announcement has been published by Blood Donors Society (BDS), UET Narowal.`;
    case 'system.event_registration_confirmation':
      return `Your slot registration for our campus blood donation drive is confirmed.`;
    case 'system.event_reminder':
      return `Reminder: You are registered for an upcoming BDS UET Narowal blood donation drive.`;
    case 'system.event_rescheduled_or_cancelled':
      return `Please note an important schedule change or update for our campus blood donation drive.`;
    case 'system.contact_form_confirmation':
      return `Thank you for contacting Blood Donors Society (BDS), UET Narowal. Our coordination desk has received your inquiry and will respond shortly.`;
    case 'system.volunteer_decision':
      return `Your volunteer application status with BDS UET Narowal has been updated${payload.status ? ` to "${payload.status}"` : ''}.`;
    case 'system.article_decision':
      return `Your community educational guide submission has been reviewed by the BDS editorial board.`;
    default:
      return `Hello ${recipientName}, this is an official notification from Blood Donors Society (BDS), UET Narowal.`;
  }
}
