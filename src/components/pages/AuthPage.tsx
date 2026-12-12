import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { BloodGroup, DonorAffiliation, UserRole } from '../../types';
import { INITIAL_USERS } from '../../data/mockData';
import {
  LogIn,
  UserPlus,
  ArrowLeft,
  ArrowRight,
  ChevronUp,
  Droplet,
  HeartHandshake,
  Shield,
  Users,
  CheckCircle2,
  Mail,
  Lock,
  Phone,
  Building2,
  GraduationCap,
  Eye,
  EyeOff,
  Sparkles,
  X,
  KeyRound,
  AlertCircle,
  Heart,
  MapPin,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import bdsLogoImg from '../../assets/images/bds_logo.webp';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
  initialRole?: 'donor' | 'team' | 'admin';
  onScreenChange?: (screen: 1 | 2) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode = 'login',
  initialRole = 'donor',
  onScreenChange,
}) => {
  const {
    switchUserRole,
    navigate,
    addDonor,
    showToast,
    loginWithSupabase,
    registerWithSupabase,
    requestPasswordReset,
    completePasswordReset,
  } = useApp();
  const [isSubmitting, setIsSubmitting] = useState(false);


  // Active Screen: 1 = Welcome Panel, 2 = Login & Registration Panel
  const [activeScreen, setActiveScreen] = useState<1 | 2>(1);
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [selectedRole, setSelectedRole] = useState<'donor' | 'team' | 'admin'>(initialRole);

  // Notify parent of active screen
  useEffect(() => {
    onScreenChange?.(activeScreen);
  }, [activeScreen, onScreenChange]);

  // 10-second auto-swap: automatically transition to Screen 2 if user doesn't manually swap
  useEffect(() => {
    if (activeScreen !== 1) return;
    const timer = setTimeout(() => {
      setActiveScreen(2);
    }, 10000);
    return () => clearTimeout(timer);
  }, [activeScreen]);

  // Password visibility toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Forgot password modal state
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<'request' | 'verify'>('request');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  // Form states for login
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('password123');
  const [loginSpecialId, setLoginSpecialId] = useState(
    initialRole === 'admin' ? 'BDS-A-0001' : initialRole === 'team' ? 'BDS-T-0001' : ''
  );
  const [loginDonorId, setLoginDonorId] = useState('BDS-D-0001');
  const [loginError, setLoginError] = useState('');

  // Form states for register
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regBloodGroup, setRegBloodGroup] = useState<BloodGroup>('O+');
  const [regDepartment, setRegDepartment] = useState('Computer Science');
  const [regBatch, setRegBatch] = useState('2022-2026');
  const [regCampus, setRegCampus] = useState('UET Narowal Campus');
  const [regEmergencyAvailable, setRegEmergencyAvailable] = useState(true);
  const [donorRegStep, setDonorRegStep] = useState<1 | 2>(1);
  const [regAffiliation, setRegAffiliation] = useState<DonorAffiliation>('Student');
  const [regOccupation, setRegOccupation] = useState('');
  const [regArea, setRegArea] = useState('');
  const [regAge, setRegAge] = useState<number>(21);
  const [regGender, setRegGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [regHasDiseases, setRegHasDiseases] = useState(false);
  const [regDiseaseDetails, setRegDiseaseDetails] = useState('');
  const [regHasDonatedBefore, setRegHasDonatedBefore] = useState(false);
  const [regDonationCount, setRegDonationCount] = useState<number>(1);
  const [regLastDonationDate, setRegLastDonationDate] = useState('');
  const [regIsPublic, setRegIsPublic] = useState(true);
  const [regConsentContact, setRegConsentContact] = useState(false);
  const [regConsentPrivacy, setRegConsentPrivacy] = useState(false);
  const [regError, setRegError] = useState('');
  const [teamPendingConfirmation, setTeamPendingConfirmation] = useState<{
    name: string;
    email: string;
  } | null>(null);

  // Sync mode when route changes
  useEffect(() => {
    setMode(initialMode);
    setActiveScreen(1);
  }, [initialMode]);

  // Touch Swipe Gesture Detection for Mobile
  const touchStartY = useRef<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartTime = useRef<number>(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement;
    // Do not trigger swipe when interacting with form inputs, buttons, or scrollables
    if (target.closest('input, select, textarea, button, [contenteditable="true"]')) {
      return;
    }
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    touchStartTime.current = Date.now();
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const target = e.target as HTMLElement;
    if (target.closest('input, select, textarea, button')) {
      touchStartX.current = null;
      touchStartY.current = null;
      return;
    }

    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    const deltaY = e.changedTouches[0].clientY - touchStartY.current;
    const isVertical = Math.abs(deltaY) > Math.abs(deltaX);

    // Vertical gestures (swipe up on Screen 1 -> Screen 2, swipe down on Screen 2 -> Screen 1)
    if (isVertical) {
      if (activeScreen === 1 && deltaY < -40) {
        setActiveScreen(2);
      } else if (activeScreen === 2 && deltaY > 40) {
        const scrollArea = document.getElementById('auth-card-scroll-area');
        if (!scrollArea || scrollArea.scrollTop <= 15) {
          setActiveScreen(1);
        }
      }
    } else {
      // Horizontal gestures
      if (activeScreen === 1 && deltaX < -40) {
        setActiveScreen(2);
      } else if (activeScreen === 2 && deltaX > 40) {
        setActiveScreen(1);
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
  };

  // Keyboard navigation support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (forgotModalOpen) {
          setForgotModalOpen(false);
        } else if (activeScreen === 2) {
          setActiveScreen(1);
        }
      } else if (e.key === 'ArrowRight' && activeScreen === 1) {
        setActiveScreen(2);
      } else if (e.key === 'ArrowLeft' && activeScreen === 2) {
        // Only if not typing in an input
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag !== 'input' && tag !== 'textarea') {
          setActiveScreen(1);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeScreen, forgotModalOpen]);

  const roleDefinitions = [
    {
      id: 'donor' as const,
      label: 'Donor',
      title: 'Blood Donor',
      badge: 'Community Hero',
      description: 'Manage donation availability, digital donor card, and emergency dispatches.',
      icon: HeartHandshake,
      color: 'from-rose-500 to-red-600',
      activeBorder: 'border-red-500 bg-red-50/80 ring-2 ring-red-400/30',
      user: INITIAL_USERS[2], // Zain Ul Abideen
      portalPage: 'donor-dashboard',
      userRole: 'donor' as UserRole,
    },
    {
      id: 'team' as const,
      label: 'Team',
      title: 'Team Member',
      badge: 'Coordinator / Volunteer',
      description: 'Review urgent requests, match donors, and coordinate campus blood drives.',
      icon: Users,
      color: 'from-blue-600 to-indigo-700',
      activeBorder: 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/30',
      user: INITIAL_USERS[1], // Fatima Noor
      portalPage: 'team-dashboard',
      userRole: 'coordinator' as UserRole,
    },
    {
      id: 'admin' as const,
      label: 'Admin',
      title: 'Administrator',
      badge: 'Executive Council',
      description: 'Full oversight: manage BDS executive council, audit trails, and donor verifications.',
      icon: Shield,
      color: 'from-slate-800 to-slate-950',
      activeBorder: 'border-slate-900 bg-slate-100 ring-2 ring-slate-700/30',
      user: INITIAL_USERS[0], // Engr. Haris Tariq
      portalPage: 'admin',
      userRole: 'admin' as UserRole,
    },
  ];

  const currentRoleConfig = roleDefinitions.find((r) => r.id === selectedRole) || roleDefinitions[0];

  const handleRoleQuickSelect = (roleId: 'donor' | 'team' | 'admin') => {
    setSelectedRole(roleId);
    setDonorRegStep(1);
    setLoginError('');
    setRegError('');
    setTeamPendingConfirmation(null);
    const target = roleDefinitions.find((r) => r.id === roleId);
    if (target?.user?.email) {
      setLoginEmail(target.user.email);
    }
    if (roleId === 'admin') {
      setLoginSpecialId('BDS-A-0001');
    } else if (roleId === 'team') {
      setLoginSpecialId('BDS-T-0001');
    } else {
      setLoginSpecialId('');
      setLoginDonorId('BDS-D-0001');
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const effectiveEmail = (loginEmail || currentRoleConfig.user.email).trim();

    // Credentials ID validation: compulsory for admin, team, and donor
    if (selectedRole === 'admin' && !loginSpecialId.trim()) {
      setLoginError('Executive Council Admin ID is compulsory to log in as Administrator.');
      return;
    }
    if (selectedRole === 'team' && !loginSpecialId.trim()) {
      setLoginError('BDS Team Coordinator ID is compulsory to log in as Team Member.');
      return;
    }
    if (selectedRole === 'donor' && !loginDonorId.trim()) {
      setLoginError('Unique Donor ID is compulsory to log in as Registered Blood Donor.');
      return;
    }

    setIsSubmitting(true);
    try {
      const activeSpecialId = selectedRole === 'donor' ? loginDonorId.trim() : loginSpecialId.trim();
      const res = await loginWithSupabase(
        effectiveEmail,
        loginPassword,
        activeSpecialId,
        currentRoleConfig.userRole
      );

      if (!res.success) {
        setLoginError(res.error || 'Authentication failed. Please verify credentials.');
        setIsSubmitting(false);
        return;
      }

      showToast(
        `Welcome Back, ${res.user?.name || currentRoleConfig.user.name}!`,
        `Signed in as ${currentRoleConfig.title} (${selectedRole === 'donor' ? `Donor ID: ${res.user?.donorId || loginDonorId}` : currentRoleConfig.badge})`,
        'success'
      );

      navigate(currentRoleConfig.portalPage);
    } catch (err: any) {
      setLoginError(err?.message || 'Login error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (!regName.trim() || !regPhone.trim() || !regEmail.trim()) {
      setRegError('Please fill in all mandatory fields.');
      return;
    }

    if (regPassword.length < 6) {
      setRegError('Password must be at least 6 characters.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setRegError('Passwords do not match. Please verify.');
      return;
    }

    // Step 1 -> Step 2 transition for Blood Donors to collect additional screening info
    if (selectedRole === 'donor' && donorRegStep === 1) {
      setDonorRegStep(2);
      document.getElementById('auth-card-scroll-area')?.scrollTo({ top: 0, behavior: 'smooth' });
      document.getElementById('auth-screen-forms')?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Step 2 donor clinical & profile validation
    if (selectedRole === 'donor' && donorRegStep === 2) {
      if (!regArea.trim()) {
        setRegError('Please enter your city or area of residence.');
        return;
      }
      if (!regAge || regAge < 18 || regAge > 65) {
        setRegError('Donor age must be between 18 and 65 years.');
        return;
      }
      if (regHasDiseases && !regDiseaseDetails.trim()) {
        setRegError('Please specify your medical condition or medication details for clinical screening.');
        return;
      }
      if (!regConsentContact || !regConsentPrivacy) {
        setRegError('Please accept the donor contact permission and privacy terms to complete registration.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const regRes = await registerWithSupabase({
        name: regName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim(),
        role: currentRoleConfig.userRole,
        department: regDepartment,
        batch: regBatch,
        campus: regCampus,
        bloodGroup: regBloodGroup,
        password: regPassword,
      });

      if (!regRes.success) {
        setRegError(regRes.error || 'Could not complete registration.');
        setIsSubmitting(false);
        return;
      }

      if (selectedRole === 'donor') {
        await addDonor({
          userId: regRes.user?.id,
          name: regName.trim(),
          email: regEmail.trim(),
          phone: regPhone.trim(),
          bloodGroup: regBloodGroup,
          campus: regCampus,
          department: regDepartment.trim() || undefined,
          area: regArea.trim() || `${regDepartment} Department, UET Narowal`,
          studentBatch: regAffiliation === 'Student' ? regBatch : undefined,
          affiliation: regAffiliation,
          occupation: regAffiliation !== 'Student' ? regOccupation.trim() || undefined : undefined,
          age: regAge,
          gender: regGender,
          hasDiseases: regHasDiseases,
          diseaseDetails: regHasDiseases ? regDiseaseDetails.trim() : undefined,
          hasDonatedBefore: regHasDonatedBefore,
          donationCount: regHasDonatedBefore ? regDonationCount : 0,
          lastDonationDate: regHasDonatedBefore && regLastDonationDate ? regLastDonationDate : undefined,
          isPublic: regIsPublic,
          emergencyAvailable: regEmergencyAvailable,
          availabilityStatus: 'Available',
          verificationStatus: 'Pending',
          willingToTravelKm: 20,
        });

        showToast(
          'Application Submitted for Verification',
          `Your details are under review. Once verified, your unique Donor ID will be sent to ${regEmail.trim()}.`,
          'success'
        );
        navigate('donor-dashboard');
      } else if (selectedRole === 'team') {
        const submittedEmail = regEmail.trim();
        const submittedName = regName.trim();
        setTeamPendingConfirmation({ name: submittedName, email: submittedEmail });
        setRegPassword('');
        setRegConfirmPassword('');
        showToast(
          'Registration Submitted for Admin Approval',
          `Once an Admin verifies your account, your unique Team Coordinator ID will be issued so you can log in.`,
          'success'
        );
      } else {
        showToast(
          'Account Registered in Supabase!',
          `Welcome to BDS UET as ${currentRoleConfig.title}.`,
          'success'
        );
        navigate(currentRoleConfig.portalPage);
      }
    } catch (err: any) {
      setRegError('Failed to save registration to database. Please retry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForgotModal = () => {
    setForgotModalOpen(false);
    setForgotStep('request');
    setForgotEmail('');
    setForgotCode('');
    setForgotNewPassword('');
    setForgotConfirmPassword('');
    setForgotError('');
    setForgotSent(false);
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');

    if (forgotStep === 'request') {
      if (!forgotEmail.trim()) {
        setForgotError('Please enter your registered email address.');
        return;
      }
      setForgotSent(true);
      const res = await requestPasswordReset(forgotEmail.trim());
      setForgotSent(false);
      if (!res.success) {
        setForgotError(res.error || 'Could not send reset verification code.');
        return;
      }
      setForgotStep('verify');
      showToast(
        'Verification Code Emailed',
        `A 6-digit password reset code was emailed to ${forgotEmail.trim()}.`,
        'success'
      );
      return;
    }

    if (!/^\d{6}$/.test(forgotCode.trim())) {
      setForgotError('Please enter the 6-digit verification code sent to your email.');
      return;
    }
    if (forgotNewPassword.length < 6) {
      setForgotError('New password must be at least 6 characters long.');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setForgotError('New password and confirmation do not match.');
      return;
    }

    setForgotSent(true);
    const res = await completePasswordReset(forgotEmail.trim(), forgotCode.trim(), forgotNewPassword);
    setForgotSent(false);

    if (!res.success) {
      setForgotError(res.error || 'Failed to reset password.');
      return;
    }

    showToast(
      'Password Updated Successfully',
      'Your password has been changed and a security confirmation email was sent.',
      'success'
    );
    resetForgotModal();
  };

  return (
    <div
      id="auth-experience-container"
      className="relative w-full h-[100dvh] min-h-screen overflow-hidden bg-slate-950 text-slate-900 select-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Horizontal Sliding Two-Screen Track (450ms-650ms smooth transition) */}
      <div
        className={`w-[200%] h-[100dvh] min-h-screen flex transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          activeScreen === 1 ? 'translate-x-0' : '-translate-x-1/2'
        }`}
      >
        {/* ======================================================== */}
        {/* SCREEN 1: WELCOME PANEL                                   */}
        {/* ======================================================== */}
        <section
          id="auth-screen-welcome"
          className="relative w-1/2 h-[100dvh] min-h-screen flex flex-col justify-between overflow-hidden bg-gradient-to-b from-[#9e161c] via-[#850f16] to-[#5a050b]"
        >
          {/* Background Image: High-Quality Blood Donation 3D Artwork */}
          <div className="absolute inset-0 z-0 flex items-center justify-center overflow-hidden bg-gradient-to-b from-[#9e161c] via-[#850f16] to-[#5a050b]">
            <img
              src="/images/auth/donate-blood-poster.webp"
              alt="Donate Blood. Save Lives. - BDS UET Narowal"
              className="w-full h-full max-h-full object-contain object-center select-none pointer-events-none"
              loading="eager"
            />
          </div>

          {/* Top Header: Back to Home navigation */}
          <div className="relative z-10 pt-6 sm:pt-8 px-6 sm:px-10 flex items-center justify-between pointer-events-auto">
            <button
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-2 text-white/90 hover:text-white transition-all cursor-pointer group active:scale-95"
              title="Return to BDS UET Home"
            >
              <div className="w-8 h-8 rounded-full bg-black/25 hover:bg-black/40 backdrop-blur-md border border-white/20 flex items-center justify-center transition-all shadow-sm">
                <ArrowLeft className="w-4 h-4 text-white group-hover:-translate-x-0.5 transition-transform" />
              </div>
              <span className="text-xs sm:text-sm font-semibold tracking-wide drop-shadow-sm">Back to Home</span>
            </button>
          </div>

          {/* Center Space: Open area allowing full visibility of the 3D artwork */}
          <div className="relative z-10 flex-1 pointer-events-none" />

          {/* Bottom Area: Prominent Action Buttons & Swipe-Up Indicator */}
          <div className="relative z-10 pb-6 sm:pb-8 px-6 sm:px-10 max-w-sm mx-auto w-full text-center space-y-3 bg-gradient-to-t from-black/50 via-black/15 to-transparent pt-6 rounded-t-3xl">
            {/* Prominent White Rounded Button: Log In */}
            <button
              onClick={() => {
                setMode('login');
                setActiveScreen(2);
              }}
              className="w-full py-3.5 px-6 bg-white hover:bg-slate-50 text-[#8F1D25] rounded-full font-black text-sm sm:text-base tracking-wide shadow-2xl transition-all duration-200 active:scale-98 cursor-pointer flex items-center justify-center gap-2 group"
              id="welcome-login-btn"
            >
              <span>Log In</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>

            {/* Elegant Outlined Rounded Button: Create Account */}
            <button
              onClick={() => {
                setMode('register');
                setActiveScreen(2);
              }}
              className="w-full py-3.5 px-6 bg-white/10 hover:bg-white/20 text-white rounded-full font-bold text-sm sm:text-base border border-white/40 backdrop-blur-md transition-all duration-200 active:scale-98 cursor-pointer flex items-center justify-center gap-2 shadow-lg"
              id="welcome-register-btn"
            >
              <span>Create Account</span>
            </button>

            {/* Subtle Swipe-Up Indicator at the Bottom */}
            <div
              onClick={() => setActiveScreen(2)}
              className="pt-1 flex flex-col items-center justify-center text-white/80 hover:text-white cursor-pointer transition-colors group"
              title="Swipe up or click to open authentication"
            >
              <ChevronUp className="w-5 h-5 animate-bounce text-red-200 group-hover:text-white" />
              <span className="text-[11px] font-semibold tracking-widest uppercase text-white/70 group-hover:text-white">
                Swipe up to enter
              </span>
            </div>
          </div>
        </section>

        {/* ======================================================== */}
        {/* SCREEN 2: LOGIN AND REGISTRATION PANEL                    */}
        {/* (Built as a full webpage integrated with the website)     */}
        {/* ======================================================== */}
        <section
          id="auth-screen-forms"
          className="relative w-1/2 min-h-screen flex flex-col overflow-y-auto bg-[#FAF9F7] text-slate-900"
        >
          {/* Subtle Ambient Red Glow at Top (Organic Web Theme) */}
          <div className="absolute top-0 inset-x-0 h-72 bg-gradient-to-b from-red-100/60 via-red-50/20 to-transparent pointer-events-none" />
          <div className="absolute -top-24 right-0 w-96 h-96 bg-red-200/20 rounded-full blur-3xl pointer-events-none" />

          {/* Main Content: Seamless part of the web, not a detached floating card */}
          <div className="relative z-10 flex-1 flex flex-col items-center justify-start w-full max-w-2xl mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-12">
            <div
              id="auth-card-scroll-area"
              className="w-full bg-white rounded-3xl sm:rounded-4xl border border-slate-200/90 shadow-sm p-6 sm:p-10 md:p-12 text-left animate-in fade-in duration-200"
            >
              {/* Back Button on Join the Lifesaving Community */}
              <div className="mb-5 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setActiveScreen(1)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 text-xs sm:text-sm font-bold transition-all cursor-pointer group active:scale-95 shadow-2xs"
                  id="auth-screen-back-btn"
                  title="Back to Welcome Screen"
                >
                  <ArrowLeft className="w-4 h-4 text-[#B4232C] transition-transform group-hover:-translate-x-1" />
                  <span>Back</span>
                </button>
              </div>

              {/* Header with Heading & Official BDS Logo */}
              <div className="text-center mb-6 sm:mb-8">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-full p-1 bg-white border border-slate-200/90 shadow-md shadow-red-950/10 mb-3 overflow-hidden group hover:scale-105 transition-transform" id="auth-screen-brand-logo">
                  <img
                    src={bdsLogoImg}
                    alt="Blood Donor Society UET Narowal Official Logo"
                    className="w-full h-full object-contain rounded-full"
                  />
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {mode === 'login' ? 'Welcome Back' : 'Join the Lifesaving Community'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 font-medium max-w-md mx-auto">
                  {mode === 'login'
                    ? 'Enter your credentials to access your donor, team, or executive council portal.'
                    : 'Register as a verified student donor, team coordinator, or executive administrator.'}
                </p>

                {/* Mode Switcher Tabs Inside Form Area */}
                <div className="mt-4 inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/80 max-w-xs w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setDonorRegStep(1);
                      setRegError('');
                      setLoginError('');
                      setTeamPendingConfirmation(null);
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      mode === 'login'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                    id="card-tab-login"
                  >
                    <LogIn className="w-3.5 h-3.5 text-[#B4232C]" />
                    <span>Log In</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setDonorRegStep(1);
                      setRegError('');
                      setLoginError('');
                      setTeamPendingConfirmation(null);
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      mode === 'register'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                    id="card-tab-register"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-[#B4232C]" />
                    <span>Create Account</span>
                  </button>
                </div>
              </div>

              {/* Role Selection Tabs */}
              <div className="mb-6 sm:mb-8">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                    Select Account Role:
                  </span>
                  <span className="text-[11px] font-bold text-[#B4232C]">
                    {currentRoleConfig.title}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {roleDefinitions.map((r) => {
                    const isSelected = selectedRole === r.id;
                    const Icon = r.icon;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => handleRoleQuickSelect(r.id)}
                        className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1.5 ${
                          isSelected
                            ? 'border-[#B4232C] bg-red-50/70 text-[#8F1D25] ring-2 ring-red-400/25 font-bold shadow-xs'
                            : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100/70 text-slate-700 font-semibold'
                        }`}
                        id={`role-btn-${r.id}`}
                      >
                        <Icon className={`w-5 h-5 ${isSelected ? 'text-[#B4232C]' : 'text-slate-400'}`} />
                        <span className="text-xs">{r.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ---------------------------------------------------- */}
              {/* LOGIN FORM                                           */}
              {/* ---------------------------------------------------- */}
              {mode === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4" id="screen2-login-form">
                  {loginError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2 font-medium">
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  {/* Email / Identifier */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email or Account Identifier *
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        type="email"
                        placeholder="e.g. zain.abideen@student.uet.edu.pk"
                        value={loginEmail || currentRoleConfig.user.email}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none font-medium bg-white"
                        required
                        id="login-input-email"
                      />
                    </div>
                  </div>

                  {/* Password with Show/Hide Toggle */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700">
                        Password *
                      </label>
                      <button
                        type="button"
                        onClick={() => setForgotModalOpen(true)}
                        className="text-xs font-bold text-[#B4232C] hover:text-[#8F1D25] transition-colors cursor-pointer"
                        id="login-forgot-password-link"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none font-medium bg-white"
                        required
                        id="login-input-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Admin ID if role is Admin */}
                  {selectedRole === 'admin' && (
                    <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/90 space-y-1.5" id="login-admin-id-section">
                      <div>
                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5" htmlFor="login-input-admin-id">
                          <Shield className="w-4 h-4 text-slate-900" />
                          <span>Executive Council Admin ID <span className="text-[#B4232C]">*</span></span>
                        </label>
                      </div>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          type="text"
                          placeholder="e.g. BDS-A-0001"
                          value={loginSpecialId}
                          onChange={(e) => {
                            setLoginSpecialId(e.target.value);
                            setLoginError('');
                          }}
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none font-medium bg-white"
                          required
                          id="login-input-admin-id"
                        />
                      </div>
                    </div>
                  )}

                  {/* Team ID if role is Team */}
                  {selectedRole === 'team' && (
                    <div className="p-3.5 bg-blue-50/50 rounded-2xl border border-blue-200/80 space-y-1.5" id="login-team-id-section">
                      <div>
                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5" htmlFor="login-input-team-id">
                          <Users className="w-4 h-4 text-blue-600" />
                          <span>BDS Team Coordinator ID <span className="text-[#B4232C]">*</span></span>
                        </label>
                      </div>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          type="text"
                          placeholder="e.g. BDS-T-0001"
                          value={loginSpecialId}
                          onChange={(e) => {
                            setLoginSpecialId(e.target.value.toUpperCase());
                            setLoginError('');
                          }}
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none font-bold font-mono text-blue-900 bg-white uppercase"
                          required
                          id="login-input-team-id"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 pt-0.5">
                        Use the unique Team Coordinator ID issued after Admin verification and approval.
                      </p>
                    </div>
                  )}

                  {/* Unique Donor ID if role is Donor */}
                  {selectedRole === 'donor' && (
                    <div className="p-3.5 bg-rose-50/70 rounded-2xl border border-red-200/90 space-y-1.5" id="login-donor-id-section">
                      <div>
                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5" htmlFor="login-input-donor-id">
                          <HeartHandshake className="w-4 h-4 text-[#B4232C]" />
                          <span>Unique Donor ID <span className="text-[#B4232C]">*</span></span>
                        </label>
                      </div>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          type="text"
                          placeholder="e.g. BDS-D-0001"
                          value={loginDonorId}
                          onChange={(e) => {
                            setLoginDonorId(e.target.value.toUpperCase());
                            setLoginError('');
                          }}
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none font-bold font-mono text-[#B4232C] bg-white uppercase"
                          required
                          id="login-input-donor-id"
                        />
                      </div>
                    </div>
                  )}

                  {/* Quick One-Click Credentials Notice */}
                  {(!loginEmail || loginEmail.toLowerCase() === currentRoleConfig.user.email.toLowerCase()) && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs text-slate-600">
                      <span className="flex items-center gap-1.5 font-medium">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          Ready to log in as <strong>{currentRoleConfig.user.name}</strong>
                          {selectedRole === 'donor' && (
                            <span className="font-mono text-[#B4232C] ml-1.5 font-bold">
                              (ID: {loginDonorId || 'BDS-D-0001'})
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Demo Ready</span>
                    </div>
                  )}

                  {/* Crimson-Red Primary Log In Button */}
                  <button
                    type="submit"
                    className="w-full py-3.5 px-6 bg-[#B4232C] hover:bg-[#8F1D25] text-white rounded-xl font-bold text-sm sm:text-base shadow-lg shadow-red-950/20 transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                    id="login-submit-btn"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Log In as {currentRoleConfig.title}</span>
                  </button>

                  {/* Switch to Create Account */}
                  <div className="text-center pt-2">
                    <p className="text-xs text-slate-600">
                      Don't have an account?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setMode('register');
                          setDonorRegStep(1);
                          setLoginError('');
                          setRegError('');
                        }}
                        className="font-bold text-[#B4232C] hover:text-[#8F1D25] underline cursor-pointer"
                        id="login-switch-to-register-link"
                      >
                        Create Account
                      </button>
                    </p>
                  </div>
                </form>
              ) : selectedRole === 'team' && teamPendingConfirmation ? (
                <div
                  className="p-5 sm:p-6 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-5 text-left"
                  id="team-registration-pending-confirmation"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-amber-100 border border-amber-300 text-amber-700 flex items-center justify-center shrink-0">
                      <Clock className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                        Pending Admin Verification
                      </span>
                      <h3 className="text-lg font-black text-slate-900 mt-1">
                        Team Member Registration Submitted
                      </h3>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    <p>
                      Thank you, <strong className="text-slate-900">{teamPendingConfirmation.name}</strong>. Your team member account for{' '}
                      <strong className="text-slate-900">{teamPendingConfirmation.email}</strong> has been submitted for BDS Administration review.
                    </p>
                    <p className="text-xs text-slate-600">
                      Once an Administrator verifies and approves your information, your unique{' '}
                      <strong className="text-slate-900">BDS Team Coordinator ID</strong> will be issued to you. You can then log in below using your email, password, and assigned Coordinator ID to access your team portal.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white border border-amber-200/80 space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-emerald-700 font-bold">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>1. Registration submitted cleanly</span>
                    </div>
                    <div className="flex items-center gap-2 text-amber-800 font-bold">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>2. Awaiting Admin approval &amp; Coordinator ID issuance</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-500 font-semibold">
                      <KeyRound className="w-4 h-4 shrink-0" />
                      <span>3. Log in with your issued ID to access the Team Portal</span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setLoginEmail(teamPendingConfirmation.email);
                        setLoginSpecialId('');
                        setLoginPassword('');
                        setSelectedRole('team');
                        setMode('login');
                        setLoginError('');
                        setTeamPendingConfirmation(null);
                      }}
                      className="flex-1 py-3 px-4 bg-[#B4232C] hover:bg-[#8F1D25] text-white rounded-xl font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                      id="team-pending-goto-login-btn"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Go to Team Log In</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('home')}
                      className="py-3 px-4 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl font-bold text-xs sm:text-sm cursor-pointer"
                    >
                      Back to Home
                    </button>
                  </div>
                </div>
              ) : (
                /* ---------------------------------------------------- */
                /* REGISTRATION FORM                                    */
                /* ---------------------------------------------------- */
                <form onSubmit={handleRegisterSubmit} className="space-y-4" id="screen2-register-form">

                  {regError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2 font-medium">
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                      <span>{regError}</span>
                    </div>
                  )}

                  {(selectedRole !== 'donor' || donorRegStep === 1) && (
                    <>

                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Muhammad Ahmad"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none font-medium bg-white"
                      required
                      id="reg-input-name"
                    />
                  </div>

                  {/* Email & Phone Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Email Address *
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                        <input
                          type="email"
                          placeholder="ahmad@student.uet.edu.pk"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none font-medium bg-white"
                          required
                          id="reg-input-email"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Phone / WhatsApp *
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                        <input
                          type="tel"
                          placeholder="+92 300 1234567"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none font-medium bg-white"
                          required
                          id="reg-input-phone"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Password & Confirm Password with Show/Hide Toggle */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Password *
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Min 6 characters"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none font-medium bg-white"
                          required
                          id="reg-input-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Confirm Password *
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          placeholder="Repeat password"
                          value={regConfirmPassword}
                          onChange={(e) => setRegConfirmPassword(e.target.value)}
                          className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none font-medium bg-white"
                          required
                          id="reg-input-confirm-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Blood Group (For Donor) */}
                  {selectedRole === 'donor' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Blood Group *
                      </label>
                      <select
                        value={regBloodGroup}
                        onChange={(e) => setRegBloodGroup(e.target.value as BloodGroup)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-extrabold text-[#B4232C] bg-white focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none"
                        id="reg-input-blood-group"
                      >
                        {(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as BloodGroup[]).map((bg) => (
                          <option key={bg} value={bg}>
                            {bg}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Department & Campus */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Department & Campus *
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                      <input
                        type="text"
                        placeholder="e.g. Electrical Engineering, UET Narowal Campus"
                        value={regDepartment}
                        onChange={(e) => setRegDepartment(e.target.value)}
                        className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none font-medium bg-white"
                        required
                        id="reg-input-department"
                      />
                    </div>
                  </div>

                  {/* Student Batch / Session if donor/team coordinator is student */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Student Batch / Session (if student)
                    </label>
                    <div className="relative">
                      <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                      <input
                        type="text"
                        placeholder="e.g. 2022-2026 / 2022-CS"
                        value={regBatch}
                        onChange={(e) => setRegBatch(e.target.value)}
                        className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none font-medium bg-white"
                        id="reg-input-batch"
                      />
                    </div>
                  </div>

                  {/* Checkpoint: Available for Emergency 24/7 Calls */}
                  <div className="p-3.5 bg-red-50/70 rounded-2xl border border-red-200/80 space-y-1">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={regEmergencyAvailable}
                        onChange={(e) => setRegEmergencyAvailable(e.target.checked)}
                        className="w-4 h-4 mt-0.5 text-[#B4232C] rounded focus:ring-red-500 cursor-pointer"
                        id="reg-input-emergency-check"
                      />
                      <span className="text-xs font-bold text-slate-900 leading-tight">
                        Available for Emergency 24/7 Calls
                      </span>
                    </label>
                    <p className="text-[11px] text-slate-600 pl-6 leading-relaxed">
                      You will receive verified SMS/WhatsApp dispatches only for critical and compatible emergency cases.
                    </p>
                  </div>
                    </>
                  )}

                  {/* STEP 2 FOR DONORS: Additional Donor Profile & Clinical Screening */}
                  {selectedRole === 'donor' && donorRegStep === 2 && (
                    <div className="space-y-4" id="donor-reg-step-2-fields">
                      {/* Donor Category & City/Area */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Donor Category / Affiliation *
                          </label>
                          <select
                            value={regAffiliation}
                            onChange={(e) => setRegAffiliation(e.target.value as DonorAffiliation)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 bg-white focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none"
                            id="reg-input-affiliation"
                          >
                            <option value="Student">University / College Student</option>
                            <option value="Faculty">Faculty / Academic Staff</option>
                            <option value="Alumni">University Alumni</option>
                            <option value="Citizen">Community Member / Citizen</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            City / Area of Residence *
                          </label>
                          <div className="relative">
                            <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                            <input
                              type="text"
                              placeholder="e.g. Circular Road, Narowal"
                              value={regArea}
                              onChange={(e) => setRegArea(e.target.value)}
                              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none font-medium bg-white"
                              required
                              id="reg-input-area"
                            />
                          </div>
                        </div>
                      </div>

                      {regAffiliation !== 'Student' && (
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Profession / Occupation
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Lecturer, Engineer, Medical Officer"
                            value={regOccupation}
                            onChange={(e) => setRegOccupation(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none font-medium bg-white"
                            id="reg-input-occupation"
                          />
                        </div>
                      )}

                      {/* Age & Gender */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Age (18–65) *
                          </label>
                          <input
                            type="number"
                            min={18}
                            max={65}
                            value={regAge}
                            onChange={(e) => setRegAge(Number(e.target.value))}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none font-medium bg-white"
                            required
                            id="reg-input-age"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Gender *
                          </label>
                          <select
                            value={regGender}
                            onChange={(e) => setRegGender(e.target.value as 'Male' | 'Female' | 'Other')}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium bg-white focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none"
                            id="reg-input-gender"
                          >
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                      </div>

                      {/* Medical Conditions Check */}
                      <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/90 space-y-2.5">
                        <label className="block text-xs font-bold text-slate-800">
                          Do you have any chronic medical conditions or infectious diseases? *
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setRegHasDiseases(false);
                              setRegDiseaseDetails('');
                            }}
                            className={`p-2.5 rounded-xl border text-left text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                              !regHasDiseases
                                ? 'border-[#B4232C] bg-white text-slate-900 ring-2 ring-[#B4232C]/20'
                                : 'border-slate-200 bg-white/70 text-slate-600'
                            }`}
                          >
                            <CheckCircle2 className={`w-4 h-4 shrink-0 ${!regHasDiseases ? 'text-[#B4232C]' : 'text-slate-400'}`} />
                            <span>No — Completely Healthy</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRegHasDiseases(true)}
                            className={`p-2.5 rounded-xl border text-left text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                              regHasDiseases
                                ? 'border-[#B4232C] bg-white text-slate-900 ring-2 ring-[#B4232C]/20'
                                : 'border-slate-200 bg-white/70 text-slate-600'
                            }`}
                          >
                            <AlertCircle className={`w-4 h-4 shrink-0 ${regHasDiseases ? 'text-[#B4232C]' : 'text-slate-400'}`} />
                            <span>Yes — Have condition / medication</span>
                          </button>
                        </div>
                        {regHasDiseases && (
                          <input
                            type="text"
                            required
                            placeholder="Please specify condition or regular medication"
                            value={regDiseaseDetails}
                            onChange={(e) => setRegDiseaseDetails(e.target.value)}
                            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none bg-white"
                            id="reg-input-disease-details"
                          />
                        )}
                      </div>

                      {/* Prior Donation History */}
                      <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/90 space-y-2.5">
                        <label className="block text-xs font-bold text-slate-800">
                          Have you donated blood before? *
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setRegHasDonatedBefore(true);
                              if (regDonationCount < 1) setRegDonationCount(1);
                            }}
                            className={`p-2.5 rounded-xl border text-left text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                              regHasDonatedBefore
                                ? 'border-[#B4232C] bg-white text-slate-900 ring-2 ring-[#B4232C]/20'
                                : 'border-slate-200 bg-white/70 text-slate-600'
                            }`}
                          >
                            <Heart className={`w-4 h-4 shrink-0 ${regHasDonatedBefore ? 'text-[#B4232C] fill-current' : 'text-slate-400'}`} />
                            <span>Yes — Donated before</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRegHasDonatedBefore(false);
                              setRegDonationCount(0);
                              setRegLastDonationDate('');
                            }}
                            className={`p-2.5 rounded-xl border text-left text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                              !regHasDonatedBefore
                                ? 'border-[#B4232C] bg-white text-slate-900 ring-2 ring-[#B4232C]/20'
                                : 'border-slate-200 bg-white/70 text-slate-600'
                            }`}
                          >
                            <Sparkles className={`w-4 h-4 shrink-0 ${!regHasDonatedBefore ? 'text-[#B4232C]' : 'text-slate-400'}`} />
                            <span>No — First-time donor</span>
                          </button>
                        </div>
                        {regHasDonatedBefore && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                Previous Donations
                              </label>
                              <select
                                value={regDonationCount}
                                onChange={(e) => setRegDonationCount(Number(e.target.value))}
                                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-[#B4232C]/20 outline-none"
                              >
                                <option value={1}>1 donation</option>
                                <option value={2}>2 to 3 donations</option>
                                <option value={5}>4 to 6 donations</option>
                                <option value={10}>7 to 10 donations</option>
                                <option value={15}>10+ donations</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                Last Donation Date (Optional)
                              </label>
                              <input
                                type="date"
                                value={regLastDonationDate}
                                onChange={(e) => setRegLastDonationDate(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:ring-2 focus:ring-[#B4232C]/20 outline-none"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Directory Privacy */}
                      <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/90 space-y-2">
                        <label className="block text-xs font-bold text-slate-800">
                          Donor Directory Visibility *
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setRegIsPublic(true)}
                            className={`p-2.5 rounded-xl border text-left text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                              regIsPublic
                                ? 'border-[#B4232C] bg-white text-slate-900 ring-2 ring-[#B4232C]/20'
                                : 'border-slate-200 bg-white/70 text-slate-600'
                            }`}
                          >
                            <Users className={`w-4 h-4 shrink-0 ${regIsPublic ? 'text-[#B4232C]' : 'text-slate-400'}`} />
                            <span>Public Donor (Listed in Directory)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRegIsPublic(false)}
                            className={`p-2.5 rounded-xl border text-left text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                              !regIsPublic
                                ? 'border-[#B4232C] bg-white text-slate-900 ring-2 ring-[#B4232C]/20'
                                : 'border-slate-200 bg-white/70 text-slate-600'
                            }`}
                          >
                            <Lock className={`w-4 h-4 shrink-0 ${!regIsPublic ? 'text-[#B4232C]' : 'text-slate-400'}`} />
                            <span>Private Donor (Coordinators Only)</span>
                          </button>
                        </div>
                      </div>

                      {/* Consent Checkboxes */}
                      <div className="space-y-2 pt-1 text-xs text-slate-700">
                        <label className="flex items-start gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={regConsentContact}
                            onChange={(e) => setRegConsentContact(e.target.checked)}
                            className="mt-0.5 w-4 h-4 text-[#B4232C] rounded focus:ring-[#B4232C] cursor-pointer"
                            required
                            id="reg-input-consent-contact"
                          />
                          <span>
                            I confirm my health details are accurate and allow BDS UET coordinators to contact me for compatible patient emergencies.
                          </span>
                        </label>
                        <label className="flex items-start gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={regConsentPrivacy}
                            onChange={(e) => setRegConsentPrivacy(e.target.checked)}
                            className="mt-0.5 w-4 h-4 text-[#B4232C] rounded focus:ring-[#B4232C] cursor-pointer"
                            required
                            id="reg-input-consent-privacy"
                          />
                          <span>
                            I accept the BDS UET Privacy Terms and understand my unique Donor ID will be emailed after verification.
                          </span>
                        </label>
                      </div>
                    </div>
                  )}

                  {selectedRole === 'team' && (
                    <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/80 text-xs text-blue-900 flex items-start gap-2">
                      <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <span>
                        After registration, an Administrator will review and verify your profile and issue your unique Team Coordinator ID for login.
                      </span>
                    </div>
                  )}

                  {/* Crimson-Red Primary Register / Proceed Button */}
                  <div className="flex items-center gap-2.5">
                    {selectedRole === 'donor' && donorRegStep === 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          setDonorRegStep(1);
                          setRegError('');
                        }}
                        className="py-3.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-sm transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
                        id="donor-reg-back-step-btn"
                      >
                        <ArrowLeft className="w-4 h-4 text-[#B4232C]" />
                        <span>Back</span>
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-3.5 px-6 bg-[#B4232C] hover:bg-[#8F1D25] disabled:opacity-60 text-white rounded-xl font-bold text-sm sm:text-base shadow-lg shadow-red-950/20 transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                      id="register-submit-btn"
                    >
                      {selectedRole === 'donor' && donorRegStep === 1 ? (
                        <>
                          <span>Proceed Further</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4" />
                          <span>
                            {isSubmitting ? 'Submitting Registration...' : `Register as ${currentRoleConfig.title}`}
                          </span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Switch to Log In */}
                  <div className="text-center pt-2">
                    <p className="text-xs text-slate-600">
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setMode('login');
                          setLoginError('');
                          setRegError('');
                        }}
                        className="font-bold text-[#B4232C] hover:text-[#8F1D25] underline cursor-pointer"
                        id="register-switch-to-login-link"
                      >
                        Log In
                      </button>
                    </p>
                  </div>
                </form>
              )}

              {/* Public Visitor View Option */}
              <div className="text-center pt-5 mt-6 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    switchUserRole('guest');
                    navigate('home');
                  }}
                  className="text-xs text-slate-500 hover:text-slate-900 font-semibold underline underline-offset-4 transition-colors cursor-pointer"
                  id="auth-return-guest-link"
                >
                  Return to Home in Standard Visitor / User View
                </button>
              </div>
            </div>
          </div>

          {/* Screen 2 Footer Hint */}
          <div className="relative z-10 pb-6 text-center">
            <span className="text-[11px] text-slate-400 tracking-wider uppercase">
              Swipe down or click Back to return to welcome panel
            </span>
          </div>
        </section>
      </div>

      {/* ======================================================== */}
      {/* FORGOT PASSWORD MODAL                                    */}
      {/* ======================================================== */}
      {forgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 text-left shadow-2xl border border-slate-200">
            <button
              onClick={resetForgotModal}
              className="absolute right-4 top-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-10 h-10 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-[#B4232C] mb-4">
              <KeyRound className="w-5 h-5" />
            </div>

            <h3 className="text-xl font-bold text-slate-900">
              {forgotStep === 'request' ? 'Reset Your Password' : 'Enter Reset Code & New Password'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {forgotStep === 'request'
                ? 'Enter your registered email address. We will email a verified 6-digit reset code.'
                : `Enter the 6-digit code sent to ${forgotEmail} along with your new password.`}
            </p>

            {forgotError && (
              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{forgotError}</span>
              </div>
            )}

            <form onSubmit={handleForgotSubmit} className="mt-5 space-y-4">
              {forgotStep === 'request' ? (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Registered Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="yourname@student.uet.edu.pk"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none"
                    required
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      6-Digit Verification Code
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="123456"
                      value={forgotCode}
                      onChange={(e) => setForgotCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tracking-widest focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      New Password
                    </label>
                    <input
                      type="password"
                      placeholder="Minimum 6 characters"
                      value={forgotNewPassword}
                      onChange={(e) => setForgotNewPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      placeholder="Re-enter new password"
                      value={forgotConfirmPassword}
                      onChange={(e) => setForgotConfirmPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#B4232C]/20 focus:border-[#B4232C] outline-none"
                      required
                    />
                  </div>
                </>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (forgotStep === 'verify') {
                      setForgotStep('request');
                      setForgotError('');
                    } else {
                      resetForgotModal();
                    }
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  {forgotStep === 'verify' ? 'Back' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={forgotSent}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#B4232C] hover:bg-[#8F1D25] text-white text-xs font-bold shadow-md transition-colors disabled:opacity-60"
                >
                  {forgotSent
                    ? forgotStep === 'request'
                      ? 'Sending Code...'
                      : 'Updating Password...'
                    : forgotStep === 'request'
                    ? 'Send Verification Code'
                    : 'Verify & Reset Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
