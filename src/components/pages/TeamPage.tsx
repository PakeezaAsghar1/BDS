import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { CoreTeamMember } from '../../types';
import { Modal } from '../common/Modal';
import { BloodGroupBadge } from '../common/BloodGroupBadge';
import {
  Heart,
  ArrowRight,
  ShieldCheck,
  Mail,
  Phone,
  Linkedin,
  Instagram,
  GraduationCap,
  SlidersHorizontal,
} from 'lucide-react';
import heartInHandsImg from '../../assets/images/heart_in_hands.webp';
import bloodDonorArmImg from '../../assets/images/blood_donor_arm.webp';

export type TeamMember = CoreTeamMember;

const getMemberInitials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

const getPortraitImgClass = (photo: string): string => {
  if (photo.includes('Rana_Arham_59c2d5b2.jpg')) {
    return 'w-full h-full object-cover object-top scale-[2.2] origin-[50%_32%]';
  }
  if (photo.includes('Ehsan_Elahi_3e070818.jpg')) {
    return 'w-full h-full object-cover object-top scale-[1.85] origin-[50%_21%]';
  }
  if (photo.includes('Ali_Raza_3a329409.jpg')) {
    return 'w-full h-full object-cover object-top scale-[1.6] origin-[50%_14%] brightness-110 contrast-[1.03]';
  }
  if (photo.includes('Rai_Ehsan_Ali_5d11567a.jpg')) {
    return 'w-full h-full object-cover object-top scale-[1.85] origin-[50%_23%]';
  }
  if (photo.includes('Faizan_Abbas_10ef060a.jpg')) {
    return 'w-full h-full object-cover object-top scale-[2.0] origin-[58%_5%]';
  }
  if (photo.includes('Umer_Amjad_a6ea4798.jpg')) {
    return 'w-full h-full object-cover object-top scale-[1.55] origin-[50%_38%]';
  }
  if (photo.includes('Muhammad_Hamza_22e4e8cb.jpg')) {
    return 'w-full h-full object-cover object-top scale-[1.85] origin-[58%_5%]';
  }
  if (photo.includes('Ali_Sher_72fb1539.jpg')) {
    return 'w-full h-full object-cover object-top scale-[1.85] origin-[49%_13%]';
  }
  if (photo.includes('Areeb_Jawad_839c3a4f.jpg')) {
    return 'w-full h-full object-cover object-top scale-[1.85] origin-[48%_16%]';
  }
  if (photo.includes('Mian_Hamid_Zahid_a85fdcdc.jpg')) {
    return 'w-full h-full object-cover object-top scale-[1.55] origin-[52%_6%]';
  }
  if (photo.includes('Hammad_Sapra_edd62a65.jpg')) {
    return 'w-full h-full object-cover object-top scale-[1.15] origin-[48%_14%]';
  }
  return 'w-full h-full object-cover object-top';
};

// X (formerly Twitter) Icon SVG
const XIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

export const TeamPage: React.FC = () => {
  const { navigate, coreTeamMembers, currentRole } = useApp();
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);

  const leadershipMembers = coreTeamMembers.filter((m) => m.section === 'leadership');
  const coreMembers = coreTeamMembers.filter((m) => m.section === 'core');
  const secretariatMembers = coreTeamMembers.filter((m) => m.section === 'secretariat');
  const operationsMembers = coreTeamMembers.filter((m) => m.section === 'operations');
  const outreachMembers = coreTeamMembers.filter((m) => m.section === 'outreach');
  const wing1Members = coreTeamMembers.filter((m) => m.section === 'wing-1');
  const wing2Members = coreTeamMembers.filter((m) => m.section === 'wing-2');
  const wing3Members = coreTeamMembers.filter((m) => m.section === 'wing-3');

  // Preserve classic podium ordering (left, center spotlight, right) when 3+ leadership members exist
  const podiumLeft = leadershipMembers.length >= 3 ? leadershipMembers[0] : null;
  const podiumCenter =
    leadershipMembers.length >= 3 ? leadershipMembers[1] : leadershipMembers[0] || null;
  const podiumRight =
    leadershipMembers.length >= 3
      ? leadershipMembers[2]
      : leadershipMembers.length === 2
      ? leadershipMembers[1]
      : null;
  const extraLeadership = leadershipMembers.slice(3);

  return (
    <div className="bg-[#FAF8F5] min-h-screen text-slate-900 selection:bg-red-100 selection:text-red-900 overflow-hidden" id="bds-meet-our-team-page">
      
      {/* ======================================================== */}
      {/* 1. HERO SECTION (Exactly Matching Reference Image 2)     */}
      {/* ======================================================== */}
      <section className="relative pt-12 pb-16 lg:pt-16 lg:pb-24 overflow-hidden">
        
        {/* Soft Organic Background Pastel Blobs */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#FDECE8]/70 blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 -right-20 w-[450px] h-[450px] rounded-full bg-[#FDF0EC]/80 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 left-1/3 w-80 h-80 rounded-full bg-[#FDECE8]/40 blur-2xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            
            {/* Left Column: Heading, Subtitle & Hand-Drawn Scribbles */}
            <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
              
              {/* Note + Heart */}
              <div className="inline-flex items-center gap-2 text-slate-700 select-none">
                <span className="text-base sm:text-lg font-bold text-slate-800 tracking-tight inline-block">
                  Behind every drop, there&apos;s a team.
                </span>
                {/* Hand-drawn Outline Heart SVG */}
                <svg className="w-5 h-5 text-[#B4232C] rotate-12 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                </svg>
              </div>

              {/* Main Title: "Meet Our Team" */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-tight">
                Meet Our{' '}
                <span className="relative inline-block text-[#B4232C] ml-1">
                  Team
                  {/* Red Brush Underline Curve */}
                  <svg
                    className="absolute -bottom-1.5 sm:-bottom-2 left-0 w-full h-2.5 sm:h-3 text-[#B4232C] overflow-visible"
                    viewBox="0 0 120 12"
                    fill="none"
                  >
                    <path
                      d="M 2 8 C 30 2, 80 1, 118 6"
                      stroke="#B4232C"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              {/* Supporting Copy */}
              <p className="text-sm sm:text-base lg:text-lg text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0">
                A passionate group of students, volunteers and change makers working together for a healthier
                and kinder community across UET Narowal and beyond.
              </p>

              {/* Trust Indicators */}
              <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-4 text-xs font-semibold text-slate-500">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#B4232C]" />
                  <span>Official Society Cabinet</span>
                </div>
                <span className="text-slate-300">•</span>
                <div className="flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-[#B4232C]" />
                  <span>UET Narowal Campus</span>
                </div>
                <span className="text-slate-300">•</span>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>24/7 On-Call Desk</span>
                </div>
              </div>

            </div>

            {/* Right Column: Organic Pebble Blob with Hands Holding Heart */}
            <div className="lg:col-span-5 flex justify-center relative select-none">
              
              {/* Floating Doodle Sparks & Heart */}
              <div className="absolute -top-4 right-10 z-20 pointer-events-none">
                <svg className="w-8 h-8 text-[#B4232C] rotate-12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                </svg>
              </div>

              {/* Little red rays/sparks */}
              <div className="absolute -top-2 left-12 z-20 pointer-events-none">
                <svg className="w-6 h-6 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="12" y1="2" x2="12" y2="6" />
                  <line x1="5" y1="5" x2="8" y2="8" />
                  <line x1="2" y1="12" x2="6" y2="12" />
                </svg>
              </div>

              {/* Organic Pebble Container with Soft Shadow */}
              <div
                className="relative w-72 sm:w-88 h-72 sm:h-88 shadow-[0_20px_50px_-15px_rgba(180,35,44,0.22)] overflow-hidden border-4 border-white"
                style={{
                  borderRadius: '62% 38% 54% 46% / 44% 56% 44% 56%',
                }}
              >
                <img
                  src={heartInHandsImg}
                  alt="Hands holding red heart - BDS UET Blood Donation Society"
                  className="w-full h-full object-cover object-center scale-105 hover:scale-110 transition-transform duration-700 ease-out"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent pointer-events-none" />
              </div>

            </div>

          </div>
        </div>

      </section>

      {/* ======================================================== */}
      {/* 2. HEARTBEAT PULSE DIVIDER WITH HEART                    */}
      {/* ======================================================== */}
      <div className="max-w-2xl mx-auto px-4 my-2 flex items-center justify-center gap-3 select-none">
        <div className="flex-1 h-[1px] bg-gradient-to-r from-transparent via-red-200 to-red-400" />
        <div className="flex items-center gap-2">
          {/* Heart pulse left line */}
          <svg className="w-10 h-4 text-red-400 overflow-visible" viewBox="0 0 40 16" fill="none">
            <path d="M 0 8 L 16 8 L 20 2 L 24 14 L 28 8 L 40 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {/* Center Heart Icon */}
          <div className="w-6 h-6 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-[#B4232C] shadow-2xs">
            <Heart className="w-3.5 h-3.5 fill-[#B4232C]" />
          </div>
          {/* Heart pulse right line */}
          <svg className="w-10 h-4 text-red-400 overflow-visible" viewBox="0 0 40 16" fill="none">
            <path d="M 0 8 L 12 8 L 16 2 L 20 14 L 24 8 L 40 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div className="flex-1 h-[1px] bg-gradient-to-l from-transparent via-red-200 to-red-400" />
      </div>

      {/* ======================================================== */}
      {/* 3. SECTION TITLE: "Our Team" & SUBTITLE                  */}
      {/* ======================================================== */}
      <section className="py-8 sm:py-12" id="our-team-grid-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-xl mx-auto mb-10 sm:mb-12">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Our Team
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5 font-medium">
              Different roles. Same goal — to save lives.
            </p>
            {currentRole === 'admin' && (
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-[#B4232C] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                id="team-page-manage-core-btn"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Manage Core Team &amp; Photos in Admin Console</span>
              </button>
            )}
          </div>

          {/* ======================================================== */}
          {/* 4A. MOBILE PHONE VIEW                                    */}
          {/* ======================================================== */}
          <div className="md:hidden flex flex-col space-y-6 sm:space-y-8 py-3 px-1 sm:px-2" id="team-mobile-trefoil-stream">
            
            {/* 0. Patron & Advisory Board Card (Above Executive Leadership) */}
            {leadershipMembers.length > 0 && (
              <div
                id="mobile-team-cluster-patron-advisory"
                className="w-full max-w-lg mx-auto bg-white/95 backdrop-blur-sm rounded-3xl p-3.5 sm:p-5 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.06),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80 relative overflow-hidden select-none"
              >
                {/* Category Header */}
                <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-slate-100 px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B4232C]" />
                    <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight">
                      Executive Leadership
                    </span>
                  </div>
                </div>

                {/* 3 Circular Portraits: Left, Center Spotlight, Right */}
                <div className="flex items-end justify-center gap-2.5 sm:gap-4 my-2 px-1">
                  {podiumLeft && (
                    <div
                      onClick={() => setSelectedMember(podiumLeft)}
                      className="flex flex-col items-center flex-1 min-w-0 cursor-pointer group text-center"
                    >
                      <div className="relative w-18 h-18 sm:w-20 sm:h-20 rounded-full p-0.5 border-2 border-slate-200 bg-white shadow-sm group-hover:scale-105 group-hover:border-slate-400 transition-all duration-300">
                        {podiumLeft.photo ? (
                          <div className="w-full h-full rounded-full overflow-hidden">
                            <img
                              src={podiumLeft.photo}
                              alt={podiumLeft.name}
                              referrerPolicy="no-referrer"
                              className={getPortraitImgClass(podiumLeft.photo)}
                              loading="lazy"
                            />
                          </div>
                        ) : (
                          <div className="w-full h-full rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center font-extrabold text-base sm:text-lg tracking-tight">
                            {getMemberInitials(podiumLeft.name)}
                          </div>
                        )}
                      </div>
                      <div className="w-2 h-2 rounded-full bg-emerald-500 mt-2 mb-1 shadow-2xs" />
                      <span className="text-[7px] sm:text-[9px] font-black uppercase tracking-tighter sm:tracking-normal text-[#B4232C] bg-red-50 px-1.5 sm:px-2 py-0.5 rounded-full border border-red-200/60 leading-tight max-w-full text-center">
                        {podiumLeft.role}
                      </span>
                      <h4 className="font-bold text-xs text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-0.5">
                        {podiumLeft.name}
                      </h4>
                      {podiumLeft.department && (
                        <p className="text-[9px] sm:text-[10px] font-medium text-slate-500 leading-tight mt-0.5 line-clamp-2">
                          {podiumLeft.department}
                        </p>
                      )}
                      {podiumLeft.session && (
                        <p className="text-[8.5px] sm:text-[9px] font-semibold text-slate-400 leading-tight mt-0.5 line-clamp-1">
                          {podiumLeft.session}
                        </p>
                      )}
                    </div>
                  )}

                  {podiumCenter && (
                    <div
                      onClick={() => setSelectedMember(podiumCenter)}
                      className="flex flex-col items-center flex-1 min-w-0 cursor-pointer group text-center -mt-3 z-10"
                    >
                      <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 border-2 border-[#B4232C] bg-white shadow-lg ring-4 ring-red-100 group-hover:scale-105 group-hover:ring-red-200 transition-all duration-300">
                        {podiumCenter.photo ? (
                          <div className="w-full h-full rounded-full overflow-hidden">
                            <img
                              src={podiumCenter.photo}
                              alt={podiumCenter.name}
                              referrerPolicy="no-referrer"
                              className={getPortraitImgClass(podiumCenter.photo)}
                              loading="lazy"
                            />
                          </div>
                        ) : (
                          <div className="w-full h-full rounded-full bg-red-50 text-[#B4232C] flex items-center justify-center font-black text-xl sm:text-2xl tracking-tight">
                            {getMemberInitials(podiumCenter.name)}
                          </div>
                        )}
                      </div>
                      <div className="w-2.5 h-2.5 rounded-full bg-[#B4232C] mt-2 mb-1 shadow-2xs" />
                      <span className="text-[8.5px] sm:text-[10px] font-black uppercase tracking-wider text-[#B4232C] bg-red-50 px-2 py-0.5 rounded-full border border-red-200/60 leading-tight max-w-full text-center">
                        {podiumCenter.role}
                      </span>
                      <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-1">
                        {podiumCenter.name}
                      </h4>
                      {podiumCenter.department && (
                        <p className="text-[9.5px] sm:text-[10.5px] font-medium text-slate-600 leading-tight mt-0.5 line-clamp-2">
                          {podiumCenter.department}
                        </p>
                      )}
                      {podiumCenter.session && (
                        <p className="text-[8.5px] sm:text-[9.5px] font-semibold text-slate-400 leading-tight mt-0.5 line-clamp-1">
                          {podiumCenter.session}
                        </p>
                      )}
                    </div>
                  )}

                  {podiumRight && (
                    <div
                      onClick={() => setSelectedMember(podiumRight)}
                      className="flex flex-col items-center flex-1 min-w-0 cursor-pointer group text-center"
                    >
                      <div className="relative w-18 h-18 sm:w-20 sm:h-20 rounded-full p-0.5 border-2 border-slate-200 bg-white shadow-sm group-hover:scale-105 group-hover:border-slate-400 transition-all duration-300">
                        {podiumRight.photo ? (
                          <div className="w-full h-full rounded-full overflow-hidden">
                            <img
                              src={podiumRight.photo}
                              alt={podiumRight.name}
                              referrerPolicy="no-referrer"
                              className={getPortraitImgClass(podiumRight.photo)}
                              loading="lazy"
                            />
                          </div>
                        ) : (
                          <div className="w-full h-full rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-extrabold text-base sm:text-lg tracking-tight">
                            {getMemberInitials(podiumRight.name)}
                          </div>
                        )}
                      </div>
                      <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 mb-1 shadow-2xs" />
                      <span className="text-[7px] sm:text-[9px] font-black uppercase tracking-tighter sm:tracking-normal text-[#B4232C] bg-red-50 px-1.5 sm:px-2 py-0.5 rounded-full border border-red-200/60 leading-tight max-w-full text-center">
                        {podiumRight.role}
                      </span>
                      <h4 className="font-bold text-xs text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-0.5">
                        {podiumRight.name}
                      </h4>
                      {podiumRight.department && (
                        <p className="text-[9px] sm:text-[10px] font-medium text-slate-500 leading-tight mt-0.5 line-clamp-2">
                          {podiumRight.department}
                        </p>
                      )}
                      {podiumRight.session && (
                        <p className="text-[8.5px] sm:text-[9px] font-semibold text-slate-400 leading-tight mt-0.5 line-clamp-1">
                          {podiumRight.session}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Additional Leadership Members (if Admin adds more) */}
                {extraLeadership.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap justify-center gap-4">
                    {extraLeadership.map((member) => (
                      <div
                        key={member.id}
                        onClick={() => setSelectedMember(member)}
                        className="flex flex-col items-center w-24 cursor-pointer group text-center"
                      >
                        <div className="w-16 h-16 rounded-full p-0.5 border-2 border-slate-200 bg-white shadow-sm overflow-hidden">
                          {member.photo ? (
                            <img
                              src={member.photo}
                              alt={member.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover rounded-full"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-full h-full rounded-full bg-red-50 text-[#B4232C] flex items-center justify-center font-extrabold text-sm">
                              {getMemberInitials(member.name)}
                            </div>
                          )}
                        </div>
                        <span className="text-[9px] font-bold uppercase tracking-tight text-slate-400 mt-1.5 line-clamp-1">
                          {member.role}
                        </span>
                        <h4 className="font-bold text-xs text-slate-900 group-hover:text-[#B4232C] leading-tight mt-0.5">
                          {member.name}
                        </h4>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 1. Core Team & Cabinet Leads Card */}
            {coreMembers.length > 0 && (
              <div
                id="mobile-team-cluster-areeba-khan"
                className="w-full max-w-lg mx-auto bg-white/95 backdrop-blur-sm rounded-3xl p-3.5 sm:p-5 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.06),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80 relative overflow-hidden"
              >
                {/* Category Header */}
                <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-slate-100 px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B4232C]" />
                    <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight">
                      Advisory &amp; Finance
                    </span>
                  </div>
                </div>

                {/* Core Team Cards */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  {coreMembers.map((member) => (
                    <div
                      key={member.id}
                      onClick={() => setSelectedMember(member)}
                      className="group flex flex-col items-center text-center cursor-pointer rounded-2xl sm:rounded-3xl p-2 sm:p-3 bg-white hover:bg-white border border-transparent transition-all duration-300 select-none"
                    >
                      <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 border-2 border-[#B4232C] bg-white shadow-lg ring-4 ring-red-100 group-hover:scale-105 group-hover:ring-red-200 transition-all duration-300">
                        {member.photo ? (
                          <div className="w-full h-full rounded-full overflow-hidden">
                            <img
                              src={member.photo}
                              alt={member.name}
                              referrerPolicy="no-referrer"
                              className={getPortraitImgClass(member.photo)}
                              loading="lazy"
                            />
                          </div>
                        ) : (
                          <div className="w-full h-full rounded-full bg-red-50 text-[#B4232C] flex items-center justify-center font-black text-xl sm:text-2xl tracking-tight">
                            {getMemberInitials(member.name)}
                          </div>
                        )}
                      </div>

                      <div className="w-2 h-2 rounded-full bg-[#B4232C] mt-2.5 mb-1.5 shadow-2xs" />
                      <span className="text-[8.5px] sm:text-[9.5px] font-black uppercase tracking-wider text-[#B4232C] bg-red-50 px-2 py-0.5 rounded-full border border-red-200/60 whitespace-nowrap">
                        {member.role}
                      </span>
                      <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-1.5">
                        {member.name}
                      </h4>
                      {member.department && (
                        <p className="text-[9.5px] sm:text-[10.5px] font-medium text-slate-600 leading-tight mt-0.5 line-clamp-2">
                          {member.department}
                        </p>
                      )}
                      {member.session && (
                        <p className="text-[8.5px] sm:text-[9.5px] font-semibold text-slate-400 leading-tight mt-0.5 line-clamp-1">
                          {member.session}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 1B. Executive Cabinet / Secretariat Card */}
            {secretariatMembers.length > 0 && (
              <div
                id="mobile-team-cluster-secretariat"
                className="w-full max-w-lg mx-auto bg-white/95 backdrop-blur-sm rounded-3xl p-3.5 sm:p-5 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.06),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80 relative overflow-hidden"
              >
                {/* Category Header */}
                <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-slate-100 px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B4232C]" />
                    <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight">
                      Secretariat
                    </span>
                  </div>
                </div>

                {/* Secretariat Cards */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  {secretariatMembers.map((member) => (
                    <div
                      key={member.id}
                      onClick={() => setSelectedMember(member)}
                      className="group flex flex-col items-center text-center cursor-pointer rounded-2xl sm:rounded-3xl p-2 sm:p-3 bg-white hover:bg-white border border-transparent transition-all duration-300 select-none"
                    >
                      <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 border-2 border-[#B4232C] bg-white shadow-lg ring-4 ring-red-100 group-hover:scale-105 group-hover:ring-red-200 transition-all duration-300">
                        {member.photo ? (
                          <div className="w-full h-full rounded-full overflow-hidden">
                            <img
                              src={member.photo}
                              alt={member.name}
                              referrerPolicy="no-referrer"
                              className={getPortraitImgClass(member.photo)}
                              loading="lazy"
                            />
                          </div>
                        ) : (
                          <div className="w-full h-full rounded-full bg-red-50 text-[#B4232C] flex items-center justify-center font-black text-xl sm:text-2xl tracking-tight">
                            {getMemberInitials(member.name)}
                          </div>
                        )}
                      </div>

                      <div className="w-2 h-2 rounded-full bg-[#B4232C] mt-2.5 mb-1.5 shadow-2xs" />
                      <span className="text-[8.5px] sm:text-[9.5px] font-black uppercase tracking-wider text-[#B4232C] bg-red-50 px-2 py-0.5 rounded-full border border-red-200/60 whitespace-nowrap">
                        {member.role}
                      </span>
                      <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-1.5">
                        {member.name}
                      </h4>
                      {member.department && (
                        <p className="text-[9.5px] sm:text-[10.5px] font-medium text-slate-600 leading-tight mt-0.5 line-clamp-2">
                          {member.department}
                        </p>
                      )}
                      {member.session && (
                        <p className="text-[8.5px] sm:text-[9.5px] font-semibold text-slate-400 leading-tight mt-0.5 line-clamp-1">
                          {member.session}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 1C. Emergency & Operations Wing Card */}
            {operationsMembers.length > 0 && (
              <div
                id="mobile-team-cluster-operations"
                className="w-full max-w-lg mx-auto bg-white/95 backdrop-blur-sm rounded-3xl p-3.5 sm:p-5 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.06),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80 relative overflow-hidden"
              >
                {/* Category Header */}
                <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-slate-100 px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B4232C]" />
                    <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight">
                      Media &amp; Advisory
                    </span>
                  </div>
                </div>

                {/* Operations Cards */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  {operationsMembers.map((member) => (
                    <div
                      key={member.id}
                      onClick={() => setSelectedMember(member)}
                      className="group flex flex-col items-center text-center cursor-pointer rounded-2xl sm:rounded-3xl p-2 sm:p-3 bg-white hover:bg-white border border-transparent transition-all duration-300 select-none"
                    >
                      <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 border-2 border-[#B4232C] bg-white shadow-lg ring-4 ring-red-100 group-hover:scale-105 group-hover:ring-red-200 transition-all duration-300">
                        {member.photo ? (
                          <div className="w-full h-full rounded-full overflow-hidden">
                            <img
                              src={member.photo}
                              alt={member.name}
                              referrerPolicy="no-referrer"
                              className={getPortraitImgClass(member.photo)}
                              loading="lazy"
                            />
                          </div>
                        ) : (
                          <div className="w-full h-full rounded-full bg-red-50 text-[#B4232C] flex items-center justify-center font-black text-xl sm:text-2xl tracking-tight">
                            {getMemberInitials(member.name)}
                          </div>
                        )}
                      </div>

                      <div className="w-2 h-2 rounded-full bg-[#B4232C] mt-2.5 mb-1.5 shadow-2xs" />
                      <span className="text-[8.5px] sm:text-[9.5px] font-black uppercase tracking-wider text-[#B4232C] bg-red-50 px-2 py-0.5 rounded-full border border-red-200/60 whitespace-nowrap">
                        {member.role}
                      </span>
                      <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-1.5">
                        {member.name}
                      </h4>
                      {member.department && (
                        <p className="text-[9.5px] sm:text-[10.5px] font-medium text-slate-600 leading-tight mt-0.5 line-clamp-2">
                          {member.department}
                        </p>
                      )}
                      {member.session && (
                        <p className="text-[8.5px] sm:text-[9.5px] font-semibold text-slate-400 leading-tight mt-0.5 line-clamp-1">
                          {member.session}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 1D. Media & Outreach Wing Card */}
            {outreachMembers.length > 0 && (
              <div
                id="mobile-team-cluster-outreach"
                className="w-full max-w-lg mx-auto bg-white/95 backdrop-blur-sm rounded-3xl p-3.5 sm:p-5 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.06),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80 relative overflow-hidden"
              >
                {/* Category Header */}
                <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-slate-100 px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B4232C]" />
                    <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight">
                      Blood Management Team
                    </span>
                  </div>
                </div>

                {/* Outreach Cards */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  {outreachMembers.map((member) => (
                    <div
                      key={member.id}
                      onClick={() => setSelectedMember(member)}
                      className="group flex flex-col items-center text-center cursor-pointer rounded-2xl sm:rounded-3xl p-2 sm:p-3 bg-white hover:bg-white border border-transparent transition-all duration-300 select-none"
                    >
                      <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 border-2 border-[#B4232C] bg-white shadow-lg ring-4 ring-red-100 group-hover:scale-105 group-hover:ring-red-200 transition-all duration-300">
                        {member.photo ? (
                          <div className="w-full h-full rounded-full overflow-hidden">
                            <img
                              src={member.photo}
                              alt={member.name}
                              referrerPolicy="no-referrer"
                              className={getPortraitImgClass(member.photo)}
                              loading="lazy"
                            />
                          </div>
                        ) : (
                          <div className="w-full h-full rounded-full bg-red-50 text-[#B4232C] flex items-center justify-center font-black text-xl sm:text-2xl tracking-tight">
                            {getMemberInitials(member.name)}
                          </div>
                        )}
                      </div>

                      <div className="w-2 h-2 rounded-full bg-[#B4232C] mt-2.5 mb-1.5 shadow-2xs" />
                      <span className="text-[8.5px] sm:text-[9.5px] font-black uppercase tracking-wider text-[#B4232C] bg-red-50 px-2 py-0.5 rounded-full border border-red-200/60 whitespace-nowrap">
                        {member.role}
                      </span>
                      <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-1.5">
                        {member.name}
                      </h4>
                      {member.department && (
                        <p className="text-[9.5px] sm:text-[10.5px] font-medium text-slate-600 leading-tight mt-0.5 line-clamp-2">
                          {member.department}
                        </p>
                      )}
                      {member.session && (
                        <p className="text-[8.5px] sm:text-[9.5px] font-semibold text-slate-400 leading-tight mt-0.5 line-clamp-1">
                          {member.session}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Extra 3 Mobile Podium Cards (9 Team Members, 3 per Card — matching Executive Leadership card style) */}
            {[
              { id: 'mobile-team-cluster-wing-1', title: 'Campus Operations Wing', members: wing1Members },
              { id: 'mobile-team-cluster-wing-2', title: 'Secretariat', members: wing2Members },
              { id: 'mobile-team-cluster-wing-3', title: 'Donor Outreach Wing', members: wing3Members },
            ].map(({ id, title, members }) => {
              if (members.length === 0) return null;
              const leftMember = members.length >= 3 ? members[0] : null;
              const centerMember = members.length >= 3 ? members[1] : members[0] || null;
              const rightMember =
                members.length >= 3 ? members[2] : members.length === 2 ? members[1] : null;
              const overflowMembers = members.slice(3);

              return (
                <div
                  key={id}
                  id={id}
                  className="w-full max-w-lg mx-auto bg-white/95 backdrop-blur-sm rounded-3xl p-3.5 sm:p-5 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.06),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80 relative overflow-hidden select-none"
                >
                  {/* Category Header */}
                  <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-slate-100 px-1">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#B4232C]" />
                      <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight">
                        {title}
                      </span>
                    </div>
                  </div>

                  {/* 3 Circular Portraits: Left, Center Spotlight, Right */}
                  <div className="flex items-end justify-center gap-2.5 sm:gap-4 my-2 px-1">
                    {leftMember && (
                      <div
                        onClick={() => setSelectedMember(leftMember)}
                        className="flex flex-col items-center flex-1 min-w-0 cursor-pointer group text-center"
                      >
                        <div className="relative w-18 h-18 sm:w-20 sm:h-20 rounded-full p-0.5 border-2 border-slate-200 bg-white shadow-sm group-hover:scale-105 group-hover:border-slate-400 transition-all duration-300">
                          {leftMember.photo ? (
                            <div className="w-full h-full rounded-full overflow-hidden">
                              <img
                                src={leftMember.photo}
                                alt={leftMember.name}
                                referrerPolicy="no-referrer"
                                className={getPortraitImgClass(leftMember.photo)}
                                loading="lazy"
                              />
                            </div>
                          ) : (
                            <div className="w-full h-full rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center font-extrabold text-base sm:text-lg tracking-tight">
                              {getMemberInitials(leftMember.name)}
                            </div>
                          )}
                        </div>
                        <div className="w-2 h-2 rounded-full bg-emerald-500 mt-2 mb-1 shadow-2xs" />
                        <span className="text-[7px] sm:text-[9px] font-black uppercase tracking-tighter sm:tracking-normal text-[#B4232C] bg-red-50 px-1.5 sm:px-2 py-0.5 rounded-full border border-red-200/60 leading-tight max-w-full text-center">
                          {leftMember.role}
                        </span>
                        <h4 className="font-bold text-xs text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-0.5">
                          {leftMember.name}
                        </h4>
                        {leftMember.department && (
                          <p className="text-[9px] sm:text-[10px] font-medium text-slate-500 leading-tight mt-0.5 line-clamp-2">
                            {leftMember.department}
                          </p>
                        )}
                        {leftMember.session && (
                          <p className="text-[8.5px] sm:text-[9px] font-semibold text-slate-400 leading-tight mt-0.5 line-clamp-1">
                            {leftMember.session}
                          </p>
                        )}
                      </div>
                    )}

                    {centerMember && (
                      <div
                        onClick={() => setSelectedMember(centerMember)}
                        className="flex flex-col items-center flex-1 min-w-0 cursor-pointer group text-center -mt-3 z-10"
                      >
                        <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 border-2 border-[#B4232C] bg-white shadow-lg ring-4 ring-red-100 group-hover:scale-105 group-hover:ring-red-200 transition-all duration-300">
                          {centerMember.photo ? (
                            <div className="w-full h-full rounded-full overflow-hidden">
                              <img
                                src={centerMember.photo}
                                alt={centerMember.name}
                                referrerPolicy="no-referrer"
                                className={getPortraitImgClass(centerMember.photo)}
                                loading="lazy"
                              />
                            </div>
                          ) : (
                            <div className="w-full h-full rounded-full bg-red-50 text-[#B4232C] flex items-center justify-center font-black text-xl sm:text-2xl tracking-tight">
                              {getMemberInitials(centerMember.name)}
                            </div>
                          )}
                        </div>
                        <div className="w-2.5 h-2.5 rounded-full bg-[#B4232C] mt-2 mb-1 shadow-2xs" />
                        <span className="text-[8.5px] sm:text-[10px] font-black uppercase tracking-wider text-[#B4232C] bg-red-50 px-2 py-0.5 rounded-full border border-red-200/60 leading-tight max-w-full text-center">
                          {centerMember.role}
                        </span>
                        <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-1">
                          {centerMember.name}
                        </h4>
                        {centerMember.department && (
                          <p className="text-[9.5px] sm:text-[10.5px] font-medium text-slate-600 leading-tight mt-0.5 line-clamp-2">
                            {centerMember.department}
                          </p>
                        )}
                        {centerMember.session && (
                          <p className="text-[8.5px] sm:text-[9.5px] font-semibold text-slate-400 leading-tight mt-0.5 line-clamp-1">
                            {centerMember.session}
                          </p>
                        )}
                      </div>
                    )}

                    {rightMember && (
                      <div
                        onClick={() => setSelectedMember(rightMember)}
                        className="flex flex-col items-center flex-1 min-w-0 cursor-pointer group text-center"
                      >
                        <div className="relative w-18 h-18 sm:w-20 sm:h-20 rounded-full p-0.5 border-2 border-slate-200 bg-white shadow-sm group-hover:scale-105 group-hover:border-slate-400 transition-all duration-300">
                          {rightMember.photo ? (
                            <div className="w-full h-full rounded-full overflow-hidden">
                              <img
                                src={rightMember.photo}
                                alt={rightMember.name}
                                referrerPolicy="no-referrer"
                                className={getPortraitImgClass(rightMember.photo)}
                                loading="lazy"
                              />
                            </div>
                          ) : (
                            <div className="w-full h-full rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-extrabold text-base sm:text-lg tracking-tight">
                              {getMemberInitials(rightMember.name)}
                            </div>
                          )}
                        </div>
                        <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 mb-1 shadow-2xs" />
                        <span className="text-[7px] sm:text-[9px] font-black uppercase tracking-tighter sm:tracking-normal text-[#B4232C] bg-red-50 px-1.5 sm:px-2 py-0.5 rounded-full border border-red-200/60 leading-tight max-w-full text-center">
                          {rightMember.role}
                        </span>
                        <h4 className="font-bold text-xs text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-0.5">
                          {rightMember.name}
                        </h4>
                        {rightMember.department && (
                          <p className="text-[9px] sm:text-[10px] font-medium text-slate-500 leading-tight mt-0.5 line-clamp-2">
                            {rightMember.department}
                          </p>
                        )}
                        {rightMember.session && (
                          <p className="text-[8.5px] sm:text-[9px] font-semibold text-slate-400 leading-tight mt-0.5 line-clamp-1">
                            {rightMember.session}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Additional Members (if Admin adds more than 3) */}
                  {overflowMembers.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap justify-center gap-4">
                      {overflowMembers.map((member) => (
                        <div
                          key={member.id}
                          onClick={() => setSelectedMember(member)}
                          className="flex flex-col items-center w-24 cursor-pointer group text-center"
                        >
                          <div className="w-16 h-16 rounded-full p-0.5 border-2 border-slate-200 bg-white shadow-sm overflow-hidden">
                            {member.photo ? (
                              <img
                                src={member.photo}
                                alt={member.name}
                                referrerPolicy="no-referrer"
                                className={getPortraitImgClass(member.photo)}
                                loading="lazy"
                              />
                            ) : (
                              <div className="w-full h-full rounded-full bg-red-50 text-[#B4232C] flex items-center justify-center font-extrabold text-sm">
                                {getMemberInitials(member.name)}
                              </div>
                            )}
                          </div>
                          <span className="text-[9px] font-bold uppercase tracking-tight text-slate-400 mt-1.5 line-clamp-1">
                            {member.role}
                          </span>
                          <h4 className="font-bold text-xs text-slate-900 group-hover:text-[#B4232C] leading-tight mt-0.5">
                            {member.name}
                          </h4>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

          </div>

          {/* Desktop Executive Leadership Card */}
          {leadershipMembers.length > 0 && (
            <div className="hidden md:block max-w-3xl mx-auto mb-10 bg-white/95 backdrop-blur-sm rounded-3xl p-6 sm:p-7 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.06),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 px-1">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#B4232C]" />
                  <span className="font-extrabold text-lg sm:text-xl text-slate-900 tracking-tight">
                    Executive Leadership
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200/60">
                  Society Leadership &amp; Mentorship
                </span>
              </div>

              <div className="flex items-end justify-center gap-6 sm:gap-10 my-2">
                {podiumLeft && (
                  <div
                    onClick={() => setSelectedMember(podiumLeft)}
                    className="flex flex-col items-center flex-1 cursor-pointer group text-center"
                  >
                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full p-0.5 border-2 border-slate-200 bg-white shadow-sm group-hover:scale-105 group-hover:border-slate-400 transition-all duration-300">
                      {podiumLeft.photo ? (
                        <div className="w-full h-full rounded-full overflow-hidden">
                          <img
                            src={podiumLeft.photo}
                            alt={podiumLeft.name}
                            referrerPolicy="no-referrer"
                            className={getPortraitImgClass(podiumLeft.photo)}
                            loading="lazy"
                          />
                        </div>
                      ) : (
                        <div className="w-full h-full rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center font-extrabold text-xl sm:text-2xl tracking-tight">
                          {getMemberInitials(podiumLeft.name)}
                        </div>
                      )}
                    </div>
                    <div className="w-2 h-2 rounded-full bg-emerald-500 mt-2.5 mb-1 shadow-2xs" />
                    <span className="text-[10px] font-bold uppercase tracking-tight text-[#B4232C] bg-red-50 px-2 py-0.5 rounded-full border border-red-200/60">
                      {podiumLeft.role}
                    </span>
                    <h4 className="font-bold text-sm text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-1">
                      {podiumLeft.name}
                    </h4>
                    <p className="text-[10px] text-slate-500 font-medium line-clamp-1 mt-0.5">
                      {podiumLeft.department}
                    </p>
                    <div className="flex items-center gap-1.5 mt-2" onClick={(e) => e.stopPropagation()}>
                      <a href={podiumLeft.linkedin || '#'} target="_blank" rel="noopener noreferrer" className="w-6 h-6 rounded-full bg-slate-100 hover:bg-[#0077B5] hover:text-white text-slate-400 flex items-center justify-center transition-all">
                        <Linkedin className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                )}

                {podiumCenter && (
                  <div
                    onClick={() => setSelectedMember(podiumCenter)}
                    className="flex flex-col items-center flex-1 cursor-pointer group text-center -mt-4 z-10"
                  >
                    <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full p-1 border-2 border-[#B4232C] bg-white shadow-lg ring-4 ring-red-100 group-hover:scale-105 group-hover:ring-red-200 transition-all duration-300">
                      {podiumCenter.photo ? (
                        <div className="w-full h-full rounded-full overflow-hidden">
                          <img
                            src={podiumCenter.photo}
                            alt={podiumCenter.name}
                            referrerPolicy="no-referrer"
                            className={getPortraitImgClass(podiumCenter.photo)}
                            loading="lazy"
                          />
                        </div>
                      ) : (
                        <div className="w-full h-full rounded-full bg-red-50 text-[#B4232C] flex items-center justify-center font-black text-2xl sm:text-3xl tracking-tight">
                          {getMemberInitials(podiumCenter.name)}
                        </div>
                      )}
                    </div>
                    <div className="w-2.5 h-2.5 rounded-full bg-[#B4232C] mt-2.5 mb-1 shadow-2xs" />
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#B4232C] bg-red-50 px-2.5 py-0.5 rounded-full border border-red-200/60">
                      {podiumCenter.role}
                    </span>
                    <h4 className="font-extrabold text-sm sm:text-base text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-1">
                      {podiumCenter.name}
                    </h4>
                    <p className="text-[11px] text-slate-600 font-semibold line-clamp-1 mt-0.5">
                      {podiumCenter.department}
                    </p>
                    <div className="flex items-center gap-1.5 mt-2" onClick={(e) => e.stopPropagation()}>
                      <a href={podiumCenter.linkedin || '#'} target="_blank" rel="noopener noreferrer" className="w-6 h-6 rounded-full bg-slate-100 hover:bg-[#0077B5] hover:text-white text-slate-500 shadow-2xs flex items-center justify-center transition-all">
                        <Linkedin className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                )}

                {podiumRight && (
                  <div
                    onClick={() => setSelectedMember(podiumRight)}
                    className="flex flex-col items-center flex-1 cursor-pointer group text-center"
                  >
                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full p-0.5 border-2 border-slate-200 bg-white shadow-sm group-hover:scale-105 group-hover:border-slate-400 transition-all duration-300">
                      {podiumRight.photo ? (
                        <div className="w-full h-full rounded-full overflow-hidden">
                          <img
                            src={podiumRight.photo}
                            alt={podiumRight.name}
                            referrerPolicy="no-referrer"
                            className={getPortraitImgClass(podiumRight.photo)}
                            loading="lazy"
                          />
                        </div>
                      ) : (
                        <div className="w-full h-full rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-extrabold text-xl sm:text-2xl tracking-tight">
                          {getMemberInitials(podiumRight.name)}
                        </div>
                      )}
                    </div>
                    <div className="w-2 h-2 rounded-full bg-blue-500 mt-2.5 mb-1 shadow-2xs" />
                    <span className="text-[10px] font-bold uppercase tracking-tight text-[#B4232C] bg-red-50 px-2 py-0.5 rounded-full border border-red-200/60">
                      {podiumRight.role}
                    </span>
                    <h4 className="font-bold text-sm text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-1">
                      {podiumRight.name}
                    </h4>
                    <p className="text-[10px] text-slate-500 font-medium line-clamp-1 mt-0.5">
                      {podiumRight.department}
                    </p>
                    <div className="flex items-center gap-1.5 mt-2" onClick={(e) => e.stopPropagation()}>
                      <a href={podiumRight.linkedin || '#'} target="_blank" rel="noopener noreferrer" className="w-6 h-6 rounded-full bg-slate-100 hover:bg-[#0077B5] hover:text-white text-slate-400 flex items-center justify-center transition-all">
                        <Linkedin className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {extraLeadership.length > 0 && (
                <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-start justify-center gap-8">
                  {extraLeadership.map((member) => (
                    <div
                      key={member.id}
                      onClick={() => setSelectedMember(member)}
                      className="flex flex-col items-center w-36 cursor-pointer group text-center"
                    >
                      <div className="relative w-20 h-20 rounded-full p-0.5 border-2 border-slate-200 bg-white shadow-sm group-hover:scale-105 group-hover:border-[#B4232C] transition-all duration-300 overflow-hidden">
                        {member.photo ? (
                          <img
                            src={member.photo}
                            alt={member.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover rounded-full"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full rounded-full bg-red-50 text-[#B4232C] flex items-center justify-center font-extrabold text-xl">
                            {getMemberInitials(member.name)}
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-tight text-slate-400 mt-2.5">
                        {member.role}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-0.5">
                        {member.name}
                      </h4>
                      <p className="text-[10px] text-slate-500 font-medium line-clamp-1 mt-0.5">
                        {member.department}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* 4B. DESKTOP VIEW: Dynamic Core Team Grid                 */}
          {/* ======================================================== */}
          {coreMembers.length > 0 && (
            <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-7 items-stretch">
              {coreMembers.map((member) => (
                <div
                  key={member.id}
                  onClick={() => setSelectedMember(member)}
                  className="group relative bg-white rounded-3xl p-5 sm:p-6 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.05),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80 hover:border-red-200 hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between items-center text-center cursor-pointer overflow-hidden"
                  id={`team-card-${member.id}`}
                >
                  {/* Top Subtle Hover Accent Bar */}
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#B4232C] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                  {/* Member Portrait / Initials Emblem */}
                  <div className="relative w-full aspect-[4/4] rounded-2xl overflow-hidden mb-4 bg-gradient-to-b from-[#FDEEE9] to-[#FDF4F0] flex items-center justify-center select-none">
                    {/* Red Doodle Sparks/Heart accent */}
                    <div className="absolute top-2.5 right-2.5 z-20 pointer-events-none opacity-85 group-hover:scale-110 group-hover:opacity-100 transition-transform">
                      {member.doodleType === 'heart' ? (
                        <svg className="w-5 h-5 text-[#B4232C]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5 text-[#B4232C]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                          <line x1="12" y1="3" x2="12" y2="7" />
                          <line x1="6" y1="6" x2="9" y2="9" />
                          <line x1="3" y1="12" x2="7" y2="12" />
                        </svg>
                      )}
                    </div>

                    {member.photo ? (
                      <>
                        <img
                          src={member.photo}
                          alt={member.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 ease-out"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-2.5 p-4">
                        <div className="w-24 h-24 rounded-full bg-white/95 border-2 border-[#B4232C]/20 shadow-md ring-4 ring-red-100/70 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                          <span className="font-black text-2xl sm:text-3xl text-[#B4232C] tracking-tight">
                            {getMemberInitials(member.name)}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#B4232C]/80 bg-white/85 px-2.5 py-0.5 rounded-full border border-red-200/60">
                          {member.bloodGroup} Donor
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Member Details */}
                  <div className="w-full">
                    <h3 className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight group-hover:text-[#B4232C] transition-colors leading-snug">
                      {member.name}
                    </h3>
                    <p className="text-xs sm:text-sm font-medium text-slate-500 mt-0.5">
                      {member.role}
                    </p>
                  </div>

                  {/* Social Media Link Buttons */}
                  <div className="flex items-center justify-center gap-2 mt-4 pt-3 border-t border-slate-100 w-full" onClick={(e) => e.stopPropagation()}>
                    <a
                      href={member.linkedin || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Connect with ${member.name} on LinkedIn`}
                      className="w-7 h-7 rounded-full bg-slate-50 hover:bg-[#0077B5] text-slate-400 hover:text-white border border-slate-200/80 flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                    >
                      <Linkedin className="w-3.5 h-3.5" />
                    </a>

                    <a
                      href={member.instagram || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Follow ${member.name} on Instagram`}
                      className="w-7 h-7 rounded-full bg-slate-50 hover:bg-gradient-to-tr hover:from-amber-500 hover:via-rose-500 hover:to-purple-600 text-slate-400 hover:text-white border border-slate-200/80 flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                    >
                      <Instagram className="w-3.5 h-3.5" />
                    </a>

                    <a
                      href={member.twitter || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Follow ${member.name} on X`}
                      className="w-7 h-7 rounded-full bg-slate-50 hover:bg-slate-900 text-slate-400 hover:text-white border border-slate-200/80 flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                    >
                      <XIcon className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Desktop Executive Secretariat Row */}
          {secretariatMembers.length > 0 && (
            <div className="hidden md:block mt-10">
              <div className="flex items-center justify-center gap-2 mb-5">
                <span className="w-2 h-2 rounded-full bg-[#B4232C]" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Executive Cabinet &amp; Secretariat
                </span>
              </div>
              <div className="flex flex-wrap justify-center gap-6 sm:gap-7">
                {secretariatMembers.map((member) => (
                  <div
                    key={member.id}
                    onClick={() => setSelectedMember(member)}
                    className="w-64 group relative bg-white rounded-3xl p-5 sm:p-6 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.05),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80 hover:border-red-200 hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between items-center text-center cursor-pointer overflow-hidden"
                    id={`team-card-${member.id}`}
                  >
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#B4232C] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                    <div className="relative w-full aspect-[4/4] rounded-2xl overflow-hidden mb-4 bg-gradient-to-b from-[#FDEEE9] to-[#FDF4F0] flex items-center justify-center select-none">
                      {member.photo ? (
                        <>
                          <img
                            src={member.photo}
                            alt={member.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 ease-out"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
                        </>
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-2.5 p-4">
                          <div className="w-24 h-24 rounded-full bg-white/95 border-2 border-[#B4232C]/20 shadow-md ring-4 ring-red-100/70 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                            <span className="font-black text-2xl sm:text-3xl text-[#B4232C] tracking-tight">
                              {getMemberInitials(member.name)}
                            </span>
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#B4232C]/80 bg-white/85 px-2.5 py-0.5 rounded-full border border-red-200/60">
                            {member.bloodGroup} Donor
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="w-full">
                      <h3 className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight group-hover:text-[#B4232C] transition-colors leading-snug">
                        {member.name}
                      </h3>
                      <p className="text-xs sm:text-sm font-medium text-slate-500 mt-0.5">
                        {member.role}
                      </p>
                    </div>

                    <div className="flex items-center justify-center gap-2 mt-4 pt-3 border-t border-slate-100 w-full" onClick={(e) => e.stopPropagation()}>
                      <a
                        href={member.linkedin || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Connect with ${member.name} on LinkedIn`}
                        className="w-7 h-7 rounded-full bg-slate-50 hover:bg-[#0077B5] text-slate-400 hover:text-white border border-slate-200/80 flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                      >
                        <Linkedin className="w-3.5 h-3.5" />
                      </a>

                      <a
                        href={member.instagram || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Follow ${member.name} on Instagram`}
                        className="w-7 h-7 rounded-full bg-slate-50 hover:bg-gradient-to-tr hover:from-amber-500 hover:via-rose-500 hover:to-purple-600 text-slate-400 hover:text-white border border-slate-200/80 flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                      >
                        <Instagram className="w-3.5 h-3.5" />
                      </a>

                      <a
                        href={member.twitter || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Follow ${member.name} on X`}
                        className="w-7 h-7 rounded-full bg-slate-50 hover:bg-slate-900 text-slate-400 hover:text-white border border-slate-200/80 flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                      >
                        <XIcon className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Desktop Operations & Outreach Wings Row */}
          {(operationsMembers.length > 0 || outreachMembers.length > 0) && (
            <div className="hidden md:block mt-10">
              <div className="flex items-center justify-center gap-2 mb-5">
                <span className="w-2 h-2 rounded-full bg-[#B4232C]" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Media, Advisory &amp; BMT Directorate
                </span>
              </div>
              <div className="flex flex-wrap justify-center gap-6 sm:gap-7">
                {[...operationsMembers, ...outreachMembers].map((member) => (
                  <div
                    key={member.id}
                    onClick={() => setSelectedMember(member)}
                    className="w-64 group relative bg-white rounded-3xl p-5 sm:p-6 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.05),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80 hover:border-red-200 hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between items-center text-center cursor-pointer overflow-hidden"
                    id={`team-card-${member.id}`}
                  >
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#B4232C] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                    <div className="relative w-full aspect-[4/4] rounded-2xl overflow-hidden mb-4 bg-gradient-to-b from-[#FDEEE9] to-[#FDF4F0] flex items-center justify-center select-none">
                      {member.photo ? (
                        <>
                          <img
                            src={member.photo}
                            alt={member.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 ease-out"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
                        </>
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-2.5 p-4">
                          <div className="w-24 h-24 rounded-full bg-white/95 border-2 border-[#B4232C]/20 shadow-md ring-4 ring-red-100/70 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                            <span className="font-black text-2xl sm:text-3xl text-[#B4232C] tracking-tight">
                              {getMemberInitials(member.name)}
                            </span>
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#B4232C]/80 bg-white/85 px-2.5 py-0.5 rounded-full border border-red-200/60">
                            {member.bloodGroup} Donor
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="w-full">
                      <h3 className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight group-hover:text-[#B4232C] transition-colors leading-snug">
                        {member.name}
                      </h3>
                      <p className="text-xs sm:text-sm font-medium text-slate-500 mt-0.5">
                        {member.role}
                      </p>
                    </div>

                    <div className="flex items-center justify-center gap-2 mt-4 pt-3 border-t border-slate-100 w-full" onClick={(e) => e.stopPropagation()}>
                      <a
                        href={member.linkedin || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Connect with ${member.name} on LinkedIn`}
                        className="w-7 h-7 rounded-full bg-slate-50 hover:bg-[#0077B5] text-slate-400 hover:text-white border border-slate-200/80 flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                      >
                        <Linkedin className="w-3.5 h-3.5" />
                      </a>

                      <a
                        href={member.instagram || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Follow ${member.name} on Instagram`}
                        className="w-7 h-7 rounded-full bg-slate-50 hover:bg-gradient-to-tr hover:from-amber-500 hover:via-rose-500 hover:to-purple-600 text-slate-400 hover:text-white border border-slate-200/80 flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                      >
                        <Instagram className="w-3.5 h-3.5" />
                      </a>

                      <a
                        href={member.twitter || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Follow ${member.name} on X`}
                        className="w-7 h-7 rounded-full bg-slate-50 hover:bg-slate-900 text-slate-400 hover:text-white border border-slate-200/80 flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                      >
                        <XIcon className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Desktop Society Operational Wings (Campus Operations, Hospital Liaison, Donor Outreach) */}
          {[
            { id: 'desktop-wing-1', title: 'Campus Operations Wing', members: wing1Members },
            { id: 'desktop-wing-2', title: 'Secretariat', members: wing2Members },
            { id: 'desktop-wing-3', title: 'Donor Outreach Wing', members: wing3Members },
          ].map(({ id, title, members }) => {
            if (members.length === 0) return null;
            return (
              <div key={id} id={id} className="hidden md:block mt-10">
                <div className="flex items-center justify-center gap-2 mb-5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#B4232C]" />
                  <span className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
                    {title}
                  </span>
                </div>
                <div className="flex flex-wrap justify-center gap-6 sm:gap-7">
                  {members.map((member) => (
                    <div
                      key={member.id}
                      onClick={() => setSelectedMember(member)}
                      className="w-64 group relative bg-white rounded-3xl p-5 sm:p-6 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.05),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80 hover:border-red-200 hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between items-center text-center cursor-pointer overflow-hidden"
                      id={`team-card-${member.id}`}
                    >
                      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#B4232C] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                      <div className="relative w-full aspect-[4/4] rounded-2xl overflow-hidden mb-4 bg-gradient-to-b from-[#FDEEE9] to-[#FDF4F0] flex items-center justify-center select-none">
                        {member.photo ? (
                          <>
                            <img
                              src={member.photo}
                              alt={member.name}
                              referrerPolicy="no-referrer"
                              className={`${getPortraitImgClass(member.photo)} group-hover:scale-105 transition-transform duration-500 ease-out`}
                              loading="lazy"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
                          </>
                        ) : (
                          <div className="flex flex-col items-center justify-center gap-2.5 p-4">
                            <div className="w-24 h-24 rounded-full bg-white/95 border-2 border-[#B4232C]/20 shadow-md ring-4 ring-red-100/70 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                              <span className="font-black text-2xl sm:text-3xl text-[#B4232C] tracking-tight">
                                {getMemberInitials(member.name)}
                              </span>
                            </div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#B4232C]/80 bg-white/85 px-2.5 py-0.5 rounded-full border border-red-200/60">
                              {member.bloodGroup} Donor
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="w-full">
                        <span className="inline-block text-[10px] font-black uppercase tracking-wider text-[#B4232C] bg-red-50 px-2.5 py-0.5 rounded-full border border-red-200/60 mb-1.5">
                          {member.role}
                        </span>
                        <h3 className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight group-hover:text-[#B4232C] transition-colors leading-snug">
                          {member.name}
                        </h3>
                        <p className="text-xs font-medium text-slate-500 mt-0.5 line-clamp-1">
                          {member.department}
                        </p>
                      </div>

                      <div className="flex items-center justify-center gap-2 mt-4 pt-3 border-t border-slate-100 w-full" onClick={(e) => e.stopPropagation()}>
                        <a
                          href={member.linkedin || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Connect with ${member.name} on LinkedIn`}
                          className="w-7 h-7 rounded-full bg-slate-50 hover:bg-[#0077B5] text-slate-400 hover:text-white border border-slate-200/80 flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                        >
                          <Linkedin className="w-3.5 h-3.5" />
                        </a>

                        <a
                          href={member.instagram || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Follow ${member.name} on Instagram`}
                          className="w-7 h-7 rounded-full bg-slate-50 hover:bg-gradient-to-tr hover:from-amber-500 hover:via-rose-500 hover:to-purple-600 text-slate-400 hover:text-white border border-slate-200/80 flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                        >
                          <Instagram className="w-3.5 h-3.5" />
                        </a>

                        <a
                          href={member.twitter || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Follow ${member.name} on X`}
                          className="w-7 h-7 rounded-full bg-slate-50 hover:bg-slate-900 text-slate-400 hover:text-white border border-slate-200/80 flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                        >
                          <XIcon className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

        </div>
      </section>

      {/* ======================================================== */}
      {/* 5. JOIN OUR MISSION SECTION (From About Page)            */}
      {/* ======================================================== */}
      <section className="pb-16 sm:pb-24 pt-6 bg-[#FAF9F7]" id="join-mission-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="rounded-3xl bg-white border border-slate-200/90 shadow-sm relative overflow-hidden flex flex-col md:flex-row items-stretch min-h-[300px]">
            {/* Left Photo Area with "Real People. Real Impact." cursive overlay */}
            <div className="relative md:w-5/12 lg:w-5/12 min-h-[240px] sm:min-h-[280px] md:min-h-[320px] overflow-hidden shrink-0">
              <img
                src={bloodDonorArmImg}
                alt="Blood donor arm with red stress ball and IV tubing"
                className="w-full h-full object-cover object-[25%_center]"
              />
              {/* Soft dark vignette on the left for text readability */}
              <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent pointer-events-none" />
              {/* Seamless fade to white towards the content on the right (desktop) */}
              <div className="hidden md:block absolute inset-y-0 right-0 w-28 lg:w-40 bg-gradient-to-r from-transparent via-white/80 to-white pointer-events-none" />
              {/* Fade to white on mobile bottom */}
              <div className="md:hidden absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white to-transparent pointer-events-none" />

              {/* Handwritten script overlay: "Real People. Real Impact." with heart flourish */}
              <div className="absolute inset-y-0 left-0 flex flex-col justify-center pl-6 sm:pl-8 lg:pl-10 text-white select-none pointer-events-none z-10">
                <div className="-rotate-6 transform origin-bottom-left space-y-0.5">
                  <span className="block font-['Caveat',cursive] text-3xl sm:text-4xl lg:text-5xl font-bold tracking-wide text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)] leading-none">
                    Real People.
                  </span>
                  <span className="block font-['Caveat',cursive] text-3xl sm:text-4xl lg:text-5xl font-bold tracking-wide text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)] leading-none">
                    Real Impact.
                  </span>

                  {/* Underline flourish leading to delicate heart */}
                  <div className="flex items-center gap-1.5 pt-1 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]">
                    <svg
                      className="w-16 sm:w-20 h-4 text-white"
                      viewBox="0 0 70 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    >
                      <path d="M 4 12 C 22 17, 45 14, 66 5" />
                    </svg>
                    <svg
                      className="w-4 h-4 sm:w-5 sm:h-5 text-white"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Middle Content Column */}
            <div className="flex-1 p-6 sm:p-10 lg:p-12 flex flex-col justify-center items-start text-left relative z-10 space-y-3 sm:space-y-4 max-w-2xl">
              <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.2em] text-[#B4232C]">
                JOIN OUR MISSION
              </span>
              <h3 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight leading-tight">
                Be a Part of Something Bigger
              </h3>
              <p className="text-xs sm:text-sm lg:text-[15px] text-slate-600 leading-relaxed font-normal">
                Whether you donate, volunteer or simply spread the word — you help us save lives. Together, we can build a healthier and stronger community.
              </p>
              <div className="pt-2 flex items-center gap-3 flex-wrap">
                <button
                  onClick={() => navigate('volunteers')}
                  className="inline-flex items-center gap-2 bg-[#B4232C] hover:bg-[#8F1D25] text-white font-bold text-xs sm:text-sm px-6 sm:px-7 py-3 rounded-xl transition-all shadow-md shadow-red-900/15 hover:gap-3 active:scale-95 group cursor-pointer"
                  id="team-get-involved-btn"
                >
                  <span>Get Involved</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
                <button
                  onClick={() => navigate('become-donor')}
                  className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm px-5 py-3 rounded-xl border border-slate-200 transition-all active:scale-95 cursor-pointer"
                  id="team-become-donor-btn"
                >
                  <Heart className="w-4 h-4 text-[#B4232C] fill-[#B4232C]" />
                  <span>Become a Donor</span>
                </button>
              </div>
            </div>

            {/* Right Ribbon Heart Artistic Graphic */}
            <div className="absolute right-0 bottom-0 top-0 w-40 sm:w-64 lg:w-80 pointer-events-none opacity-85 sm:opacity-95 flex items-center justify-end overflow-hidden z-0">
              <svg
                viewBox="0 0 280 200"
                className="w-full h-full text-[#E11D48] translate-x-4 sm:translate-x-2"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M 0 170 C 50 185, 95 180, 135 155 C 160 140, 172 118, 176 90 C 182 60, 168 40, 148 44 C 128 48, 122 70, 130 96 C 144 135, 182 165, 208 155 C 230 146, 248 120, 245 88 C 242 58, 222 44, 202 48 C 188 52, 178 70, 180 92 C 183 124, 208 160, 242 168 C 265 174, 280 155, 300 130" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 6. TEAM MEMBER PROFILE MODAL                            */}
      {/* ======================================================== */}
      {selectedMember && (
        <Modal
          isOpen={!!selectedMember}
          onClose={() => setSelectedMember(null)}
          title={selectedMember.name}
          size="md"
        >
          <div className="space-y-5 text-left">
            {/* Header with Photo and Quick Info */}
            <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
              {selectedMember.photo ? (
                <img
                  src={selectedMember.photo}
                  alt={selectedMember.name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-2xl object-cover ring-2 ring-red-100 shadow-sm shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-red-50 text-[#B4232C] flex items-center justify-center font-black text-xl ring-2 ring-red-100 shadow-sm shrink-0">
                  {getMemberInitials(selectedMember.name)}
                </div>
              )}
              <div>
                <h4 className="text-lg font-black text-slate-900 leading-tight">
                  {selectedMember.name}
                </h4>
                <p className="text-xs font-semibold text-[#B4232C] mt-0.5">
                  {selectedMember.role}
                </p>
                <div className="flex items-center gap-2 mt-1.5">
                  <BloodGroupBadge group={selectedMember.bloodGroup} size="sm" variant="solid" />
                  <span className="text-[11px] text-slate-500 font-medium">
                    {selectedMember.session}
                  </span>
                </div>
              </div>
            </div>

            {/* Department */}
            <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200/70">
              <GraduationCap className="w-4 h-4 text-[#B4232C] shrink-0" />
              <span>{selectedMember.department}</span>
            </div>

            {/* Bio */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Executive Responsibilities
              </h5>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {selectedMember.bio}
              </p>
            </div>

            {/* Contact Details */}
            <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
              <a
                href={`mailto:${selectedMember.email}`}
                className="flex items-center gap-2 text-slate-700 hover:text-[#B4232C] transition-colors p-2 rounded-lg hover:bg-red-50/50"
              >
                <Mail className="w-4 h-4 text-slate-400" />
                <span>{selectedMember.email}</span>
              </a>

              <a
                href={`tel:${selectedMember.phone}`}
                className="flex items-center gap-2 text-slate-700 hover:text-[#B4232C] transition-colors p-2 rounded-lg hover:bg-red-50/50"
              >
                <Phone className="w-4 h-4 text-slate-400" />
                <span>{selectedMember.phone}</span>
              </a>
            </div>

            {/* Modal Actions */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Close
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedMember(null);
                  navigate('volunteers');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B4232C] hover:bg-[#8F1D25] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                <span>Work with {selectedMember.name.split(' ')[0]}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </Modal>
      )}

    </div>
  );
};
