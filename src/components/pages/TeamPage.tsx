import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../common/Modal';
import { BloodGroupBadge } from '../common/BloodGroupBadge';
import {
  Heart,
  Droplets,
  ArrowRight,
  ShieldCheck,
  Mail,
  Phone,
  Linkedin,
  Instagram,
  Sparkles,
  MapPin,
  GraduationCap,
  X
} from 'lucide-react';
import heartInHandsImg from '../../assets/images/heart_in_hands.webp';
import bloodDonorArmImg from '../../assets/images/blood_donor_arm.webp';
import uetBloodCampImg from '../../assets/images/uet_blood_camp.webp';
import bdsVolunteersImg from '../../assets/images/bds_team_volunteers.webp';
import uetAwarenessRallyImg from '../../assets/images/uet_awareness_rally.webp';
import emergencyTransitImg from '../../assets/images/emergency_blood_transit.webp';
import uetCampusTowerImg from '../../assets/images/uet_campus_tower.webp';

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  department: string;
  session: string;
  bloodGroup: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
  photo: string;
  activityPhoto1: string;
  activityPhoto2: string;
  haloColor: string;
  bio: string;
  email: string;
  phone: string;
  doodleType: 'rays' | 'heart' | 'sparkle';
  linkedin?: string;
  instagram?: string;
  twitter?: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'mian-hamid-zahid',
    name: 'Mian Hamid Zahid',
    role: 'Treasurer',
    department: 'Department of Electrical Engineering',
    session: 'Session 2022-2026',
    bloodGroup: 'O+',
    photo: '',
    activityPhoto1: uetBloodCampImg,
    activityPhoto2: heartInHandsImg,
    haloColor: 'bg-amber-200/80',
    doodleType: 'rays',
    bio: 'Manages society funds, donation drive budgets, financial transparency, and welfare resource allocation at BDS UET Narowal.',
    email: 'hamid.treasurer@narowal.uet.edu.pk',
    phone: '+92 301 8456123',
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    twitter: 'https://twitter.com',
  },
  {
    id: 'ali-sher',
    name: 'Ali Sher',
    role: 'Mentor',
    department: 'Department of Mechanical Engineering',
    session: 'Session 2022-2026',
    bloodGroup: 'B+',
    photo: '',
    activityPhoto1: uetAwarenessRallyImg,
    activityPhoto2: uetCampusTowerImg,
    haloColor: 'bg-purple-200/80',
    doodleType: 'rays',
    bio: 'Guides executive cabinet strategy, mentors student volunteers, and supports inter-departmental blood drive initiatives at BDS UET Narowal.',
    email: 'alisher.mentor@narowal.uet.edu.pk',
    phone: '+92 302 7654321',
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    twitter: 'https://twitter.com',
  },
  {
    id: 'zainab-fatima',
    name: 'Zainab Fatima',
    role: 'Operations Lead',
    department: 'Department of Computer Science',
    session: 'Session 2023-2027',
    bloodGroup: 'A+',
    photo: '',
    activityPhoto1: emergencyTransitImg,
    activityPhoto2: bloodDonorArmImg,
    haloColor: 'bg-sky-200/80',
    doodleType: 'rays',
    bio: 'Manages the 24/7 on-call emergency hospital dispatch desk, ensuring rapid donor cross-matching within 15–20 minutes.',
    email: 'zainab.ops@narowal.uet.edu.pk',
    phone: '+92 304 9876543',
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    twitter: 'https://twitter.com',
  },
  {
    id: 'usama-raza',
    name: 'Usama Raza',
    role: 'Outreach Lead',
    department: 'Department of Civil Engineering',
    session: 'Session 2022-2026',
    bloodGroup: 'O-',
    photo: '',
    activityPhoto1: bdsVolunteersImg,
    activityPhoto2: uetAwarenessRallyImg,
    haloColor: 'bg-rose-200/80',
    doodleType: 'rays',
    bio: 'Directs external relations with Punjab healthcare institutions, Rescue 1122, and regional blood transfusion services.',
    email: 'usama.outreach@narowal.uet.edu.pk',
    phone: '+92 300 4567890',
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    twitter: 'https://twitter.com',
  },
  {
    id: 'hira-shah',
    name: 'Hira Shah',
    role: 'Media & Design Lead',
    department: 'Department of Computer Science',
    session: 'Session 2023-2027',
    bloodGroup: 'AB+',
    photo: '',
    activityPhoto1: heartInHandsImg,
    activityPhoto2: bdsVolunteersImg,
    haloColor: 'bg-orange-200/80',
    doodleType: 'heart',
    bio: 'Creates the visual campaigns, donor recognition stories, social outreach graphics, and digital awareness drives across UET.',
    email: 'hira.media@narowal.uet.edu.pk',
    phone: '+92 305 1234567',
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    twitter: 'https://twitter.com',
  },
  {
    id: 'talha-mehmood',
    name: 'Talha Mehmood',
    role: 'Logistics Lead',
    department: 'Department of Mechanical Engineering',
    session: 'Session 2022-2026',
    bloodGroup: 'B-',
    photo: '',
    activityPhoto1: emergencyTransitImg,
    activityPhoto2: uetBloodCampImg,
    haloColor: 'bg-emerald-200/80',
    doodleType: 'heart',
    bio: 'Coordinates campus camp logistics, medical supplies, donor refreshments, and emergency transport vehicles for regional hospital cases.',
    email: 'talha.logistics@narowal.uet.edu.pk',
    phone: '+92 303 6549871',
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    twitter: 'https://twitter.com',
  },
  {
    id: 'sana-iqbal',
    name: 'Sana Iqbal',
    role: 'Events Lead',
    department: 'Department of Electrical Engineering',
    session: 'Session 2023-2027',
    bloodGroup: 'A-',
    photo: '',
    activityPhoto1: uetAwarenessRallyImg,
    activityPhoto2: uetCampusTowerImg,
    haloColor: 'bg-pink-200/80',
    doodleType: 'rays',
    bio: 'Organizes large-scale semester blood camps, Thalassemia awareness seminars, and community health screening workshops.',
    email: 'sana.events@narowal.uet.edu.pk',
    phone: '+92 306 7891234',
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    twitter: 'https://twitter.com',
  },
  {
    id: 'ahmed-raza',
    name: 'Ahmed Raza',
    role: 'IT & Website Lead',
    department: 'Department of Computer Science',
    session: 'Session 2022-2026',
    bloodGroup: 'O+',
    photo: '',
    activityPhoto1: bdsVolunteersImg,
    activityPhoto2: bloodDonorArmImg,
    haloColor: 'bg-indigo-200/80',
    doodleType: 'heart',
    bio: 'Develops and maintains the BDS UET donor matching portal, verification engines, real-time inventory displays, and digital systems.',
    email: 'ahmed.it@narowal.uet.edu.pk',
    phone: '+92 307 2345678',
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    twitter: 'https://twitter.com',
  },
  {
    id: 'dawud-malik',
    name: 'Dawud Malik',
    role: 'Co-Director Emergency',
    department: 'Department of Computer Science',
    session: 'Session 2023-2027',
    bloodGroup: 'B+',
    photo: '',
    activityPhoto1: emergencyTransitImg,
    activityPhoto2: bloodDonorArmImg,
    haloColor: 'bg-emerald-200/80',
    doodleType: 'rays',
    bio: 'Coordinates urgent ambulance donor dispatch and hospital emergency response logistics across Narowal.',
    email: 'dawud.emergency@narowal.uet.edu.pk',
    phone: '+92 308 1122334',
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    twitter: 'https://twitter.com',
  },
  {
    id: 'mahnoor-asif',
    name: 'Mahnoor Asif',
    role: 'Co-Director Visual Arts',
    department: 'Department of Electrical Engineering',
    session: 'Session 2023-2027',
    bloodGroup: 'A+',
    photo: '',
    activityPhoto1: heartInHandsImg,
    activityPhoto2: bdsVolunteersImg,
    haloColor: 'bg-rose-200/80',
    doodleType: 'heart',
    bio: 'Produces multimedia stories, donor spotlight videos, and interactive campaign graphics for student awareness.',
    email: 'mahnoor.media@narowal.uet.edu.pk',
    phone: '+92 309 5566778',
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    twitter: 'https://twitter.com',
  },
  {
    id: 'farhan-ali',
    name: 'Farhan Ali',
    role: 'Co-Director Field Ops',
    department: 'Department of Mechanical Engineering',
    session: 'Session 2022-2026',
    bloodGroup: 'O-',
    photo: '',
    activityPhoto1: uetBloodCampImg,
    activityPhoto2: uetCampusTowerImg,
    haloColor: 'bg-sky-200/80',
    doodleType: 'sparkle',
    bio: 'Oversees mobile camp assembly, equipment sterilization, and volunteer refreshments during campus drives.',
    email: 'farhan.field@narowal.uet.edu.pk',
    phone: '+92 304 9988776',
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    twitter: 'https://twitter.com',
  },
  {
    id: 'bilal-ahmed',
    name: 'Bilal Ahmed',
    role: 'General Secretary',
    department: 'Department of Civil Engineering',
    session: 'Session 2022-2026',
    bloodGroup: 'A+',
    photo: '',
    activityPhoto1: uetBloodCampImg,
    activityPhoto2: uetCampusTowerImg,
    haloColor: 'bg-red-200/80',
    doodleType: 'rays',
    bio: 'Coordinates executive council meetings, official documentation, society correspondence, and inter-wing governance at BDS UET Narowal.',
    email: 'bilal.gensec@narowal.uet.edu.pk',
    phone: '+92 301 5544332',
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    twitter: 'https://twitter.com',
  },
  {
    id: 'ayesha-tariq',
    name: 'Ayesha Tariq',
    role: 'Joint Secretary',
    department: 'Department of Computer Science',
    session: 'Session 2023-2027',
    bloodGroup: 'O+',
    photo: '',
    activityPhoto1: heartInHandsImg,
    activityPhoto2: bdsVolunteersImg,
    haloColor: 'bg-amber-200/80',
    doodleType: 'heart',
    bio: 'Assists secretarial operations, manages volunteer onboarding records, and coordinates campus donor awareness schedules.',
    email: 'ayesha.jsec@narowal.uet.edu.pk',
    phone: '+92 303 6677889',
    linkedin: 'https://linkedin.com',
    instagram: 'https://instagram.com',
    twitter: 'https://twitter.com',
  },
];

export const PATRON_MEMBERS: TeamMember[] = [
  {
    id: 'ehsan-elahi',
    name: 'Ehsan Elahi',
    role: 'Vice President',
    department: 'BDS UET Narowal',
    session: 'BDS Executive Leadership',
    bloodGroup: 'A+',
    photo: '',
    activityPhoto1: uetBloodCampImg,
    activityPhoto2: bloodDonorArmImg,
    haloColor: 'bg-emerald-200/80',
    doodleType: 'rays',
    bio: 'Supports executive leadership, coordinates society operations, and leads inter-departmental blood donation mobilization at BDS UET Narowal.',
    email: 'ehsan.vp@narowal.uet.edu.pk',
    phone: '+92 301 4455890',
    linkedin: 'https://linkedin.com',
  },
  {
    id: 'rana-arham',
    name: 'Rana Arham',
    role: 'President BDS',
    department: 'BDS UET Narowal',
    session: 'BDS Executive Leadership',
    bloodGroup: 'O+',
    photo: '',
    activityPhoto1: uetCampusTowerImg,
    activityPhoto2: bdsVolunteersImg,
    haloColor: 'bg-red-200/80',
    doodleType: 'rays',
    bio: 'Leads overall strategic vision, emergency hospital partnerships, campus donation drives, and volunteer coordination at BDS UET Narowal.',
    email: 'rana.arham@narowal.uet.edu.pk',
    phone: '+92 300 9200510',
    linkedin: 'https://linkedin.com',
  },
  {
    id: 'narien-amina',
    name: 'Narien Amina',
    role: 'Female Vice President',
    department: 'BDS UET Narowal',
    session: 'BDS Executive Leadership',
    bloodGroup: 'B+',
    photo: '',
    activityPhoto1: uetAwarenessRallyImg,
    activityPhoto2: emergencyTransitImg,
    haloColor: 'bg-blue-200/80',
    doodleType: 'sparkle',
    bio: 'Oversees female wing coordination, women donor outreach, and inclusive campus blood donation and health screening initiatives.',
    email: 'narien.fvp@narowal.uet.edu.pk',
    phone: '+92 300 1234567',
    linkedin: 'https://linkedin.com',
  },
];

const getMemberInitials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

// X (formerly Twitter) Icon SVG
const XIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

export const TeamPage: React.FC = () => {
  const { navigate } = useApp();
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);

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
          </div>

          {/* ======================================================== */}
          {/* 4A. MOBILE PHONE VIEW                                     */}
          {/* - Executive Duo Card (President & Vice President)         */}
          {/* - Field Cards: 3 Persons in Circle Form (Mid Director,     */}
          {/*   2 Side Co-Directors matching 1000073077_5ad59d90.jpg)   */}
          {/* ======================================================== */}
          <div className="md:hidden flex flex-col space-y-6 sm:space-y-8 py-3 px-1 sm:px-2" id="team-mobile-trefoil-stream">
            
            {/* 0. Patron & Advisory Board Card (Above Executive Leadership) */}
            <div
              id="mobile-team-cluster-patron-advisory"
              className="w-full max-w-lg mx-auto bg-white/95 backdrop-blur-sm rounded-3xl p-3.5 sm:p-5 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.06),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80 relative overflow-hidden select-none"
            >
              {/* Category Header */}
              <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-slate-100 px-1">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#B4232C]" />
                  <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight">
                    Patron &amp; Advisory Board
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200/60">
                  Faculty Mentors
                </span>
              </div>

              {/* 3 Circular Portraits: Left (Medical Advisor), Mid (Patron-in-Chief), Right (Faculty Advisor) */}
              <div className="flex items-end justify-center gap-2.5 sm:gap-4 my-2 px-1">
                {/* Left: Medical Advisor */}
                <div
                  onClick={() => setSelectedMember(PATRON_MEMBERS[0])}
                  className="flex flex-col items-center flex-1 cursor-pointer group text-center"
                >
                  <div className="relative w-18 h-18 sm:w-20 sm:h-20 rounded-full p-0.5 border-2 border-slate-200 bg-white shadow-sm group-hover:scale-105 group-hover:border-slate-400 transition-all duration-300">
                    {PATRON_MEMBERS[0].photo ? (
                      <img
                        src={PATRON_MEMBERS[0].photo}
                        alt={PATRON_MEMBERS[0].name}
                        className="w-full h-full object-cover rounded-full"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center font-extrabold text-base sm:text-lg tracking-tight">
                        {getMemberInitials(PATRON_MEMBERS[0].name)}
                      </div>
                    )}
                  </div>
                  <div className="w-2 h-2 rounded-full bg-emerald-500 mt-2 mb-1 shadow-2xs" />
                  <span className="text-[9px] font-bold uppercase tracking-tight text-slate-400">
                    {PATRON_MEMBERS[0].role}
                  </span>
                  <h4 className="font-bold text-xs text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-0.5">
                    {PATRON_MEMBERS[0].name}
                  </h4>
                  <p className="text-[9px] text-slate-500 font-medium line-clamp-1 mt-0.5">
                    {PATRON_MEMBERS[0].department}
                  </p>
                  <div className="flex items-center gap-1 mt-1.5" onClick={(e) => e.stopPropagation()}>
                    <a href={PATRON_MEMBERS[0].linkedin || '#'} className="w-5 h-5 rounded-full bg-slate-100 hover:bg-[#0077B5] hover:text-white text-slate-400 flex items-center justify-center transition-all">
                      <Linkedin className="w-2.5 h-2.5" />
                    </a>
                  </div>
                </div>

                {/* Mid: President BDS (Elevated larger circle) */}
                <div
                  onClick={() => setSelectedMember(PATRON_MEMBERS[1])}
                  className="flex flex-col items-center flex-1 cursor-pointer group text-center -mt-3 z-10"
                >
                  <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 border-2 border-[#B4232C] bg-white shadow-lg ring-4 ring-red-100 group-hover:scale-105 group-hover:ring-red-200 transition-all duration-300">
                    {PATRON_MEMBERS[1].photo ? (
                      <img
                        src={PATRON_MEMBERS[1].photo}
                        alt={PATRON_MEMBERS[1].name}
                        className="w-full h-full object-cover rounded-full"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full rounded-full bg-red-50 text-[#B4232C] flex items-center justify-center font-black text-xl sm:text-2xl tracking-tight">
                        {getMemberInitials(PATRON_MEMBERS[1].name)}
                      </div>
                    )}
                  </div>
                  <div className="w-2.5 h-2.5 rounded-full bg-[#B4232C] mt-2 mb-1 shadow-2xs" />
                  <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-[#B4232C] bg-red-50 px-2 py-0.5 rounded-full border border-red-200/60">
                    {PATRON_MEMBERS[1].role}
                  </span>
                  <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-1">
                    {PATRON_MEMBERS[1].name}
                  </h4>
                  <p className="text-[10px] text-slate-600 font-semibold line-clamp-1 mt-0.5">
                    {PATRON_MEMBERS[1].department}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1.5" onClick={(e) => e.stopPropagation()}>
                    <a href={PATRON_MEMBERS[1].linkedin || '#'} className="w-5.5 h-5.5 rounded-full bg-slate-100 hover:bg-[#0077B5] hover:text-white text-slate-500 shadow-2xs flex items-center justify-center transition-all">
                      <Linkedin className="w-2.5 h-2.5" />
                    </a>
                  </div>
                </div>

                {/* Right: Female Vice President */}
                <div
                  onClick={() => setSelectedMember(PATRON_MEMBERS[2])}
                  className="flex flex-col items-center flex-1 cursor-pointer group text-center"
                >
                  <div className="relative w-18 h-18 sm:w-20 sm:h-20 rounded-full p-0.5 border-2 border-slate-200 bg-white shadow-sm group-hover:scale-105 group-hover:border-slate-400 transition-all duration-300">
                    {PATRON_MEMBERS[2].photo ? (
                      <img
                        src={PATRON_MEMBERS[2].photo}
                        alt={PATRON_MEMBERS[2].name}
                        className="w-full h-full object-cover rounded-full"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-extrabold text-base sm:text-lg tracking-tight">
                        {getMemberInitials(PATRON_MEMBERS[2].name)}
                      </div>
                    )}
                  </div>
                  <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 mb-1 shadow-2xs" />
                  <span className="text-[9px] font-bold uppercase tracking-tight text-slate-400">
                    {PATRON_MEMBERS[2].role}
                  </span>
                  <h4 className="font-bold text-xs text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-0.5">
                    {PATRON_MEMBERS[2].name}
                  </h4>
                  <p className="text-[9px] text-slate-500 font-medium line-clamp-1 mt-0.5">
                    {PATRON_MEMBERS[2].department}
                  </p>
                  <div className="flex items-center gap-1 mt-1.5" onClick={(e) => e.stopPropagation()}>
                    <a href={PATRON_MEMBERS[2].linkedin || '#'} className="w-5 h-5 rounded-full bg-slate-100 hover:bg-[#0077B5] hover:text-white text-slate-400 flex items-center justify-center transition-all">
                      <Linkedin className="w-2.5 h-2.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* 1. Executive Leadership Duo Card (President & Vice President) */}
            <div
              id="mobile-team-cluster-areeba-khan"
              className="w-full max-w-lg mx-auto bg-white/95 backdrop-blur-sm rounded-3xl p-3 sm:p-4 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.06),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80 relative overflow-hidden"
            >
              {/* Category Header */}
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#B4232C]" />
                  <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight">
                    Executive Leadership
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200/60">
                  Cabinet Heads
                </span>
              </div>

              {/* Two Persons: Mian Hamid Zahid (Treasurer) & Ali Sher (Mentor) with details & icons ON image */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                {[TEAM_MEMBERS[0], TEAM_MEMBERS[1]].map((member) => (
                  <div
                    key={member.id}
                    onClick={() => setSelectedMember(member)}
                    className="group relative rounded-2xl sm:rounded-3xl overflow-hidden aspect-[3/4.6] sm:aspect-[3/4.3] shadow-sm border border-slate-200/80 hover:shadow-lg transition-all duration-300 cursor-pointer bg-slate-900 select-none"
                  >
                    {member.photo ? (
                      <img
                        src={member.photo}
                        alt={member.name}
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 ease-out"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#3A0D14] via-[#681621] to-[#1E293B] flex items-center justify-center pb-14">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/15 border-2 border-white/30 backdrop-blur-xs flex items-center justify-center font-black text-2xl sm:text-3xl text-white tracking-tight shadow-lg group-hover:scale-105 transition-transform duration-300">
                          {getMemberInitials(member.name)}
                        </div>
                      </div>
                    )}

                    {/* Top Badges Written Directly ON The Image */}
                    <div className="absolute top-2.5 left-2.5 z-10 pointer-events-none">
                      <span
                        className={`text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-xs ${
                          member.role === 'Treasurer'
                            ? 'bg-[#B4232C] text-white ring-1 ring-white/30'
                            : 'bg-slate-900/90 text-white ring-1 ring-white/30'
                        }`}
                      >
                        {member.role}
                      </span>
                    </div>

                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 via-45% to-transparent pointer-events-none" />

                    {/* All Details & Icons Written DIRECTLY ON The Image */}
                    <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3 z-10 flex flex-col justify-end text-left text-white">
                      <h4 className="font-extrabold text-sm sm:text-base text-white tracking-tight leading-snug drop-shadow-sm group-hover:text-red-300 transition-colors">
                        {member.name}
                      </h4>
                      <p className="text-[10px] sm:text-[11px] text-white/85 font-medium leading-tight mt-0.5 line-clamp-1">
                        {member.department.replace('Department of ', '')}
                      </p>
                      <p className="text-[9px] sm:text-[10px] text-white/60 font-medium leading-tight mt-0.5">
                        {member.session}
                      </p>

                      <div
                        className="flex items-center gap-1.5 mt-2 pt-2 border-t border-white/20 w-full"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <a
                          href={member.linkedin || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`${member.name} LinkedIn`}
                          className="w-6 h-6 rounded-full bg-white/20 hover:bg-[#0077B5] text-white border border-white/30 backdrop-blur-md flex items-center justify-center transition-all duration-150 active:scale-90"
                        >
                          <Linkedin className="w-3 h-3 text-white" />
                        </a>
                        <a
                          href={member.instagram || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`${member.name} Instagram`}
                          className="w-6 h-6 rounded-full bg-white/20 hover:bg-gradient-to-tr hover:from-amber-500 hover:via-rose-500 hover:to-purple-600 text-white border border-white/30 backdrop-blur-md flex items-center justify-center transition-all duration-150 active:scale-90"
                        >
                          <Instagram className="w-3 h-3 text-white" />
                        </a>
                        <a
                          href={member.twitter || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`${member.name} X`}
                          className="w-6 h-6 rounded-full bg-white/20 hover:bg-slate-900 text-white border border-white/30 backdrop-blur-md flex items-center justify-center transition-all duration-150 active:scale-90"
                        >
                          <XIcon className="w-3 h-3 text-white" />
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 1B. Second Executive Duo Card (General Secretary & Joint Secretary) */}
            <div
              id="mobile-team-cluster-secretariat"
              className="w-full max-w-lg mx-auto bg-white/95 backdrop-blur-sm rounded-3xl p-3 sm:p-4 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.06),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80 relative overflow-hidden"
            >
              {/* Category Header */}
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#B4232C]" />
                  <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight">
                    Executive Cabinet
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200/60">
                  Secretariat
                </span>
              </div>

              {/* Two Persons: General Secretary & Joint Secretary with details & icons ON image */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
                {[TEAM_MEMBERS[11], TEAM_MEMBERS[12]].map((member) => (
                  <div
                    key={member.id}
                    onClick={() => setSelectedMember(member)}
                    className="group relative rounded-2xl sm:rounded-3xl overflow-hidden aspect-[3/4.6] sm:aspect-[3/4.3] shadow-sm border border-slate-200/80 hover:shadow-lg transition-all duration-300 cursor-pointer bg-slate-900 select-none"
                  >
                    {member.photo ? (
                      <img
                        src={member.photo}
                        alt={member.name}
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 ease-out"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#3A0D14] via-[#681621] to-[#1E293B] flex items-center justify-center pb-14">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/15 border-2 border-white/30 backdrop-blur-xs flex items-center justify-center font-black text-2xl sm:text-3xl text-white tracking-tight shadow-lg group-hover:scale-105 transition-transform duration-300">
                          {getMemberInitials(member.name)}
                        </div>
                      </div>
                    )}

                    {/* Top Badges Written Directly ON The Image */}
                    <div className="absolute top-2.5 left-2.5 z-10 pointer-events-none">
                      <span
                        className={`text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-xs ${
                          member.role === 'General Secretary'
                            ? 'bg-[#B4232C] text-white ring-1 ring-white/30'
                            : 'bg-slate-900/90 text-white ring-1 ring-white/30'
                        }`}
                      >
                        {member.role}
                      </span>
                    </div>

                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 via-45% to-transparent pointer-events-none" />

                    {/* All Details & Icons Written DIRECTLY ON The Image */}
                    <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3 z-10 flex flex-col justify-end text-left text-white">
                      <h4 className="font-extrabold text-sm sm:text-base text-white tracking-tight leading-snug drop-shadow-sm group-hover:text-red-300 transition-colors">
                        {member.name}
                      </h4>
                      <p className="text-[10px] sm:text-[11px] text-white/85 font-medium leading-tight mt-0.5 line-clamp-1">
                        {member.department.replace('Department of ', '')}
                      </p>
                      <p className="text-[9px] sm:text-[10px] text-white/60 font-medium leading-tight mt-0.5">
                        {member.session}
                      </p>

                      <div
                        className="flex items-center gap-1.5 mt-2 pt-2 border-t border-white/20 w-full"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <a
                          href={member.linkedin || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`${member.name} LinkedIn`}
                          className="w-6 h-6 rounded-full bg-white/20 hover:bg-[#0077B5] text-white border border-white/30 backdrop-blur-md flex items-center justify-center transition-all duration-150 active:scale-90"
                        >
                          <Linkedin className="w-3 h-3 text-white" />
                        </a>
                        <a
                          href={member.instagram || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`${member.name} Instagram`}
                          className="w-6 h-6 rounded-full bg-white/20 hover:bg-gradient-to-tr hover:from-amber-500 hover:via-rose-500 hover:to-purple-600 text-white border border-white/30 backdrop-blur-md flex items-center justify-center transition-all duration-150 active:scale-90"
                        >
                          <Instagram className="w-3 h-3 text-white" />
                        </a>
                        <a
                          href={member.twitter || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`${member.name} X`}
                          className="w-6 h-6 rounded-full bg-white/20 hover:bg-slate-900 text-white border border-white/30 backdrop-blur-md flex items-center justify-center transition-all duration-150 active:scale-90"
                        >
                          <XIcon className="w-3 h-3 text-white" />
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Department Field Cards: 3 Persons in Circle Form (Head/Director in Mid slightly larger, 2 Co-Directors Side by Side) */}
            {[
              {
                id: 'mobile-team-cluster-operations-outreach',
                category: 'Operations & Outreach Field',
                subtitle: 'Emergency Dispatch & Regional Desk',
                head: TEAM_MEMBERS[2], // Zainab Fatima (Head / Director Operations)
                coDirector1: TEAM_MEMBERS[3], // Usama Raza (Co-Director Outreach)
                coDirector2: TEAM_MEMBERS[8], // Dawud Malik (Co-Director Emergency)
                dotColor1: 'bg-emerald-500',
                dotColor2: 'bg-blue-500',
              },
              {
                id: 'mobile-team-cluster-media-tech',
                category: 'Media & Technology Field',
                subtitle: 'Creative Design & Digital Systems',
                head: TEAM_MEMBERS[4], // Hira Shah (Head / Director Media & Creative)
                coDirector1: TEAM_MEMBERS[7], // Ahmed Raza (Co-Director IT & Systems)
                coDirector2: TEAM_MEMBERS[9], // Mahnoor Asif (Co-Director Visual Arts)
                dotColor1: 'bg-amber-500',
                dotColor2: 'bg-purple-500',
              },
              {
                id: 'mobile-team-cluster-logistics-events',
                category: 'Logistics & Events Field',
                subtitle: 'Campus Drives, Medical Camps & Rallies',
                head: TEAM_MEMBERS[5], // Talha Mehmood (Head / Director Logistics)
                coDirector1: TEAM_MEMBERS[6], // Sana Iqbal (Co-Director Events & Seminars)
                coDirector2: TEAM_MEMBERS[10], // Farhan Ali (Co-Director Field Ops)
                dotColor1: 'bg-rose-500',
                dotColor2: 'bg-teal-500',
              },
            ].map((field) => (
              <div
                key={field.id}
                id={field.id}
                className="w-full max-w-lg mx-auto bg-white/95 backdrop-blur-sm rounded-3xl p-3.5 sm:p-5 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.06),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80 relative overflow-hidden select-none"
              >
                {/* Category Header */}
                <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-slate-100 px-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B4232C]" />
                    <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight">
                      {field.category}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200/60">
                    3 Officers
                  </span>
                </div>

                {/* 3 Circular Portraits: One in the mid (Head/Director, slightly larger) and two in the side by side (Co-Directors) */}
                <div className="flex items-end justify-center gap-2.5 sm:gap-4 my-2 px-1">
                  
                  {/* Left: Co-Director 1 (Slightly smaller circle) */}
                  <div
                    onClick={() => setSelectedMember(field.coDirector1)}
                    className="flex flex-col items-center flex-1 cursor-pointer group text-center"
                  >
                    <div className="relative w-18 h-18 sm:w-20 sm:h-20 rounded-full p-0.5 border-2 border-slate-200 bg-white shadow-sm group-hover:scale-105 group-hover:border-slate-400 transition-all duration-300">
                      {field.coDirector1.photo ? (
                        <img
                          src={field.coDirector1.photo}
                          alt={field.coDirector1.name}
                          className="w-full h-full object-cover rounded-full"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-extrabold text-base sm:text-lg tracking-tight">
                          {getMemberInitials(field.coDirector1.name)}
                        </div>
                      )}
                    </div>
                    {/* Circle Indicator Dot matching Reference 1000073077_5ad59d90.jpg */}
                    <div className={`w-2 h-2 rounded-full ${field.dotColor1} mt-2 mb-1 shadow-2xs`} />
                    <span className="text-[9px] font-bold uppercase tracking-tight text-slate-400">
                      Co-Director
                    </span>
                    <h4 className="font-bold text-xs text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-0.5">
                      {field.coDirector1.name}
                    </h4>
                    <p className="text-[9px] text-slate-500 font-medium line-clamp-1 mt-0.5">
                      {field.coDirector1.role}
                    </p>
                    {/* Social Icons */}
                    <div className="flex items-center gap-1 mt-1.5" onClick={(e) => e.stopPropagation()}>
                      <a href={field.coDirector1.linkedin || '#'} className="w-5 h-5 rounded-full bg-slate-100 hover:bg-[#0077B5] hover:text-white text-slate-400 flex items-center justify-center transition-all">
                        <Linkedin className="w-2.5 h-2.5" />
                      </a>
                      <a href={field.coDirector1.instagram || '#'} className="w-5 h-5 rounded-full bg-slate-100 hover:bg-rose-500 hover:text-white text-slate-400 flex items-center justify-center transition-all">
                        <Instagram className="w-2.5 h-2.5" />
                      </a>
                      <a href={field.coDirector1.twitter || '#'} className="w-5 h-5 rounded-full bg-slate-100 hover:bg-slate-900 hover:text-white text-slate-400 flex items-center justify-center transition-all">
                        <XIcon className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>

                  {/* Mid: Head / Director (Slightly larger image, elevated ring) */}
                  <div
                    onClick={() => setSelectedMember(field.head)}
                    className="flex flex-col items-center flex-1 cursor-pointer group text-center -mt-3 z-10"
                  >
                    <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 border-2 border-[#B4232C] bg-white shadow-lg ring-4 ring-red-100 group-hover:scale-105 group-hover:ring-red-200 transition-all duration-300">
                      {field.head.photo ? (
                        <img
                          src={field.head.photo}
                          alt={field.head.name}
                          className="w-full h-full object-cover rounded-full"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full rounded-full bg-red-50 text-[#B4232C] flex items-center justify-center font-black text-xl sm:text-2xl tracking-tight">
                          {getMemberInitials(field.head.name)}
                        </div>
                      )}
                    </div>
                    {/* Director Indicator Dot */}
                    <div className="w-2.5 h-2.5 rounded-full bg-[#B4232C] mt-2 mb-1 shadow-2xs" />
                    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-[#B4232C] bg-red-50 px-2 py-0.5 rounded-full border border-red-200/60">
                      Head / Director
                    </span>
                    <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-1">
                      {field.head.name}
                    </h4>
                    <p className="text-[10px] text-slate-600 font-semibold line-clamp-1 mt-0.5">
                      {field.head.role}
                    </p>
                    {/* Social Icons */}
                    <div className="flex items-center gap-1.5 mt-1.5" onClick={(e) => e.stopPropagation()}>
                      <a href={field.head.linkedin || '#'} className="w-5.5 h-5.5 rounded-full bg-slate-100 hover:bg-[#0077B5] hover:text-white text-slate-500 shadow-2xs flex items-center justify-center transition-all">
                        <Linkedin className="w-2.5 h-2.5" />
                      </a>
                      <a href={field.head.instagram || '#'} className="w-5.5 h-5.5 rounded-full bg-slate-100 hover:bg-rose-500 hover:text-white text-slate-500 shadow-2xs flex items-center justify-center transition-all">
                        <Instagram className="w-2.5 h-2.5" />
                      </a>
                      <a href={field.head.twitter || '#'} className="w-5.5 h-5.5 rounded-full bg-slate-100 hover:bg-slate-900 hover:text-white text-slate-500 shadow-2xs flex items-center justify-center transition-all">
                        <XIcon className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>

                  {/* Right: Co-Director 2 (Slightly smaller circle) */}
                  <div
                    onClick={() => setSelectedMember(field.coDirector2)}
                    className="flex flex-col items-center flex-1 cursor-pointer group text-center"
                  >
                    <div className="relative w-18 h-18 sm:w-20 sm:h-20 rounded-full p-0.5 border-2 border-slate-200 bg-white shadow-sm group-hover:scale-105 group-hover:border-slate-400 transition-all duration-300">
                      {field.coDirector2.photo ? (
                        <img
                          src={field.coDirector2.photo}
                          alt={field.coDirector2.name}
                          className="w-full h-full object-cover rounded-full"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full rounded-full bg-rose-50 text-rose-700 flex items-center justify-center font-extrabold text-base sm:text-lg tracking-tight">
                          {getMemberInitials(field.coDirector2.name)}
                        </div>
                      )}
                    </div>
                    {/* Circle Indicator Dot matching Reference 1000073077_5ad59d90.jpg */}
                    <div className={`w-2 h-2 rounded-full ${field.dotColor2} mt-2 mb-1 shadow-2xs`} />
                    <span className="text-[9px] font-bold uppercase tracking-tight text-slate-400">
                      Co-Director
                    </span>
                    <h4 className="font-bold text-xs text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-0.5">
                      {field.coDirector2.name}
                    </h4>
                    <p className="text-[9px] text-slate-500 font-medium line-clamp-1 mt-0.5">
                      {field.coDirector2.role}
                    </p>
                    {/* Social Icons */}
                    <div className="flex items-center gap-1 mt-1.5" onClick={(e) => e.stopPropagation()}>
                      <a href={field.coDirector2.linkedin || '#'} className="w-5 h-5 rounded-full bg-slate-100 hover:bg-[#0077B5] hover:text-white text-slate-400 flex items-center justify-center transition-all">
                        <Linkedin className="w-2.5 h-2.5" />
                      </a>
                      <a href={field.coDirector2.instagram || '#'} className="w-5 h-5 rounded-full bg-slate-100 hover:bg-rose-500 hover:text-white text-slate-400 flex items-center justify-center transition-all">
                        <Instagram className="w-2.5 h-2.5" />
                      </a>
                      <a href={field.coDirector2.twitter || '#'} className="w-5 h-5 rounded-full bg-slate-100 hover:bg-slate-900 hover:text-white text-slate-400 flex items-center justify-center transition-all">
                        <XIcon className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>

                </div>
              </div>
            ))}
          </div>

          {/* Desktop Patron & Advisory Board Card */}
          <div className="hidden md:block max-w-3xl mx-auto mb-10 bg-white/95 backdrop-blur-sm rounded-3xl p-6 sm:p-7 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.06),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 px-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#B4232C]" />
                <span className="font-extrabold text-lg sm:text-xl text-slate-900 tracking-tight">
                  Patron &amp; Advisory Board
                </span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200/60">
                Faculty Mentors &amp; Leadership
              </span>
            </div>

            <div className="flex items-end justify-center gap-6 sm:gap-10 my-2">
              {/* Left: Vice President */}
              <div
                onClick={() => setSelectedMember(PATRON_MEMBERS[0])}
                className="flex flex-col items-center flex-1 cursor-pointer group text-center"
              >
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full p-0.5 border-2 border-slate-200 bg-white shadow-sm group-hover:scale-105 group-hover:border-slate-400 transition-all duration-300">
                  {PATRON_MEMBERS[0].photo ? (
                    <img
                      src={PATRON_MEMBERS[0].photo}
                      alt={PATRON_MEMBERS[0].name}
                      className="w-full h-full object-cover rounded-full"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center font-extrabold text-xl sm:text-2xl tracking-tight">
                      {getMemberInitials(PATRON_MEMBERS[0].name)}
                    </div>
                  )}
                </div>
                <div className="w-2 h-2 rounded-full bg-emerald-500 mt-2.5 mb-1 shadow-2xs" />
                <span className="text-[10px] font-bold uppercase tracking-tight text-slate-400">
                  {PATRON_MEMBERS[0].role}
                </span>
                <h4 className="font-bold text-sm text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-0.5">
                  {PATRON_MEMBERS[0].name}
                </h4>
                <p className="text-[10px] text-slate-500 font-medium line-clamp-1 mt-0.5">
                  {PATRON_MEMBERS[0].department}
                </p>
                <div className="flex items-center gap-1.5 mt-2" onClick={(e) => e.stopPropagation()}>
                  <a href={PATRON_MEMBERS[0].linkedin || '#'} className="w-6 h-6 rounded-full bg-slate-100 hover:bg-[#0077B5] hover:text-white text-slate-400 flex items-center justify-center transition-all">
                    <Linkedin className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Mid: President BDS */}
              <div
                onClick={() => setSelectedMember(PATRON_MEMBERS[1])}
                className="flex flex-col items-center flex-1 cursor-pointer group text-center -mt-4 z-10"
              >
                <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full p-1 border-2 border-[#B4232C] bg-white shadow-lg ring-4 ring-red-100 group-hover:scale-105 group-hover:ring-red-200 transition-all duration-300">
                  {PATRON_MEMBERS[1].photo ? (
                    <img
                      src={PATRON_MEMBERS[1].photo}
                      alt={PATRON_MEMBERS[1].name}
                      className="w-full h-full object-cover rounded-full"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-red-50 text-[#B4232C] flex items-center justify-center font-black text-2xl sm:text-3xl tracking-tight">
                      {getMemberInitials(PATRON_MEMBERS[1].name)}
                    </div>
                  )}
                </div>
                <div className="w-2.5 h-2.5 rounded-full bg-[#B4232C] mt-2.5 mb-1 shadow-2xs" />
                <span className="text-[10px] font-black uppercase tracking-wider text-[#B4232C] bg-red-50 px-2.5 py-0.5 rounded-full border border-red-200/60">
                  {PATRON_MEMBERS[1].role}
                </span>
                <h4 className="font-extrabold text-sm sm:text-base text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-1">
                  {PATRON_MEMBERS[1].name}
                </h4>
                <p className="text-[11px] text-slate-600 font-semibold line-clamp-1 mt-0.5">
                  {PATRON_MEMBERS[1].department}
                </p>
                <div className="flex items-center gap-1.5 mt-2" onClick={(e) => e.stopPropagation()}>
                  <a href={PATRON_MEMBERS[1].linkedin || '#'} className="w-6 h-6 rounded-full bg-slate-100 hover:bg-[#0077B5] hover:text-white text-slate-500 shadow-2xs flex items-center justify-center transition-all">
                    <Linkedin className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Right: Female Vice President */}
              <div
                onClick={() => setSelectedMember(PATRON_MEMBERS[2])}
                className="flex flex-col items-center flex-1 cursor-pointer group text-center"
              >
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full p-0.5 border-2 border-slate-200 bg-white shadow-sm group-hover:scale-105 group-hover:border-slate-400 transition-all duration-300">
                  {PATRON_MEMBERS[2].photo ? (
                    <img
                      src={PATRON_MEMBERS[2].photo}
                      alt={PATRON_MEMBERS[2].name}
                      className="w-full h-full object-cover rounded-full"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-extrabold text-xl sm:text-2xl tracking-tight">
                      {getMemberInitials(PATRON_MEMBERS[2].name)}
                    </div>
                  )}
                </div>
                <div className="w-2 h-2 rounded-full bg-blue-500 mt-2.5 mb-1 shadow-2xs" />
                <span className="text-[10px] font-bold uppercase tracking-tight text-slate-400">
                  {PATRON_MEMBERS[2].role}
                </span>
                <h4 className="font-bold text-sm text-slate-900 group-hover:text-[#B4232C] transition-colors leading-tight mt-0.5">
                  {PATRON_MEMBERS[2].name}
                </h4>
                <p className="text-[10px] text-slate-500 font-medium line-clamp-1 mt-0.5">
                  {PATRON_MEMBERS[2].department}
                </p>
                <div className="flex items-center gap-1.5 mt-2" onClick={(e) => e.stopPropagation()}>
                  <a href={PATRON_MEMBERS[2].linkedin || '#'} className="w-6 h-6 rounded-full bg-slate-100 hover:bg-[#0077B5] hover:text-white text-slate-400 flex items-center justify-center transition-all">
                    <Linkedin className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* ======================================================== */}
          {/* 4B. DESKTOP VIEW: The 8 Team Members Grid (4x2)          */}
          {/* (Matching Reference 1000073062_b8184775.png)             */}
          {/* ======================================================== */}
          <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-7 items-stretch">
            {TEAM_MEMBERS.slice(0, 8).map((member) => (
              <div
                key={member.id}
                onClick={() => setSelectedMember(member)}
                className="group relative bg-white rounded-3xl p-5 sm:p-6 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.05),0_2px_6px_-2px_rgba(0,0,0,0.02)] border border-slate-200/80 hover:border-red-200 hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between items-center text-center cursor-pointer overflow-hidden"
                id={`team-card-${member.id}`}
              >
                
                {/* Top Subtle Hover Accent Bar */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#B4232C] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                {/* Member Portrait / Initials Emblem in Warm Peach Backdrop */}
                <div className="relative w-full aspect-[4/4] rounded-2xl overflow-hidden mb-4 bg-gradient-to-b from-[#FDEEE9] to-[#FDF4F0] flex items-center justify-center select-none">
                  
                  {/* Red Doodle Sparks/Heart accent in top right of card */}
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

                {/* Social Media Link Buttons (in, ig, x) matching Image 2 */}
                <div className="flex items-center justify-center gap-2 mt-4 pt-3 border-t border-slate-100 w-full" onClick={(e) => e.stopPropagation()}>
                  {/* LinkedIn */}
                  <a
                    href={member.linkedin || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Connect with ${member.name} on LinkedIn`}
                    className="w-7 h-7 rounded-full bg-slate-50 hover:bg-[#0077B5] text-slate-400 hover:text-white border border-slate-200/80 flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                  >
                    <Linkedin className="w-3.5 h-3.5" />
                  </a>

                  {/* Instagram */}
                  <a
                    href={member.instagram || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Follow ${member.name} on Instagram`}
                    className="w-7 h-7 rounded-full bg-slate-50 hover:bg-gradient-to-tr hover:from-amber-500 hover:via-rose-500 hover:to-purple-600 text-slate-400 hover:text-white border border-slate-200/80 flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110"
                  >
                    <Instagram className="w-3.5 h-3.5" />
                  </a>

                  {/* X (Twitter) */}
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
