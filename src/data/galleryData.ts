export type GallerySubmissionStatus = 'pending' | 'approved' | 'rejected';

export interface GalleryItem {
  id: string;
  title: string;
  category: 'camps' | 'volunteers' | 'rallies' | 'emergency' | 'campus';
  categoryLabel: string;
  image: string;
  location: string;
  date: string;
  description: string;
  stats?: string;
  aspect?: 'tall' | 'wide' | 'square';
}

export interface GallerySubmission {
  id: string;
  title: string;
  category: GalleryItem['category'];
  categoryLabel: string;
  image: string;
  location: string;
  date: string;
  description: string;
  stats?: string;
  submittedBy: string;
  submitterEmail?: string;
  submitterRole?: string;
  status: GallerySubmissionStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  submittedAt: string;
  publishedItemId?: string;
}

export const GALLERY_ITEMS: GalleryItem[] = [
  // ALBUM 1: Blood Screening Camp 2K25 (5 Images)
  {
    id: 'gal-1',
    title: 'Clinical Blood Collection & Phlebotomy',
    category: 'camps',
    categoryLabel: 'Blood Donation',
    image: '/images/gallery/blood-screening/blood-screening-2.jpeg',
    location: 'Main Auditorium, UET Narowal',
    date: 'March 2026',
    description: 'A student donor comfortably completing whole blood donation under sterile phlebotomy care.',
    stats: '1 Pint = 3 Lives',
    aspect: 'wide'
  },
  {
    id: 'gal-2',
    title: 'Kashif Iqbal Thalassemia Care Pre-Screening Desk',
    category: 'camps',
    categoryLabel: 'Pre-Screening',
    image: '/images/gallery/blood-screening/blood-screening-1.jpeg',
    location: 'Auditorium Foyer, UET Narowal',
    date: 'March 2026',
    description: 'Clinical medical staff conducting donor screening, vitals, and arm check under the "Get Tested NOW!" campaign.',
    stats: '320+ Screened',
    aspect: 'wide'
  },
  {
    id: 'gal-3',
    title: 'Hemoglobin Agglutination & Blood Grouping Test',
    category: 'camps',
    categoryLabel: 'Diagnostics',
    image: '/images/gallery/blood-screening/blood-screening-3.jpeg',
    location: 'Diagnostics Station, UET Narowal',
    date: 'March 2026',
    description: 'Laboratory technician testing blood groups and hemoglobin levels on antigen testing cards.',
    stats: '100% Accurate Vitals',
    aspect: 'wide'
  },
  {
    id: 'gal-4',
    title: 'Rapid Capillary Finger-Prick Screening',
    category: 'camps',
    categoryLabel: 'Health Screening',
    image: '/images/gallery/blood-screening/blood-screening-4.jpeg',
    location: 'Screening Station 2, UET Narowal',
    date: 'March 2026',
    description: 'Sterile finger-prick blood typing check to verify donor eligibility and safety.',
    stats: 'Rapid Screening',
    aspect: 'wide'
  },
  {
    id: 'gal-5',
    title: 'Microscopic Slide Sample Preparation',
    category: 'camps',
    categoryLabel: 'Lab Diagnostics',
    image: '/images/gallery/blood-screening/blood-screening-5.jpeg',
    location: 'Pathology Bench, UET Narowal',
    date: 'March 2026',
    description: 'Student volunteer preparing blood smear slide and testing plate with capillary pipettes.',
    stats: 'Clinical Precision',
    aspect: 'wide'
  },

  // ALBUM 2: Thalassemia Day & Disease-Free UET (5 Images)
  {
    id: 'gal-6',
    title: 'International Thalassemia Day Main Boulevard Walk',
    category: 'rallies',
    categoryLabel: 'Awareness Walk',
    image: '/images/gallery/thalassemia/thalassemia-awareness-5.jpeg',
    location: 'University Main Boulevard',
    date: 'May 2025',
    description: 'Faculty deans, leadership, and hundreds of students march across campus boulevard with banners.',
    stats: '600+ Walkers',
    aspect: 'wide'
  },
  {
    id: 'gal-7',
    title: 'Disease-Free UET 3.0 Grand Concourse Rally',
    category: 'rallies',
    categoryLabel: 'Public Rally',
    image: '/images/gallery/thalassemia/thalassemia-awareness-2.jpeg',
    location: 'Academic Concourse to Main Gate',
    date: 'May 2025',
    description: 'Student coordinators, volunteers, and faculty assemble on campus steps holding campaign banners.',
    stats: 'Annual Mega Rally',
    aspect: 'wide'
  },
  {
    id: 'gal-8',
    title: 'Thalassemia Day Awareness March & Placards',
    category: 'rallies',
    categoryLabel: 'Youth Advocacy',
    image: '/images/gallery/thalassemia/thalassemia-awareness-1.jpeg',
    location: 'Campus Main Entrance to Boulevard',
    date: 'May 2025',
    description: 'Students raising placards: "Get Tested Before Marriage", "Stop Thalassaemia", and "Protect Future Generation".',
    stats: '500+ Placards',
    aspect: 'wide'
  },
  {
    id: 'gal-9',
    title: 'Disease-Free UET 3.0 Recognition Ceremony',
    category: 'volunteers',
    categoryLabel: 'Honors & Awards',
    image: '/images/gallery/thalassemia/thalassemia-awareness-4.jpeg',
    location: 'Auditorium Stage, UET Narowal',
    date: 'May 2025',
    description: 'Auditorium stage ceremony awarding shields and certificates of merit to coordinators and society leaders.',
    stats: 'Merit Shields',
    aspect: 'wide'
  },
  {
    id: 'gal-10',
    title: 'Kashif Iqbal Thalassemia Care Registration Desk',
    category: 'camps',
    categoryLabel: 'Intake Counter',
    image: '/images/gallery/thalassemia/thalassemia-awareness-3.jpeg',
    location: 'Central Screening Bay, UET Narowal',
    date: 'May 2025',
    description: 'BDS student volunteers managing the screening intake desk and blood sampling test-tube racks.',
    stats: '280+ Registrations',
    aspect: 'wide'
  },

  // ALBUM 4: Children Home Narowal & Orphanage Care Visit (6 Images)
  {
    id: 'gal-11',
    title: 'BDS Delegation at Children Home (Male) Narowal',
    category: 'volunteers',
    categoryLabel: 'Social Outreach',
    image: '/images/gallery/orphanage/orphanage-visit-1.jpeg',
    location: 'Children Home (Male), Narowal',
    date: 'January 2026',
    description: 'Full volunteer society contingent in front of the Children Home (Male) facility in Narowal.',
    stats: 'Compassion In Action',
    aspect: 'wide'
  },
  {
    id: 'gal-12',
    title: 'Gift Bags & Celebration Moments',
    category: 'volunteers',
    categoryLabel: 'Care & Treats',
    image: '/images/gallery/orphanage/orphanage-visit-3.jpeg',
    location: 'Children Home (Male), Narowal',
    date: 'January 2026',
    description: 'Distributing personalized gift bags, stationeries, and sweet treats to the smiling children.',
    stats: 'Warm Smiles Shared',
    aspect: 'wide'
  },
  {
    id: 'gal-13',
    title: 'Creative Activity & Drawing Workshop',
    category: 'volunteers',
    categoryLabel: 'Art Workshop',
    image: '/images/gallery/orphanage/orphanage-visit-4.jpeg',
    location: 'Activity Hall, Children Home',
    date: 'January 2026',
    description: 'Students and children gathered around the activity table for craft-making, drawing, and origami.',
    stats: 'Creative Spirits',
    aspect: 'wide'
  },
  {
    id: 'gal-14',
    title: 'Individual Academic & Creative Mentorship',
    category: 'volunteers',
    categoryLabel: 'Student Mentorship',
    image: '/images/gallery/orphanage/orphanage-visit-2.jpeg',
    location: 'Children Home Study Room',
    date: 'January 2026',
    description: 'Dedicated volunteer guiding a young resident with gentle encouragement and study help.',
    stats: '1-on-1 Mentorship',
    aspect: 'wide'
  },
  {
    id: 'gal-15',
    title: 'Gift Box Package Distribution Squad',
    category: 'volunteers',
    categoryLabel: 'Gifts & Toys',
    image: '/images/gallery/orphanage/orphanage-visit-5.jpeg',
    location: 'Children Home Courtyard',
    date: 'January 2026',
    description: 'Volunteers arriving with boxes packed with clothing, sports gear, and essential items.',
    stats: 'Care Packages',
    aspect: 'wide'
  },
  {
    id: 'gal-16',
    title: 'Sharing Warmth & Respect with Seniors',
    category: 'volunteers',
    categoryLabel: 'Elder Care',
    image: '/images/gallery/orphanage/orphanage-visit-6.jpeg',
    location: 'Care Home Facility, Narowal',
    date: 'January 2026',
    description: 'Volunteers spending caring, respectful time listening to stories and sharing laughter with senior citizens.',
    stats: 'Intergenerational Care',
    aspect: 'wide'
  },

  // ALBUM 5: BDS Help Desk & Campus Life Sessions (4 Images)
  {
    id: 'gal-17',
    title: 'BDS Help Desk 2025 Volunteer Contingent',
    category: 'campus',
    categoryLabel: 'Help Desk 2025',
    image: '/images/gallery/help-desk/help-desk-1.jpeg',
    location: 'Main Admin Courtyard, UET Narowal',
    date: 'October 2025',
    description: 'Executive team and volunteer corps stationed at campus archways with welcome standees.',
    stats: '60+ Volunteers',
    aspect: 'wide'
  },
  {
    id: 'gal-18',
    title: 'Help Desk Day 2 Student Registration Counter',
    category: 'campus',
    categoryLabel: 'Campus Help Desk',
    image: '/images/gallery/help-desk/help-desk-2.jpeg',
    location: 'Academic Block Concourse',
    date: 'October 2025',
    description: 'Student coordinators guiding fresh recruits, explaining donor eligibility, and registering pledges.',
    stats: '350+ Pledges',
    aspect: 'wide'
  },
  {
    id: 'gal-19',
    title: 'Indoor Donor Intake & Eligibility Station',
    category: 'campus',
    categoryLabel: 'Donor Registration',
    image: '/images/gallery/help-desk/help-desk-3.jpeg',
    location: 'Central Hall Intake Counter',
    date: 'October 2025',
    description: 'Volunteers recording student donor profiles and managing intake paperwork beneath society insignia.',
    stats: '200+ Registered',
    aspect: 'wide'
  },
  {
    id: 'gal-20',
    title: 'Screening Camp 2K25 Campus Concourse Crowd',
    category: 'campus',
    categoryLabel: 'Concourse Crowd',
    image: '/images/gallery/help-desk/help-desk-4.jpeg',
    location: 'Main Concourse, UET Narowal',
    date: 'October 2025',
    description: 'Hundreds of students gathering at the concourse to participate in voluntary blood screening.',
    stats: '400+ Attended',
    aspect: 'wide'
  }
];

export interface GalleryAlbum {
  id: string;
  title: string;
  date: string;
  category: 'camps' | 'volunteers' | 'rallies' | 'emergency' | 'campus';
  categoryLabel: string;
  curator: {
    name: string;
    role: string;
    avatar: string;
  };
  journalNote: string;
  coverImage: string;
  middleImage?: string;
  secondaryImage: string;
  extraCount: number;
  location: string;
  stats: string;
  description: string;
  allImages: Array<{ url: string; title: string; caption: string }>;
}

export const GALLERY_ALBUMS: GalleryAlbum[] = [
  {
    id: 'album-1',
    title: 'Annual Mega Blood Camp & Screening 2k26',
    date: 'March 18, 2026',
    category: 'camps',
    categoryLabel: 'Blood Camp',
    curator: {
      name: 'Hamza Tariq',
      role: 'President BDS',
      avatar: '',
    },
    journalNote: 'Students from all engineering departments queued in the auditorium hall. Over 280 units were collected and preserved safely for regional thalassemia centers.',
    coverImage: '/images/gallery/blood-screening/blood-screening-1.jpeg',
    middleImage: '/images/gallery/blood-screening/blood-screening-2.jpeg',
    secondaryImage: '/images/gallery/blood-screening/blood-screening-3.jpeg',
    extraCount: 2,
    location: 'Main Auditorium, UET Narowal',
    stats: '280+ Bags Collected',
    description: 'Our annual blood donation camp arranged with District Headquarter Hospital and Kashif Iqbal Thalassemia Care Centre.',
    allImages: [
      {
        url: '/images/gallery/blood-screening/blood-screening-1.jpeg',
        title: 'Kashif Iqbal Thalassemia Care Pre-Screening Desk',
        caption: 'Medical staff conducting initial donor screening and arm check under "Get Tested NOW!" campaign.'
      },
      {
        url: '/images/gallery/blood-screening/blood-screening-2.jpeg',
        title: 'Clinical Phlebotomy & Sample Drawing',
        caption: 'Phlebotomist collecting donor blood sample safely with sterile tourniquet.'
      },
      {
        url: '/images/gallery/blood-screening/blood-screening-3.jpeg',
        title: 'Hemoglobin Agglutination & Blood Grouping Test',
        caption: 'Laboratory technician testing blood groups and hemoglobin levels on antigen testing cards.'
      },
      {
        url: '/images/gallery/blood-screening/blood-screening-4.jpeg',
        title: 'Rapid Finger-Prick Screening',
        caption: 'Medical technician performing sterile capillary blood test for rapid health assessment.'
      },
      {
        url: '/images/gallery/blood-screening/blood-screening-5.jpeg',
        title: 'Microscopic Slide Sample Preparation',
        caption: 'Student volunteer preparing blood smear slide and testing plate with capillary tubes.'
      }
    ],
  },
  {
    id: 'album-2',
    title: 'Thalassemia Day & Disease-Free UET Walks',
    date: 'May 8, 2025',
    category: 'rallies',
    categoryLabel: 'Awareness Walk',
    curator: {
      name: 'Ayesha Malik',
      role: 'General Secretary',
      avatar: '',
    },
    journalNote: 'Walking the boulevard with banners and united voices. We broke long-held myths about blood donation and inspired first-time donors across every department.',
    coverImage: '/images/gallery/thalassemia/thalassemia-awareness-5.jpeg',
    middleImage: '/images/gallery/thalassemia/thalassemia-awareness-2.jpeg',
    secondaryImage: '/images/gallery/thalassemia/thalassemia-awareness-1.jpeg',
    extraCount: 2,
    location: 'University Main Boulevard',
    stats: '600+ Walkers',
    description: 'Campus-wide awareness march joining administration, faculty members, and student societies for regional health equity.',
    allImages: [
      {
        url: '/images/gallery/thalassemia/thalassemia-awareness-5.jpeg',
        title: 'International Thalassemia Day Main Boulevard Walk',
        caption: 'Faculty deans, leadership, and hundreds of students march across campus boulevard with banners advocating thalassemia awareness and prevention.'
      },
      {
        url: '/images/gallery/thalassemia/thalassemia-awareness-2.jpeg',
        title: 'Disease-Free UET 3.0 Grand Concourse Rally',
        caption: 'Student coordinators, volunteers, and faculty assemble on the campus steps holding campaign banners for regional health equity.'
      },
      {
        url: '/images/gallery/thalassemia/thalassemia-awareness-1.jpeg',
        title: 'Thalassemia Day Awareness March & Placards',
        caption: 'Students raising placards: "Get Tested Before Marriage", "Stop Thalassaemia", and "Protect Future Generation".'
      },
      {
        url: '/images/gallery/thalassemia/thalassemia-awareness-4.jpeg',
        title: 'Disease-Free UET 3.0 Recognition Ceremony',
        caption: 'Auditorium stage ceremony awarding shields and certificates of merit to coordinators and society leaders.'
      },
      {
        url: '/images/gallery/thalassemia/thalassemia-awareness-3.jpeg',
        title: 'Kashif Iqbal Thalassemia Care Registration Desk',
        caption: 'BDS student volunteers managing the screening intake desk and blood sampling test-tube racks with partner care center.'
      }
    ],
  },
  {
    id: 'album-4',
    title: 'Children Home Narowal & Orphanage Care Visit',
    date: 'Jan 22, 2026',
    category: 'volunteers',
    categoryLabel: 'Outreach',
    curator: {
      name: 'Saad Rehman',
      role: 'Outreach Lead',
      avatar: '',
    },
    journalNote: 'Beyond blood drives, our society embraces human care. Spending time with the wonderful children at Children Home (Male) Narowal brought immense joy and purpose to our volunteer delegation.',
    coverImage: '/images/gallery/orphanage/orphanage-visit-1.jpeg',
    middleImage: '/images/gallery/orphanage/orphanage-visit-3.jpeg',
    secondaryImage: '/images/gallery/orphanage/orphanage-visit-4.jpeg',
    extraCount: 3,
    location: 'Children Home (Male), Narowal',
    stats: 'Heartwarming Smiles',
    description: 'BDS UET Narowal delegation visiting Children Home (Male) Narowal, organizing arts sessions, distributing gifts, and sharing heartwarming companionship.',
    allImages: [
      {
        url: '/images/gallery/orphanage/orphanage-visit-1.jpeg',
        title: 'BDS Delegation at Children Home (Male) Narowal',
        caption: 'Full volunteer society contingent in front of the Children Home (Male) facility in Narowal.'
      },
      {
        url: '/images/gallery/orphanage/orphanage-visit-3.jpeg',
        title: 'Gift Bags & Celebration Moments',
        caption: 'Distributing personalized gift bags, stationeries, and sweet treats to the children.'
      },
      {
        url: '/images/gallery/orphanage/orphanage-visit-4.jpeg',
        title: 'Creative Activity Workshop',
        caption: 'Students and children gathered around the activity table for craft-making and drawing.'
      },
      {
        url: '/images/gallery/orphanage/orphanage-visit-2.jpeg',
        title: 'Individual Academic & Creative Mentorship',
        caption: 'Dedicated volunteer guiding a young resident with gentle encouragement.'
      },
      {
        url: '/images/gallery/orphanage/orphanage-visit-5.jpeg',
        title: 'Gift Box Package Distribution Squad',
        caption: 'Volunteers arriving with boxes packed with gifts, sports gear, and essential items.'
      },
      {
        url: '/images/gallery/orphanage/orphanage-visit-6.jpeg',
        title: 'Sharing Warmth & Respect with Seniors',
        caption: 'Volunteers spending caring, respectful time with elderly residents.'
      }
    ],
  },
  {
    id: 'album-5',
    title: 'BDS Help Desk & Campus Life Sessions',
    date: 'Oct 14, 2025',
    category: 'campus',
    categoryLabel: 'Campus Life',
    curator: {
      name: 'Fatima Noor',
      role: 'Creative & Media Head',
      avatar: '',
    },
    journalNote: 'Welcoming the new batch to UET Narowal and showing them that true engineers build solutions for humanity. The passion at the help desk and concourse was unforgettable.',
    coverImage: '/images/gallery/help-desk/help-desk-1.jpeg',
    middleImage: '/images/gallery/help-desk/help-desk-2.jpeg',
    secondaryImage: '/images/gallery/help-desk/help-desk-3.jpeg',
    extraCount: 1,
    location: 'Main Auditorium & Concourse',
    stats: '100% Student Led',
    description: 'BDS Help Desk 2025, campus awareness counters, and freshman donor onboarding across UET Narowal.',
    allImages: [
      {
        url: '/images/gallery/help-desk/help-desk-1.jpeg',
        title: 'BDS Help Desk 2025 Volunteer Contingent',
        caption: 'Executive team and volunteer corps stationed at the campus archways with welcome standees and registration counters.'
      },
      {
        url: '/images/gallery/help-desk/help-desk-2.jpeg',
        title: 'Help Desk Day 2 Student Registration Counter',
        caption: 'Student coordinators guiding fresh recruits, answering blood donation questions, and logging donor pledges on campus.'
      },
      {
        url: '/images/gallery/help-desk/help-desk-3.jpeg',
        title: 'Indoor Donor Intake & Eligibility Station',
        caption: 'Volunteers recording student donor profiles and managing intake paperwork beneath the BDS society insignia.'
      },
      {
        url: '/images/gallery/help-desk/help-desk-4.jpeg',
        title: 'Screening Camp 2K25 Campus Concourse Crowd',
        caption: 'Hundreds of students gathering at the main concourse to participate in voluntary blood screening and awareness sessions.'
      }
    ],
  },
];
