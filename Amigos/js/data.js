/**
 * CareerMitra - Core Datasets
 * Extracted & enhanced from CareerMitra platform
 */

const INITIAL_PROFILE = {
  qualification: "Polytechnic Diploma",
  stream: "Electronics and Telecommunication",
  percentage: 78,
  state: "Maharashtra",
  exams: ["MHT-CET", "DSE CAP"],
  assessment: "Good",
  interests: ["Electronics", "Computers", "Defence"],
  skills: {
    Math: 7,
    Logic: 8,
    Coding: 6,
    "Hands-on Technical": 9,
    Communication: 6
  },
  geoMode: "Specific Area of Interest",
  area: "Pune Cluster",
  radius: "50 km",
  budget: 150000,
  hostel: true,
  language: "Marathi",
  languages: ["Marathi", "Hindi"],
  languageSource: "state",
  mentorPriority: "Best Match"
};

const LANGUAGE_OPTIONS = [
  { name: "English", nativeName: "English", states: ["Pan-India"], note: "Useful for college portals, forms, and technical terms." },
  { name: "Hindi", nativeName: "हिन्दी", states: ["Delhi", "Uttar Pradesh", "Madhya Pradesh", "Bihar", "Rajasthan", "Haryana", "Himachal Pradesh", "Uttarakhand", "Chhattisgarh", "Jharkhand"], note: "Helpful for families across Hindi-speaking regions." },
  { name: "Marathi", nativeName: "मराठी", states: ["Maharashtra"], note: "Recommended for Maharashtra CAP, DSE, MahaDBT, and parent counselling." },
  { name: "Tamil", nativeName: "தமிழ்", states: ["Tamil Nadu"], note: "Useful for Tamil Nadu students comparing NITs and state colleges." }
];

const STATE_LANGUAGE_MAP = {
  Maharashtra: "Marathi",
  "Tamil Nadu": "Tamil",
  Rajasthan: "Hindi",
  Delhi: "Hindi",
  "Uttar Pradesh": "Hindi",
  "Madhya Pradesh": "Hindi",
  Bihar: "Hindi",
  Haryana: "Hindi",
  Uttarakhand: "Hindi",
  "Himachal Pradesh": "Hindi",
  Chhattisgarh: "Hindi",
  Jharkhand: "Hindi"
};

function inferRegionalLanguage(state = "", area = "") {
  const normalizedState = String(state || "").trim().toLowerCase();
  const normalizedArea = String(area || "").trim().toLowerCase();

  const stateMatch = Object.keys(STATE_LANGUAGE_MAP).find(
    key => key.toLowerCase() === normalizedState || normalizedState.includes(key.toLowerCase())
  );
  if (stateMatch) return STATE_LANGUAGE_MAP[stateMatch];

  if (/pune|mumbai|nashik|nagpur|kolhapur|sangli|satara|thane|jalgaon|maharashtra/.test(normalizedArea)) return "Marathi";
  if (/chennai|trichy|tiruchirappalli|tamil/.test(normalizedArea)) return "Tamil";
  if (/jaipur|delhi|lucknow|bhopal|patna|hindi|north india/.test(normalizedArea)) return "Hindi";

  return "Hindi";
}

function enrichMentorLanguageSupport(mentor) {
  const current = Array.isArray(mentor.languages) ? mentor.languages : [];
  const text = [mentor.name, mentor.title, mentor.location, ...(mentor.expertise || [])].join(" ").toLowerCase();
  const additions = [];

  if (/mumbai|pune|nashik|nagpur|thane|satara|kolhapur|aurangabad|maharashtra|dse|mahadbt/.test(text)) additions.push("Marathi");
  if (/bengaluru|bangalore|karnataka|embedded|electronics|iot/.test(text)) additions.push("Kannada", "Tamil", "Malayalam");
  if (/gujarat|ahmedabad|surat|vadodara/.test(text)) additions.push("Gujarati");
  if (/scholarship|aid|grant|hostel|rural|parent/.test(text)) additions.push("Hindi", "Telugu", "Bengali", "Odia");
  if (/dse|admission|college|shortlist|cap|coep|vjti|spit|lateral/.test(text)) {
    additions.push("Hindi", "Gujarati", "Kannada", "Tamil", "Telugu", "Bengali", "Punjabi");
  }

  return {
    ...mentor,
    languages: Array.from(new Set([...current, ...additions, "English"].filter(Boolean)))
  };
}

const MENTORS_DATA = [
  {
    id: "aarti-deshmukh",
    name: "Aarti Deshmukh",
    title: "DSE Admissions Mentor, VJTI Alumna",
    location: "Mumbai",
    distanceKm: 7,
    price: 299,
    rating: 4.9,
    reviews: 186,
    match: 96,
    languages: ["English", "Hindi", "Marathi"],
    expertise: ["Maharashtra DSE", "Electronics", "College Shortlist"],
    nextSlot: "Today, 7:30 PM",
    initials: "AD",
    accent: "emerald",
    bio: "Helped 400+ diploma holders navigate Direct Second Year engineering CAP rounds into VJTI, COEP, and SPIT.",
    availableSlots: ["Today, 7:30 PM", "Tomorrow, 5:00 PM", "Friday, 8:00 PM"]
  },
  {
    id: "rohan-kulkarni",
    name: "Rohan Kulkarni",
    title: "COEP Senior, Lateral-Entry Guide",
    location: "Pune",
    distanceKm: 2,
    price: 199,
    rating: 4.8,
    reviews: 142,
    match: 94,
    languages: ["English", "Marathi"],
    expertise: ["Pune Cluster", "DSE CAP", "Budget Planning"],
    nextSlot: "Tomorrow, 6:00 PM",
    initials: "RK",
    accent: "sky",
    bio: "COEP Computer Engineering senior. Specialized in document verification, category benefits, and cutoffs for Pune institutes.",
    availableSlots: ["Tomorrow, 6:00 PM", "Saturday, 11:30 AM", "Sunday, 4:00 PM"]
  },
  {
    id: "farah-shaikh",
    name: "Farah Shaikh",
    title: "Scholarship & Hostel Advisor",
    location: "Nashik",
    distanceKm: 18,
    price: 149,
    rating: 4.7,
    reviews: 98,
    match: 89,
    languages: ["Hindi", "Marathi"],
    expertise: ["AICTE Pragati", "Hostels", "Parent Counselling"],
    nextSlot: "Today, 9:00 PM",
    initials: "FS",
    accent: "amber",
    bio: "Dedicated advisor focusing on rural and girl students looking for government aid, hostel admissions, and low-cost living solutions.",
    availableSlots: ["Today, 9:00 PM", "Thursday, 7:00 PM", "Saturday, 3:00 PM"]
  },
  {
    id: "sameer-nair",
    name: "Sameer Nair",
    title: "Embedded Systems Career Coach",
    location: "Bengaluru",
    distanceKm: 740,
    price: 399,
    rating: 4.9,
    reviews: 211,
    match: 86,
    languages: ["English", "Hindi", "Kannada", "Tamil", "Malayalam"],
    expertise: ["Electronics Jobs", "IoT Roadmap", "Core Internships"],
    nextSlot: "Sat, 11:00 AM",
    initials: "SN",
    accent: "indigo",
    bio: "10+ years in semiconductor and automotive firmware. Guides electronics and polytechnic graduates into core hardware tech roles.",
    availableSlots: ["Saturday, 11:00 AM", "Sunday, 2:00 PM", "Tuesday, 8:30 PM"]
  },
  {
    id: "tanvi-patil",
    name: "Tanvi Patil",
    title: "Software Engineer & SPIT Mentor",
    location: "Mumbai",
    distanceKm: 12,
    price: 249,
    rating: 4.8,
    reviews: 114,
    match: 91,
    languages: ["English", "Marathi", "Hindi"],
    expertise: ["Coding Prep", "MHT-CET Counseling", "DSE IT/CS"],
    nextSlot: "Tomorrow, 8:00 PM",
    initials: "TP",
    accent: "emerald",
    bio: "Ex-Diploma to B.Tech top scorer at SPIT Mumbai. Passionate about helping students transition into software development.",
    availableSlots: ["Tomorrow, 8:00 PM", "Friday, 6:30 PM", "Sunday, 10:00 AM"]
  },
  {
    id: "aniket-shinde",
    name: "Aniket Shinde",
    title: "Polytechnic Lecturer & Career Guide",
    location: "Satara",
    distanceKm: 45,
    price: 179,
    rating: 4.6,
    reviews: 79,
    match: 88,
    languages: ["Marathi", "Hindi"],
    expertise: ["Rural Mentorship", "Govt Poly Options", "MahaDBT"],
    nextSlot: "Today, 8:30 PM",
    initials: "AS",
    accent: "sky",
    bio: "Helps tier-3 and rural students build high-confidence career trajectories without spending on expensive coaching.",
    availableSlots: ["Today, 8:30 PM", "Thursday, 5:30 PM", "Saturday, 7:00 PM"]
  },
  {
    id: "mentor-anon-a",
    name: "Mentor A",
    title: "Verified Mechanical Placement Mentor",
    location: "Nagpur",
    distanceKm: 12,
    price: 149,
    rating: 4.7,
    reviews: 61,
    match: 90,
    languages: ["Marathi", "Hindi", "English"],
    expertise: ["Mechanical", "Campus Placements", "Resume Review"],
    nextSlot: "Today, 6:00 PM",
    initials: "M1",
    accent: "emerald",
    bio: "A verified senior kept anonymous by request. Specializes in mechanical branch placements and interview preparation for tier-2 city students.",
    availableSlots: ["Today, 6:00 PM", "Tomorrow, 7:00 PM", "Saturday, 4:00 PM"],
    anonymous: true
  },
  {
    id: "mentor-anon-b",
    name: "Mentor B",
    title: "Verified DSE Admissions Mentor",
    location: "Thane",
    distanceKm: 9,
    price: 179,
    rating: 4.8,
    reviews: 73,
    match: 91,
    languages: ["English", "Hindi", "Gujarati", "Punjabi"],
    expertise: ["DSE CAP", "Computer Engineering", "College Shortlist"],
    nextSlot: "Tomorrow, 6:30 PM",
    initials: "M2",
    accent: "sky",
    bio: "A verified senior kept anonymous by request. Guides diploma students through DSE lateral-entry form filling and preference ordering.",
    availableSlots: ["Tomorrow, 6:30 PM", "Friday, 5:00 PM", "Sunday, 11:00 AM"],
    anonymous: true
  },
  {
    id: "mentor-anon-c",
    name: "Mentor C",
    title: "Verified Scholarship & Aid Mentor",
    location: "Aurangabad",
    distanceKm: 18,
    price: 149,
    rating: 4.6,
    reviews: 54,
    match: 87,
    languages: ["Marathi", "English", "Hindi", "Telugu", "Bengali", "Odia"],
    expertise: ["MahaDBT", "AICTE Pragati", "Budget Planning"],
    nextSlot: "Today, 8:00 PM",
    initials: "M3",
    accent: "amber",
    bio: "A verified senior kept anonymous by request. Focuses on helping first-generation students identify every scholarship they qualify for.",
    availableSlots: ["Today, 8:00 PM", "Wednesday, 6:00 PM", "Saturday, 9:00 AM"],
    anonymous: true
  },
  {
    id: "mentor-anon-d",
    name: "Mentor D",
    title: "Verified Electronics & Telecom Mentor",
    location: "Kolhapur",
    distanceKm: 22,
    price: 199,
    rating: 4.9,
    reviews: 88,
    match: 93,
    languages: ["English", "Marathi", "Hindi", "Kannada"],
    expertise: ["Electronics", "Interview Prep", "Portfolio Projects"],
    nextSlot: "Tomorrow, 7:30 PM",
    initials: "M4",
    accent: "emerald",
    bio: "A verified senior kept anonymous by request. Helps electronics and telecom students build placement-ready portfolios.",
    availableSlots: ["Tomorrow, 7:30 PM", "Thursday, 8:00 PM", "Sunday, 5:00 PM"],
    anonymous: true
  }
];

const COLLEGES_DATA = [
  // --- PUNE CLUSTER ---
  {
    id: "coep-pune",
    name: "COEP Technological University",
    shortName: "COEP Pune",
    city: "Pune",
    cluster: "Pune Cluster",
    state: "Maharashtra",
    type: "Government Autonomous",
    acceptsDiplomaLateral: true,
    lateralDetails: "Accepts Maharashtra DSE lateral entry directly into 2nd year B.Tech based on diploma aggregate marks.",
    coordinates: { lat: 18.5294, lng: 73.8566 },
    nearestStation: "Shivajinagar Railway Station (400m)",
    nearestBus: "Shivajinagar Bus Stand (600m)",
    fees: 95000,
    accreditation: "AICTE, NAAC A+",
    cutoffs: "MHT-CET (98.8+ %ile) and Maharashtra DSE CAP (95%+ in Diploma)",
    overallAvg: 11.8,
    median: 9.7,
    route: "MHT-CET / DSE",
    established: 1854,
    campusSize: "36 Acres",
    topRecruiters: ["Mercedes-Benz", "Mastercard", "Bajaj Auto", "Tata Motors", "Microsoft"],
    branches: [
      { branch: "Computer Engineering", avg: 15.1, median: 12.8, placed: 88 },
      { branch: "Electronics & Telecomm", avg: 10.4, median: 8.9, placed: 84 },
      { branch: "Civil Engineering", avg: 6.2, median: 5.5, placed: 76 },
      { branch: "Mechanical Engineering", avg: 8.9, median: 7.8, placed: 87 }
    ],
    pgs: [
      {
        name: "Shivajinagar Study Stay",
        type: "Co-ed",
        distance: "650m from Main Gate",
        rent: "₹5,500 - ₹8,500/month",
        rating: 4.2,
        reviews: 107,
        amenities: ["WiFi", "Mess", "CCTV", "Library Room"]
      },
      {
        name: "FC Road Academic Haven",
        type: "Boys Hostel",
        distance: "1.1 km from COEP",
        rent: "₹6,000 - ₹9,000/month",
        rating: 4.4,
        reviews: 83,
        amenities: ["Attached Bath", "WiFi", "Daily Cleaning", "Mess"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 9.8, median: 8.1, rate: 81 },
      { year: "2022", avg: 10.9, median: 9.0, rate: 85 },
      { year: "2023", avg: 11.8, median: 9.7, rate: 89 }
    ]
  },
  {
    id: "pict-pune",
    name: "Pune Institute of Computer Technology (PICT)",
    shortName: "PICT Pune",
    city: "Pune",
    cluster: "Pune Cluster",
    state: "Maharashtra",
    type: "Private Autonomous",
    acceptsDiplomaLateral: true,
    lateralDetails: "Maharashtra DSE CAP quota for Computer, IT, and AI/DS. Highly competitive cutoffs for polytechnic top rankers.",
    coordinates: { lat: 18.4575, lng: 73.8508 },
    nearestStation: "Pune Junction (9 km), Katraj Bus Depot (1.5 km)",
    nearestBus: "Dhankawadi Bus Stop (300m)",
    fees: 110000,
    accreditation: "AICTE, NBA, NAAC A+",
    cutoffs: "MHT-CET (99.1+ %ile), DSE Diploma (96.5%+)",
    overallAvg: 13.5,
    median: 11.0,
    route: "MHT-CET / DSE",
    established: 1983,
    campusSize: "5 Acres (Dedicated Tech Campus)",
    topRecruiters: ["Amazon", "Bloomberg", "PhonePe", "Credit Suisse", "Rakuten"],
    branches: [
      { branch: "Computer Engineering", avg: 15.8, median: 13.0, placed: 94 },
      { branch: "Information Technology", avg: 14.2, median: 11.8, placed: 93 },
      { branch: "Electronics & Telecomm", avg: 9.8, median: 8.5, placed: 88 }
    ],
    pgs: [
      {
        name: "Dhankawadi Tech Residency",
        type: "Boys PG",
        distance: "400m from PICT Gate",
        rent: "₹5,000 - ₹8,000/month",
        rating: 4.3,
        reviews: 95,
        amenities: ["High-speed WiFi", "Study Desks", "Mess", "CCTV"]
      },
      {
        name: "Katraj Green Meadows PG",
        type: "Girls PG",
        distance: "750m from Campus",
        rent: "₹5,500 - ₹9,000/month",
        rating: 4.5,
        reviews: 81,
        amenities: ["Attached Bathroom", "WiFi", "Security", "Purified Water"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 10.5, median: 8.8, rate: 89 },
      { year: "2022", avg: 12.0, median: 9.9, rate: 91 },
      { year: "2023", avg: 13.5, median: 11.0, rate: 93 }
    ]
  },
  {
    id: "pccoe-pune",
    name: "Pimpri Chinchwad College of Engineering (PCCOE)",
    shortName: "PCCOE Pune",
    city: "Pune",
    cluster: "Pune Cluster",
    state: "Maharashtra",
    type: "Autonomous",
    acceptsDiplomaLateral: true,
    lateralDetails: "Central CAP rounds for direct 2nd-year entry. Excellent industrial placement ecosystem in Pune auto & IT corridor.",
    coordinates: { lat: 18.6517, lng: 73.7629 },
    nearestStation: "Akurdi Railway Station (800m)",
    nearestBus: "Nigdi Pradhikaran Bus Stand (1 km)",
    fees: 135000,
    accreditation: "NAAC A, NBA Accredited",
    cutoffs: "MHT-CET (96.5+ %ile), DSE (92.8%+)",
    overallAvg: 8.4,
    median: 7.2,
    route: "MHT-CET / DSE",
    established: 1999,
    campusSize: "13 Acres",
    topRecruiters: ["TCS Digital", "Capgemini", "KPIT", "Cummins", "Infosys"],
    branches: [
      { branch: "Computer Engineering", avg: 10.2, median: 8.5, placed: 91 },
      { branch: "Information Technology", avg: 9.4, median: 7.8, placed: 89 },
      { branch: "Mechanical Engineering", avg: 6.5, median: 5.8, placed: 85 }
    ],
    pgs: [
      {
        name: "Akurdi Scholar Home",
        type: "Co-ed",
        distance: "500m from Akurdi Station",
        rent: "₹4,500 - ₹7,500/month",
        rating: 4.2,
        reviews: 64,
        amenities: ["WiFi", "Mess", "RO Water", "Parking"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 6.5, median: 5.5, rate: 82 },
      { year: "2022", avg: 7.4, median: 6.3, rate: 86 },
      { year: "2023", avg: 8.4, median: 7.2, rate: 88 }
    ]
  },
  {
    id: "vit-pune",
    name: "Vishwakarma Institute of Technology (VIT Pune)",
    shortName: "VIT Pune",
    city: "Pune",
    cluster: "Pune Cluster",
    state: "Maharashtra",
    type: "Private Autonomous",
    acceptsDiplomaLateral: true,
    lateralDetails: "Accepts DSE lateral entry across CS, IT, AI, Instrumentation, and Mechanical branches.",
    coordinates: { lat: 18.4636, lng: 73.8682 },
    nearestStation: "Pune Junction (7.5 km)",
    nearestBus: "Bibwewadi Upper Bus Depot (500m)",
    fees: 185000,
    accreditation: "NAAC A++, NBA Accredited",
    cutoffs: "MHT-CET (97.4+ %ile), DSE (93.9%+)",
    overallAvg: 9.8,
    median: 8.0,
    route: "MHT-CET / DSE",
    established: 1983,
    campusSize: "17.5 Acres",
    topRecruiters: ["Nvidia", "ZS Associates", "Barclays", "Siemens", "Accenture"],
    branches: [
      { branch: "Computer Engineering", avg: 12.4, median: 10.2, placed: 91 },
      { branch: "AI & Data Science", avg: 11.2, median: 9.5, placed: 89 },
      { branch: "Chemical Engineering", avg: 6.8, median: 6.0, placed: 80 }
    ],
    pgs: [
      {
        name: "Bibwewadi Heights PG",
        type: "Co-ed",
        distance: "350m from VIT Gate",
        rent: "₹6,000 - ₹9,500/month",
        rating: 4.3,
        reviews: 72,
        amenities: ["WiFi", "Mess", "CCTV", "Power Backup"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 7.8, median: 6.8, rate: 84 },
      { year: "2022", avg: 8.9, median: 7.4, rate: 88 },
      { year: "2023", avg: 9.8, median: 8.0, rate: 90 }
    ]
  },
  {
    id: "cummins-pune",
    name: "MKSSS's Cummins College of Engineering for Women",
    shortName: "Cummins Pune",
    city: "Pune",
    cluster: "Pune Cluster",
    state: "Maharashtra",
    type: "Private Autonomous (All Women)",
    acceptsDiplomaLateral: true,
    lateralDetails: "Top choice for female diploma engineers. 100% eligibility for AICTE Pragati Scholarship (₹50,000/yr).",
    coordinates: { lat: 18.4886, lng: 73.8173 },
    nearestStation: "Shivajinagar Station (6.5 km)",
    nearestBus: "Karvenagar Cummins Bus Stop (100m)",
    fees: 175000,
    accreditation: "NAAC A+, NBA Accredited",
    cutoffs: "MHT-CET (96.8+ %ile), DSE (92.5%+)",
    overallAvg: 10.4,
    median: 8.5,
    route: "MHT-CET / DSE",
    established: 1991,
    campusSize: "4 Acres",
    topRecruiters: ["Goldman Sachs", "Cummins India", "Cisco", "Deutsche Bank", "Microsoft"],
    branches: [
      { branch: "Computer Engineering", avg: 13.5, median: 11.2, placed: 94 },
      { branch: "Information Technology", avg: 12.1, median: 10.0, placed: 92 },
      { branch: "Instrumentation", avg: 7.8, median: 6.8, placed: 86 }
    ],
    pgs: [
      {
        name: "Karvenagar Mahila Hostel",
        type: "Girls Hostel",
        distance: "200m from Campus",
        rent: "₹5,000 - ₹8,500/month",
        rating: 4.6,
        reviews: 112,
        amenities: ["Biometric Access", "24/7 Security", "Mess", "WiFi"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 8.2, median: 7.0, rate: 88 },
      { year: "2022", avg: 9.3, median: 7.8, rate: 91 },
      { year: "2023", avg: 10.4, median: 8.5, rate: 93 }
    ]
  },

  // --- MUMBAI CLUSTER ---
  {
    id: "vjti-mumbai",
    name: "VJTI Mumbai (Veermata Jijabai Technological Institute)",
    shortName: "VJTI Mumbai",
    city: "Mumbai",
    cluster: "Mumbai Cluster",
    state: "Maharashtra",
    type: "Government Autonomous",
    acceptsDiplomaLateral: true,
    lateralDetails: "Maharashtra DSE seats through CAP; direct 2nd-year entry available across all branches.",
    coordinates: { lat: 19.0211, lng: 72.8566 },
    nearestStation: "Matunga Central (800m), Wadala Harbour (1 km)",
    nearestBus: "Five Gardens Bus Stop (300m)",
    fees: 85000,
    accreditation: "AICTE, NBA Accredited",
    cutoffs: "MHT-CET (98.5+ %ile) for 1st Year, DSE CAP (94.2%+ Diploma) for Lateral Entry",
    overallAvg: 14.3,
    median: 11.2,
    route: "MHT-CET / DSE",
    established: 1887,
    campusSize: "16 Acres",
    topRecruiters: ["Morgan Stanley", "Google", "Texas Instruments", "Siemens", "L&T"],
    branches: [
      { branch: "Computer Engineering", avg: 16.35, median: 14.2, placed: 89 },
      { branch: "Information Technology", avg: 15.0, median: 13.1, placed: 91 },
      { branch: "Electronics & Telecomm", avg: 12.8, median: 10.5, placed: 86 },
      { branch: "Mechanical Engineering", avg: 7.0, median: 6.4, placed: 99 }
    ],
    pgs: [
      {
        name: "Dadar Student Nest",
        type: "Girls PG",
        distance: "500m from North Gate",
        rent: "₹7,500 - ₹11,500/month",
        rating: 4.3,
        reviews: 92,
        amenities: ["WiFi", "Mess", "CCTV", "Study Desk"]
      },
      {
        name: "Matunga Budget Rooms",
        type: "Boys PG",
        distance: "900m from Five Gardens Gate",
        rent: "₹6,500 - ₹10,000/month",
        rating: 4.1,
        reviews: 74,
        amenities: ["WiFi", "Power Backup", "Laundry", "Mess Option"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 11.4, median: 9.2, rate: 84 },
      { year: "2022", avg: 13.1, median: 10.5, rate: 88 },
      { year: "2023", avg: 14.3, median: 11.2, rate: 91 }
    ]
  },
  {
    id: "spit-mumbai",
    name: "Sardar Patel Institute of Technology (SPIT)",
    shortName: "SPIT Mumbai",
    city: "Mumbai",
    cluster: "Mumbai Cluster",
    state: "Maharashtra",
    type: "Private Autonomous",
    acceptsDiplomaLateral: true,
    lateralDetails: "Accepts DSE CAP quota students into 2nd year for Computer, IT, and AI/Data branches.",
    coordinates: { lat: 19.1232, lng: 72.8361 },
    nearestStation: "Andheri Railway & Metro Station (1.8 km)",
    nearestBus: "Bhavan's College Bus Stop (150m)",
    fees: 175000,
    accreditation: "AICTE, NAAC A+",
    cutoffs: "MHT-CET (98.2+ %ile), DSE (93.5%+)",
    overallAvg: 15.2,
    median: 12.0,
    route: "MHT-CET / DSE",
    established: 1962,
    campusSize: "47 Acres (Bhavan's Campus)",
    topRecruiters: ["Amazon", "Morgan Stanley", "PhonePe", "Barclays", "Oracle"],
    branches: [
      { branch: "Computer Engineering", avg: 17.8, median: 14.5, placed: 94 },
      { branch: "Information Technology", avg: 15.9, median: 13.0, placed: 92 },
      { branch: "Electronics & Telecomm", avg: 11.5, median: 9.2, placed: 88 }
    ],
    pgs: [
      {
        name: "Andheri West Student Villa",
        type: "Co-ed",
        distance: "800m from SPIT Gate",
        rent: "₹9,000 - ₹13,500/month",
        rating: 4.5,
        reviews: 79,
        amenities: ["WiFi", "Mess", "Air Conditioning", "CCTV"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 12.5, median: 10.2, rate: 89 },
      { year: "2022", avg: 14.1, median: 11.5, rate: 92 },
      { year: "2023", avg: 15.2, median: 12.0, rate: 95 }
    ]
  },
  {
    id: "djsce-mumbai",
    name: "Dwarkadas J. Sanghvi College of Engineering (DJSCE)",
    shortName: "DJ Sanghvi",
    city: "Mumbai",
    cluster: "Mumbai Cluster",
    state: "Maharashtra",
    type: "Private Autonomous",
    acceptsDiplomaLateral: true,
    lateralDetails: "Lateral entry seats via Maharashtra DSE CAP. Premier coding culture with strong US tech firm hiring.",
    coordinates: { lat: 19.1077, lng: 72.8373 },
    nearestStation: "Vile Parle Station (1.2 km)",
    nearestBus: "Mithibai College Bus Stop (300m)",
    fees: 215000,
    accreditation: "NAAC A+, NBA Accredited",
    cutoffs: "MHT-CET (97.9+ %ile), DSE (94.0%+)",
    overallAvg: 12.8,
    median: 10.5,
    route: "MHT-CET / DSE",
    established: 1994,
    campusSize: "4 Acres (SVKM Campus)",
    topRecruiters: ["J.P. Morgan", "Deloitte", "Nomura", "Cisco", "Quantiphi"],
    branches: [
      { branch: "Computer Engineering", avg: 14.5, median: 12.0, placed: 92 },
      { branch: "Information Technology", avg: 13.2, median: 11.0, placed: 90 },
      { branch: "Mechanical", avg: 7.2, median: 6.2, placed: 81 }
    ],
    pgs: [
      {
        name: "Vile Parle Scholar Nest",
        type: "Boys & Girls PG",
        distance: "600m from DJSCE",
        rent: "₹8,500 - ₹14,000/month",
        rating: 4.4,
        reviews: 86,
        amenities: ["WiFi", "Mess", "AC", "Laundry"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 9.9, median: 8.2, rate: 85 },
      { year: "2022", avg: 11.2, median: 9.3, rate: 89 },
      { year: "2023", avg: 12.8, median: 10.5, rate: 91 }
    ]
  },
  {
    id: "tsec-mumbai",
    name: "Thadomal Shahani Engineering College (TSEC)",
    shortName: "TSEC Bandra",
    city: "Mumbai",
    cluster: "Mumbai Cluster",
    state: "Maharashtra",
    type: "Private Autonomous",
    acceptsDiplomaLateral: true,
    lateralDetails: "DSE lateral entry across Computer, IT, AI/DS, and Chemical Engineering in heart of Bandra.",
    coordinates: { lat: 19.0645, lng: 72.8358 },
    nearestStation: "Bandra Railway Station (1.5 km), Khar Road (1.1 km)",
    nearestBus: "National College Bus Stop (200m)",
    fees: 198000,
    accreditation: "NBA, AICTE Approved",
    cutoffs: "MHT-CET (96.8+ %ile), DSE (91.5%+)",
    overallAvg: 10.6,
    median: 8.8,
    route: "MHT-CET / DSE",
    established: 1983,
    campusSize: "5 Acres (Bandra Linking Rd)",
    topRecruiters: ["Morgan Stanley", "UBS", "Amadeus", "EY", "Accenture"],
    branches: [
      { branch: "Computer Engineering", avg: 12.8, median: 10.4, placed: 91 },
      { branch: "Information Technology", avg: 11.5, median: 9.5, placed: 89 },
      { branch: "Chemical Engineering", avg: 6.9, median: 6.0, placed: 82 }
    ],
    pgs: [
      {
        name: "Khar West Student Living",
        type: "Co-ed",
        distance: "700m from TSEC",
        rent: "₹9,000 - ₹14,000/month",
        rating: 4.2,
        reviews: 58,
        amenities: ["WiFi", "AC", "Cleaning", "Food Included"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 8.4, median: 7.2, rate: 83 },
      { year: "2022", avg: 9.6, median: 8.0, rate: 87 },
      { year: "2023", avg: 10.6, median: 8.8, rate: 90 }
    ]
  },
  {
    id: "kjsomaiya-mumbai",
    name: "K.J. Somaiya College of Engineering (KJSCE)",
    shortName: "KJ Somaiya",
    city: "Mumbai",
    cluster: "Mumbai Cluster",
    state: "Maharashtra",
    type: "Private Autonomous / Somaiya Vidyavihar",
    acceptsDiplomaLateral: true,
    lateralDetails: "Accepts lateral entry under Somaiya Vidyavihar University quota with sprawling 65-acre campus.",
    coordinates: { lat: 19.0735, lng: 72.8997 },
    nearestStation: "Vidyavihar Station (500m)",
    nearestBus: "Somaiya College Gate Stop (100m)",
    fees: 325000,
    accreditation: "NAAC A, AICTE",
    cutoffs: "PERA CET / MHT-CET / DSE (90%+)",
    overallAvg: 10.2,
    median: 8.5,
    route: "MHT-CET / SVU CET",
    established: 1983,
    campusSize: "65 Acres (Sprawling Green Campus)",
    topRecruiters: ["Microsoft", "Capgemini", "Accenture", "L&T Infotech", "Jio Platforms"],
    branches: [
      { branch: "Computer Engineering", avg: 12.0, median: 9.8, placed: 90 },
      { branch: "Information Technology", avg: 10.8, median: 9.0, placed: 88 },
      { branch: "Electronics", avg: 7.5, median: 6.5, placed: 81 }
    ],
    pgs: [
      {
        name: "Vidyavihar Campus Hostel",
        type: "On-campus Hostel",
        distance: "Inside Somaiya Campus",
        rent: "₹8,000 - ₹12,000/month",
        rating: 4.5,
        reviews: 140,
        amenities: ["Sports Grounds", "Mess", "WiFi", "Medical Center"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 8.0, median: 6.8, rate: 82 },
      { year: "2022", avg: 9.1, median: 7.5, rate: 86 },
      { year: "2023", avg: 10.2, median: 8.5, rate: 89 }
    ]
  },
  {
    id: "iit-bombay",
    name: "IIT Bombay (Indian Institute of Technology)",
    shortName: "IIT Bombay",
    city: "Mumbai",
    cluster: "Mumbai Cluster",
    state: "Maharashtra",
    type: "Institute of National Importance",
    acceptsDiplomaLateral: false,
    lateralDetails: "No direct lateral entry under central quota for B.Tech. Admission solely via JEE Advanced for 1st-year entry.",
    coordinates: { lat: 19.1334, lng: 72.9133 },
    nearestStation: "Kanjurmarg Station (3 km), Powai Metro (1 km)",
    nearestBus: "IIT Main Gate Bus Stop (50m)",
    fees: 228000,
    accreditation: "MoE Institute of National Importance",
    cutoffs: "JEE Advanced Top 5,000 ranks for 1st Year B.Tech only",
    overallAvg: 26.45,
    median: 20.0,
    route: "JEE Advanced",
    established: 1958,
    campusSize: "550 Acres",
    topRecruiters: ["Apple", "Google", "Microsoft", "Qualcomm", "Jane Street"],
    branches: [
      { branch: "Computer Science", avg: 47.7, median: 38.2, placed: 93 },
      { branch: "Electrical", avg: 30.8, median: 24.5, placed: 91 },
      { branch: "Mechanical", avg: 18.4, median: 16.0, placed: 86 }
    ],
    pgs: [
      {
        name: "Powai Scholar Residency",
        type: "Boys PG",
        distance: "700m from Main Gate",
        rent: "₹9,500 - ₹14,000/month",
        rating: 4.4,
        reviews: 128,
        amenities: ["WiFi", "Mess", "CCTV", "Power Backup"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 22.0, median: 17.5, rate: 89 },
      { year: "2022", avg: 24.8, median: 18.9, rate: 92 },
      { year: "2023", avg: 26.45, median: 20.0, rate: 94 }
    ]
  },

  // --- SANGLI & KOLHAPUR CLUSTER ---
  {
    id: "walchand-sangli",
    name: "Walchand College of Engineering (WCE Sangli)",
    shortName: "Walchand Sangli",
    city: "Sangli",
    cluster: "Sangli / Kolhapur",
    state: "Maharashtra",
    type: "Government Autonomous",
    acceptsDiplomaLateral: true,
    lateralDetails: "Top choice for Western Maharashtra & rural students. Highly regarded DSE lateral entry seats with subsidized fees.",
    coordinates: { lat: 16.8456, lng: 74.6019 },
    nearestStation: "Vishrambag Station (1 km), Sangli Railway Station (4 km)",
    nearestBus: "Vishrambag Bus Stand (800m)",
    fees: 85000,
    accreditation: "AICTE, NBA, NAAC A",
    cutoffs: "MHT-CET (97.8+ %ile), DSE CAP (94.0%+)",
    overallAvg: 10.2,
    median: 8.5,
    route: "MHT-CET / DSE",
    established: 1947,
    campusSize: "90 Acres (Sprawling Green Campus)",
    topRecruiters: ["Google", "Amazon", "John Deere", "Atlas Copco", "Infosys"],
    branches: [
      { branch: "Computer Science", avg: 13.8, median: 11.2, placed: 93 },
      { branch: "Information Technology", avg: 12.0, median: 10.0, placed: 91 },
      { branch: "Electrical Engineering", avg: 7.8, median: 6.8, placed: 86 },
      { branch: "Civil Engineering", avg: 5.8, median: 5.0, placed: 79 }
    ],
    pgs: [
      {
        name: "Vishrambag Student Rooms",
        type: "Boys & Girls PG",
        distance: "400m from WCE Gate",
        rent: "₹3,500 - ₹6,000/month",
        rating: 4.3,
        reviews: 91,
        amenities: ["WiFi", "Mess", "Study Desk", "Water Purifier"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 7.9, median: 6.8, rate: 84 },
      { year: "2022", avg: 9.1, median: 7.5, rate: 88 },
      { year: "2023", avg: 10.2, median: 8.5, rate: 91 }
    ]
  },
  {
    id: "gce-karad",
    name: "Government College of Engineering, Karad (GCE Karad)",
    shortName: "GCE Karad",
    city: "Karad",
    cluster: "Sangli / Kolhapur",
    state: "Maharashtra",
    type: "Government Autonomous",
    acceptsDiplomaLateral: true,
    lateralDetails: "State government engineering institute. Ultra-low tuition fees (approx ₹80k/yr) and complete reservation fee waiver.",
    coordinates: { lat: 17.2917, lng: 74.1952 },
    nearestStation: "Karad Railway Station (3.5 km)",
    nearestBus: "Vidyanagar Karad Bus Stand (500m)",
    fees: 82000,
    accreditation: "AICTE, NBA Accredited",
    cutoffs: "MHT-CET (95.0+ %ile), DSE (90.5%+)",
    overallAvg: 7.2,
    median: 6.2,
    route: "MHT-CET / DSE",
    established: 1960,
    campusSize: "40 Acres",
    topRecruiters: ["TCS", "Cognizant", "L&T", "Bharat Forge", "Jindal Steel"],
    branches: [
      { branch: "Information Technology", avg: 8.5, median: 7.2, placed: 87 },
      { branch: "Mechanical Engineering", avg: 6.2, median: 5.5, placed: 84 },
      { branch: "Electrical Engineering", avg: 5.9, median: 5.2, placed: 80 }
    ],
    pgs: [
      {
        name: "Vidyanagar Student Stay",
        type: "Co-ed",
        distance: "300m from GCE Gate",
        rent: "₹3,000 - ₹5,500/month",
        rating: 4.1,
        reviews: 53,
        amenities: ["Mess", "WiFi", "Hot Water", "CCTV"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 5.5, median: 4.8, rate: 78 },
      { year: "2022", avg: 6.4, median: 5.4, rate: 82 },
      { year: "2023", avg: 7.2, median: 6.2, rate: 85 }
    ]
  },
  {
    id: "dypatil-kolhapur",
    name: "D.Y. Patil College of Engineering & Technology, Kolhapur",
    shortName: "DY Patil Kolhapur",
    city: "Kolhapur",
    cluster: "Sangli / Kolhapur",
    state: "Maharashtra",
    type: "Autonomous",
    acceptsDiplomaLateral: true,
    lateralDetails: "Direct lateral entry for South Maharashtra students across CS, Data Science, and Civil streams.",
    coordinates: { lat: 16.7197, lng: 74.2433 },
    nearestStation: "Chhatrapati Shahu Maharaj Terminus (4 km)",
    nearestBus: "Kasaba Bawada Bus Stand (400m)",
    fees: 105000,
    accreditation: "NAAC A, NBA",
    cutoffs: "MHT-CET (90.5+ %ile), DSE (86.0%+)",
    overallAvg: 5.8,
    median: 5.0,
    route: "MHT-CET / DSE",
    established: 1984,
    campusSize: "15 Acres",
    topRecruiters: ["Wipro", "Capgemini", "Kirloskar", "DXC Technology"],
    branches: [
      { branch: "Computer Science", avg: 7.2, median: 6.0, placed: 85 },
      { branch: "Electronics", avg: 5.2, median: 4.5, placed: 78 }
    ],
    pgs: [
      {
        name: "Bawada Student Rooms",
        type: "Boys PG",
        distance: "300m from Gate",
        rent: "₹3,000 - ₹5,000/month",
        rating: 4.0,
        reviews: 44,
        amenities: ["Mess", "WiFi", "RO Water"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 4.5, median: 3.8, rate: 74 },
      { year: "2022", avg: 5.1, median: 4.4, rate: 79 },
      { year: "2023", avg: 5.8, median: 5.0, rate: 83 }
    ]
  },

  // --- NASHIK & NORTH MAHARASHTRA CLUSTER ---
  {
    id: "kkwagh-nashik",
    name: "K.K. Wagh Institute of Engineering Education & Research",
    shortName: "KK Wagh Nashik",
    city: "Nashik",
    cluster: "Nashik & North Maharashtra",
    state: "Maharashtra",
    type: "Autonomous",
    acceptsDiplomaLateral: true,
    lateralDetails: "Largest and oldest engineering institution in Nashik. Strong DSE lateral entry intake for North Maharashtra candidates.",
    coordinates: { lat: 19.9975, lng: 73.8267 },
    nearestStation: "Nashik Road Railway Station (9 km)",
    nearestBus: "Amrutdham Panchavati Bus Stop (200m)",
    fees: 125000,
    accreditation: "NAAC A, NBA Accredited",
    cutoffs: "MHT-CET (93.8+ %ile), DSE (89.5%+)",
    overallAvg: 6.8,
    median: 5.8,
    route: "MHT-CET / DSE",
    established: 1984,
    campusSize: "23 Acres",
    topRecruiters: ["Bosch", "Mahindra & Mahindra", "TCS", "Siemens", "Atlas Copco"],
    branches: [
      { branch: "Computer Engineering", avg: 8.6, median: 7.2, placed: 89 },
      { branch: "Information Technology", avg: 7.8, median: 6.8, placed: 87 },
      { branch: "Mechanical Engineering", avg: 5.4, median: 4.8, placed: 82 }
    ],
    pgs: [
      {
        name: "Amrutdham Scholar Stay",
        type: "Co-ed",
        distance: "400m from KK Wagh Gate",
        rent: "₹4,000 - ₹6,500/month",
        rating: 4.3,
        reviews: 77,
        amenities: ["WiFi", "Mess Option", "Security", "Solar Water"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 5.2, median: 4.5, rate: 79 },
      { year: "2022", avg: 6.0, median: 5.1, rate: 84 },
      { year: "2023", avg: 6.8, median: 5.8, rate: 87 }
    ]
  },
  {
    id: "gce-jalgaon",
    name: "Government College of Engineering, Jalgaon (GCEJ)",
    shortName: "GCE Jalgaon",
    city: "Jalgaon",
    cluster: "Nashik & North Maharashtra",
    state: "Maharashtra",
    type: "Government Autonomous",
    acceptsDiplomaLateral: true,
    lateralDetails: "Affordable government institute with standard DSE CAP reservation benefits.",
    coordinates: { lat: 20.9785, lng: 75.5492 },
    nearestStation: "Jalgaon Junction (4.5 km)",
    nearestBus: "NH-6 Bypass Bus Stop (400m)",
    fees: 78000,
    accreditation: "AICTE Approved, NBA",
    cutoffs: "MHT-CET (91.2+ %ile), DSE (85.5%+)",
    overallAvg: 5.4,
    median: 4.8,
    route: "MHT-CET / DSE",
    established: 1996,
    campusSize: "20 Acres",
    topRecruiters: ["Jain Irrigation", "TCS", "Cognizant", "Supreme Industries"],
    branches: [
      { branch: "Computer Engineering", avg: 6.8, median: 5.5, placed: 84 },
      { branch: "Instrumentation", avg: 4.8, median: 4.2, placed: 76 }
    ],
    pgs: [
      {
        name: "Jalgaon Green Campus PG",
        type: "Boys PG",
        distance: "500m from Gate",
        rent: "₹3,000 - ₹4,500/month",
        rating: 4.0,
        reviews: 38,
        amenities: ["Mess", "WiFi", "RO Water"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 4.2, median: 3.6, rate: 72 },
      { year: "2022", avg: 4.8, median: 4.2, rate: 77 },
      { year: "2023", avg: 5.4, median: 4.8, rate: 81 }
    ]
  },

  // --- NAGPUR & VIDARBHA CLUSTER ---
  {
    id: "vnit-nagpur",
    name: "VNIT Nagpur (Visvesvaraya National Institute of Technology)",
    shortName: "VNIT Nagpur",
    city: "Nagpur",
    cluster: "Nagpur & Vidarbha",
    state: "Maharashtra",
    type: "Institute of National Importance / NIT",
    acceptsDiplomaLateral: false,
    lateralDetails: "Central NIT admissions strictly through JEE Main (CSAB/JoSAA). Direct diploma lateral entry not offered.",
    coordinates: { lat: 21.1255, lng: 79.0515 },
    nearestStation: "Nagpur Junction (5.5 km), South Ambazari Metro (800m)",
    nearestBus: "VNIT Gate Bus Stop (100m)",
    fees: 165000,
    accreditation: "MoE Institute of National Importance",
    cutoffs: "JEE Main Top 25,000 Ranks",
    overallAvg: 13.8,
    median: 11.2,
    route: "JEE Main (JoSAA)",
    established: 1960,
    campusSize: "215 Acres",
    topRecruiters: ["Amazon", "Texas Instruments", "Qualcomm", "Goldman Sachs", "L&T"],
    branches: [
      { branch: "Computer Science", avg: 18.5, median: 15.0, placed: 95 },
      { branch: "Electronics", avg: 14.2, median: 11.8, placed: 91 },
      { branch: "Mechanical", avg: 9.8, median: 8.5, placed: 86 }
    ],
    pgs: [
      {
        name: "Ambazari Student Residence",
        type: "Co-ed",
        distance: "600m from VNIT Gate",
        rent: "₹5,500 - ₹9,000/month",
        rating: 4.4,
        reviews: 98,
        amenities: ["WiFi", "Mess", "CCTV", "Power Backup"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 10.8, median: 9.0, rate: 87 },
      { year: "2022", avg: 12.4, median: 10.2, rate: 91 },
      { year: "2023", avg: 13.8, median: 11.2, rate: 93 }
    ]
  },
  {
    id: "rcoem-nagpur",
    name: "Shri Ramdeobaba College of Engineering & Management (RCOEM)",
    shortName: "RCOEM Nagpur",
    city: "Nagpur",
    cluster: "Nagpur & Vidarbha",
    state: "Maharashtra",
    type: "Private Autonomous",
    acceptsDiplomaLateral: true,
    lateralDetails: "Top autonomous institute in Vidarbha region with active DSE lateral entry seats.",
    coordinates: { lat: 21.1764, lng: 79.0617 },
    nearestStation: "Nagpur Railway Station (6 km)",
    nearestBus: "Katol Road Bus Stop (250m)",
    fees: 165000,
    accreditation: "NAAC A+, NBA Accredited",
    cutoffs: "MHT-CET (95.5+ %ile), DSE (91.0%+)",
    overallAvg: 7.8,
    median: 6.5,
    route: "MHT-CET / DSE",
    established: 1984,
    campusSize: "20 Acres",
    topRecruiters: ["Accenture", "TCS Digital", "Persistent Systems", "Capgemini"],
    branches: [
      { branch: "Computer Science", avg: 9.6, median: 8.0, placed: 91 },
      { branch: "Electronics & Telecomm", avg: 7.0, median: 6.0, placed: 84 }
    ],
    pgs: [
      {
        name: "Katol Road Scholar PG",
        type: "Co-ed",
        distance: "400m from RCOEM",
        rent: "₹4,500 - ₹7,500/month",
        rating: 4.2,
        reviews: 67,
        amenities: ["WiFi", "Mess", "Security"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 6.0, median: 5.2, rate: 82 },
      { year: "2022", avg: 6.9, median: 5.8, rate: 86 },
      { year: "2023", avg: 7.8, median: 6.5, rate: 89 }
    ]
  },

  // --- PAN-INDIA PREMIER ---
  {
    id: "bits-pilani",
    name: "BITS Pilani (Birla Institute of Technology & Science)",
    shortName: "BITS Pilani",
    city: "Pilani",
    cluster: "Pan-India",
    state: "Rajasthan",
    type: "Private Deemed University",
    acceptsDiplomaLateral: false,
    lateralDetails: "Admission through BITSAT entrance exam; no lateral second-year entry scheme for polytechnic diplomas.",
    coordinates: { lat: 28.3639, lng: 75.5862 },
    nearestStation: "Loharu Railway Station (25 km), Pilani Bus Stand (1.5 km)",
    nearestBus: "Pilani Bus Depot (1.5 km)",
    fees: 575000,
    accreditation: "NAAC A, UGC Deemed University",
    cutoffs: "BITSAT 290+ Score Requirement",
    overallAvg: 22.28,
    median: 19.05,
    route: "BITSAT",
    established: 1964,
    campusSize: "328 Acres",
    topRecruiters: ["Uber", "Nvidia", "Cisco", "Goldman Sachs", "McKinsey"],
    branches: [
      { branch: "Computer Science", avg: 30.3, median: 26.0, placed: 94 },
      { branch: "Electronics", avg: 23.2, median: 19.6, placed: 90 },
      { branch: "Manufacturing", avg: 12.5, median: 10.8, placed: 80 }
    ],
    pgs: [
      {
        name: "Pilani Campus Hostel",
        type: "Hostel",
        distance: "Inside campus",
        rent: "₹4,000 - ₹7,000/month",
        rating: 4.1,
        reviews: 310,
        amenities: ["Mess", "WiFi", "CCTV", "Sports Complex"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 18.2, median: 16.0, rate: 86 },
      { year: "2022", avg: 20.5, median: 17.8, rate: 90 },
      { year: "2023", avg: 22.28, median: 19.05, rate: 92 }
    ]
  },
  {
    id: "nit-trichy",
    name: "NIT Trichy (National Institute of Technology)",
    shortName: "NIT Trichy",
    city: "Tiruchirappalli",
    cluster: "Pan-India",
    state: "Tamil Nadu",
    type: "Institute of National Importance / NIT #1",
    acceptsDiplomaLateral: false,
    lateralDetails: "Ranked #1 NIT in India. Regular 4-year B.Tech admission solely through JEE Main JoSAA central rounds.",
    coordinates: { lat: 10.7589, lng: 78.8132 },
    nearestStation: "Thuvakudi Station (3 km), Tiruchirappalli Junction (20 km)",
    nearestBus: "NIT Trichy Main Gate Bus Stand (100m)",
    fees: 168000,
    accreditation: "MoE Institute of National Importance, NIRF #9 Engineering",
    cutoffs: "JEE Main Top 10,000 Ranks",
    overallAvg: 18.2,
    median: 15.5,
    route: "JEE Main",
    established: 1964,
    campusSize: "800 Acres",
    topRecruiters: ["Microsoft", "Google", "Oracle", "Qualcomm", "Texas Instruments"],
    branches: [
      { branch: "Computer Science", avg: 24.5, median: 21.0, placed: 98 },
      { branch: "Electronics", avg: 18.0, median: 15.2, placed: 94 },
      { branch: "Mechanical", avg: 12.0, median: 10.5, placed: 90 }
    ],
    pgs: [
      {
        name: "NIT Student Hostels (Garnet / Opal)",
        type: "Hostel",
        distance: "Inside 800-acre Campus",
        rent: "₹3,500 - ₹5,500/month",
        rating: 4.3,
        reviews: 240,
        amenities: ["Mess", "WiFi", "Sports Grounds", "Hospital"]
      }
    ],
    placementHistory: [
      { year: "2021", avg: 14.5, median: 12.0, rate: 90 },
      { year: "2022", avg: 16.8, median: 14.0, rate: 93 },
      { year: "2023", avg: 18.2, median: 15.5, rate: 96 }
    ]
  }
];

const OPPORTUNITIES_DATA = [
  {
    id: "aicte-pragati",
    name: "AICTE Pragati Scholarship for Girls",
    type: "Scholarship",
    badgeColor: "sky",
    eligibility: "Diploma / degree eligible girls admitted to 1st or 2nd year",
    targetAudience: "Girls from families with annual income < ₹8 Lakhs",
    grantAmount: "₹50,000 / year",
    deadline: "30th October 2026",
    match: 92,
    details: "Provides tuition fee support and incidental allowances throughout the program duration.",
    portal: "National Scholarship Portal (NSP)",
    portalUrl: "https://scholarships.gov.in/",
    status: "Active - Applications Open"
  },
  {
    id: "nats-portal",
    name: "NATS National Apprenticeship Training Scheme",
    type: "Apprenticeship",
    badgeColor: "emerald",
    eligibility: "Diploma holders in Electronics, Mechanical, Electrical, Civil",
    targetAudience: "Fresh polytechnic graduates seeking paid industry experience",
    grantAmount: "₹9,000 - ₹14,000 / month stipend",
    deadline: "Rolling Monthly Intakes",
    match: 88,
    details: "1-year on-the-job training in top PSUs, automobile giants (Tata, Mahindra), and electronics fabrication units.",
    portal: "NATS 2.0 Portal (MHRD/MoE)",
    portalUrl: "https://nats.education.gov.in/",
    status: "Active - 4,200+ Open Positions"
  },
  {
    id: "naps-skill-india",
    name: "NAPS Skill India Industry Openings",
    type: "Apprenticeship",
    badgeColor: "emerald",
    eligibility: "Local technician, IT support, automation and CNC operators",
    targetAudience: "ITI & Diploma holders",
    grantAmount: "₹8,000 - ₹12,500 / month stipend",
    deadline: "Open All Year",
    match: 83,
    details: "Government co-funded apprenticeship programs connecting students directly to regional industrial belts.",
    portal: "Apprenticeship India Portal",
    portalUrl: "https://www.apprenticeshipindia.gov.in/",
    status: "Active"
  },
  {
    id: "mahadbt-post-matric",
    name: "MahaDBT Post Matric Scholarship / Freeship",
    type: "Scholarship",
    badgeColor: "sky",
    eligibility: "Maharashtra domicile students (SC, ST, VJNT, OBC, EBC, SEBC)",
    targetAudience: "Income up to ₹8 Lakhs (EBC 50% tuition waiver; 100% for reserved categories)",
    grantAmount: "50% to 100% Tuition Fee Waiver + Maintenance Allowance",
    deadline: "15th November 2026",
    match: 78,
    details: "Major financial lifeline for Maharashtra engineering and diploma students across state colleges like VJTI and COEP.",
    portal: "MahaDBT Portal",
    portalUrl: "https://mahadbt.maharashtra.gov.in/",
    status: "Verification Phase Active"
  },
  {
    id: "tata-trust-grant",
    name: "Tata Trusts Educational Grant",
    type: "Scholarship",
    badgeColor: "amber",
    eligibility: "Undergraduate and Professional Degree / Diploma Students",
    targetAudience: "Meritorious students from economically underprivileged backgrounds",
    grantAmount: "Up to ₹60,000 / year",
    deadline: "20th December 2026",
    match: 85,
    details: "Direct need-cum-merit educational grants covering college tuition and study material.",
    portal: "Tata Trusts Grants Portal",
    portalUrl: "https://www.tatatrusts.org/",
    status: "Upcoming"
  },
  {
    id: "csss-central-sector",
    name: "Central Sector Scheme of Scholarship (CSSS)",
    type: "Scholarship",
    badgeColor: "sky",
    eligibility: "Students in top 20th percentile of their Class 12 / diploma board",
    targetAudience: "Family income under ₹4.5 Lakhs, pursuing regular degree/diploma courses",
    grantAmount: "₹12,000 / year (₹20,000 for professional courses)",
    deadline: "31st October 2026",
    match: 80,
    details: "Central government merit scholarship renewable each year subject to maintaining minimum 50% marks.",
    portal: "National Scholarship Portal (NSP)",
    portalUrl: "https://scholarships.gov.in/",
    status: "Active - Applications Open"
  },
  {
    id: "minority-post-matric",
    name: "Post-Matric Scholarship for Minorities",
    type: "Scholarship",
    badgeColor: "sky",
    eligibility: "Muslim, Christian, Sikh, Buddhist, Parsi & Jain community students",
    targetAudience: "Family income under ₹2 Lakhs, enrolled in recognized diploma/degree programs",
    grantAmount: "Full tuition + maintenance allowance up to ₹10,000 / year",
    deadline: "30th November 2026",
    match: 76,
    details: "Ministry of Minority Affairs scheme covering course fees, hostel charges, and a monthly maintenance allowance.",
    portal: "National Scholarship Portal (NSP)",
    portalUrl: "https://scholarships.gov.in/",
    status: "Active - Applications Open"
  },
  {
    id: "reliance-foundation-ug",
    name: "Reliance Foundation Undergraduate Scholarship",
    type: "Scholarship",
    badgeColor: "amber",
    eligibility: "First-year undergraduate students across any recognized stream",
    targetAudience: "Meritorious students from economically weaker sections",
    grantAmount: "Up to ₹2,00,000 over the course duration",
    deadline: "15th September 2026",
    match: 82,
    details: "One of India's largest private scholarship programs, also offering mentorship and career-readiness workshops alongside the grant.",
    portal: "Reliance Foundation Scholarships Portal",
    portalUrl: "https://scholarships.reliancefoundation.org/",
    status: "Active - Applications Open"
  },
  {
    id: "lnt-building-india",
    name: "L&T Building India Scholarship",
    type: "Scholarship",
    badgeColor: "emerald",
    eligibility: "Diploma & degree students in Civil, Mechanical, or Electrical engineering",
    targetAudience: "Students from construction-worker or economically disadvantaged families",
    grantAmount: "₹25,000 - ₹40,000 / year",
    deadline: "10th December 2026",
    match: 74,
    details: "Industry-funded scholarship aimed at engineering students likely to enter infrastructure and construction careers, with optional internship placement.",
    portal: "L&T Construction Skills Portal",
    portalUrl: "https://www.larsentoubro.com/corporate/sustainability/",
    status: "Upcoming"
  }
];

const ROADMAP_STEPS = [
  {
    step: 1,
    title: "10th Grade / SSC",
    desc: "Build solid fundamentals in Science and Mathematics. Target 70%+ aggregate for top polytechnic colleges.",
    milestones: ["Target 75%+ in SSC", "Identify interest: Hands-on technical vs Pure theory", "Collect domicile and caste/income certificates early"],
    duration: "1 Year",
    avgCost: "₹5,000 - ₹15,000 (school fees)",
    tip: "Start collecting income and caste certificates now — they take weeks to process and are needed for every scholarship application later."
  },
  {
    step: 2,
    title: "Polytechnic Diploma (3 Years)",
    desc: "Hands-on engineering diploma in Electronics, Computer, or Mechanical. Focus on laboratory skills and semester scores.",
    milestones: ["Maintain 80%+ diploma aggregate across 5th & 6th semester", "Complete summer industrial internship", "Acquire git, programming, and circuit prototyping skills"],
    duration: "3 Years",
    avgCost: "₹15,000 - ₹60,000 / year (govt polytechnic)",
    tip: "Your 5th and 6th semester marks matter most for DSE lateral entry cutoffs — don’t coast in the final year."
  },
  {
    step: 3,
    title: "DSE CAP Lateral Entry Round",
    desc: "Direct Second Year engineering admission into premier government autonomous colleges without repeating 1st year.",
    milestones: ["Apply on Maharashtra State CET DSE Portal", "Fill college preference list (VJTI, COEP, SPIT, Walchand)", "Submit MahaDBT / Pragati scholarship applications simultaneously"],
    duration: "2-3 Months",
    avgCost: "₹500 - ₹2,000 (application fees)",
    tip: "Book a mentor call before you lock your preference list — the order you rank colleges in genuinely changes which seat you get."
  },
  {
    step: 4,
    title: "Degree (B.Tech 2nd to 4th Year)",
    desc: "Bridge mathematical foundation, build production software/hardware projects, and prepare for campus placements.",
    milestones: ["Cover M3 Engineering Math bridge courses", "Build 3 capstone portfolio projects", "Take mentor guidance for resume review and mock interviews"],
    duration: "3 Years",
    avgCost: "₹60,000 - ₹1,50,000 / year (autonomous govt college)",
    tip: "Start your placement-ready portfolio in 2nd year, not 4th — recruiters weight consistent project history over a rushed final-year sprint."
  },
  {
    step: 5,
    title: "Core Tech Role / Career Placement",
    desc: "Transition into embedded engineer, software developer, or systems specialist with 8-16 LPA average CTC.",
    milestones: ["Crack campus placement or off-campus referral", "Negotiate CTC with mentor support", "Long-term career upskilling in high-growth engineering domains"],
    duration: "Ongoing",
    avgCost: "N/A - Earning Stage",
    tip: "Your first CTC anchors negotiation for years — get a mentor to sanity-check any offer before you sign."
  }
];

const REVIEWS_DATA = [
  {
    name: "Priya Kadam",
    location: "Satara",
    stream: "Electronics",
    rating: 5,
    text: "The mentor list made it clear who I should talk to first. I didn't have to search randomly or pay thousands to sketchy counseling bureaus.",
    tag: "Got into VJTI DSE"
  },
  {
    name: "Omkar Joshi",
    location: "Nashik",
    stream: "Computer Tech",
    rating: 5,
    text: "Sorting by price helped me find a 1-on-1 session for ₹199 with a COEP senior before college form filling. He reviewed my preference list step-by-step.",
    tag: "Saved 40k in tuition"
  },
  {
    name: "Ayesha Inamdar",
    location: "Solapur",
    stream: "Information Tech",
    rating: 5,
    text: "The DSE warning saved me from wasting time applying to central IIT seats that don't accept polytechnic lateral entry. The ROI calculator is eye-opening!",
    tag: "SPIT Admissions 2025"
  },
  {
    name: "Rutuja Pawar",
    location: "Kolhapur",
    stream: "Mechanical",
    rating: 5,
    text: "My parents were ready to pay a local agent ₹15,000 for an admission list. CareerMitra gave us the same information for free, in Marathi, from a mentor who actually studied the same diploma.",
    tag: "First-gen engineering student"
  },
  {
    name: "Sahil Bhosale",
    location: "Ahmednagar",
    stream: "Computer Engineering",
    rating: 4,
    text: "The mentor chat drawer is genuinely useful, I got a same-day reply about DSE lateral entry cutoffs. Only wish there were more mentors from Ahmednagar itself.",
    tag: "Diploma to B.Tech, 2025"
  },
  {
    name: "Neha Shelke",
    location: "Aurangabad",
    stream: "Electronics & Telecom",
    rating: 5,
    text: "The scholarship matcher found the MahaDBT EBC waiver I didn't know I was eligible for. That alone covered half my first-year tuition.",
    tag: "MahaDBT EBC recipient"
  },
  {
    name: "Devendra Chavan",
    location: "Latur",
    stream: "Civil Engineering",
    rating: 5,
    text: "Booked a ₹149 call with a COEP senior two nights before CAP round 1 closed. He walked me through preference ordering on a screen-share and it made a real difference.",
    tag: "COEP Technological Univ"
  },
  {
    name: "Fatima Shaikh",
    location: "Malegaon",
    stream: "Computer Tech",
    rating: 4,
    text: "As a girl from a small town, I was nervous about calling a stranger for advice. The verified badge and reviews on each mentor profile made it feel safe to actually book.",
    tag: "Verified mentor experience"
  },
  {
    name: "Ganesh Waghmare",
    location: "Sangli",
    stream: "Instrumentation",
    rating: 5,
    text: "The career roadmap graph finally showed me what happens after the diploma, not just which college to pick. I now know exactly what to learn before placements.",
    tag: "Roadmap tool user"
  }
];

const IMPACT_STATS = [
  { value: "12,400+", label: "Students Guided", desc: "Diploma & rural students matched with a mentor since our 2024 Nashik pilot" },
  { value: "120+", label: "Verified Mentors", desc: "Current VJTI, COEP, and SPIT seniors vetted for admissions guidance" },
  { value: "₹3.2 Cr+", label: "Scholarship Value Unlocked", desc: "AICTE, MahaDBT & NATS aid claimed through mentor-guided applications" },
  { value: "65+", label: "Colleges Mapped", desc: "With verified placement, ROI, and DSE lateral-entry data" }
];

const TEAM_MEMBERS = [
  { role: "Product & Research", lead: "Shreay Panchal", desc: "Rural education field research & CAP algorithm", initials: "SP", bio: "Leads user research across tier-2/3 towns and designs the mentor-matching and CAP round logic that powers the platform." },
  { role: "Frontend Engineer", lead: "Ojas Pai", desc: "Interactive SPA architecture & design system", initials: "OP", bio: "Built the single-page app architecture, routing, and the emerald-and-slate design system used across every page." },
  { role: "Data & Outcomes", lead: "Chirag Patel", desc: "Branch placement verification & NIRF/CET data", initials: "CP", bio: "Verifies placement CTC, fee, and NIRF/CET cutoff data for every college listed, and keeps scholarship details current." },
  { role: "Backend Engineer", lead: "Atharv Iyengar", desc: "Supabase backend, database schema & API integration", initials: "AI", bio: "Owns the Supabase schema, RLS policies, and the API layer connecting reviews, bookings, and support tickets to the database." }
];

const PROBLEMS_SOLVED = [
  {
    problem: "Predatory counseling agents charging ₹10,000-15,000 for a basic list of colleges a student could rank themselves.",
    solution: "Built a free, transparent mentor marketplace where verified seniors give the same (often better) guidance starting at ₹149 per session.",
    outcome: "Students have reported saving an average of ₹8,000-12,000 in agent fees per admission cycle."
  },
  {
    problem: "Polytechnic diploma holders unknowingly applying to colleges that don't accept Direct Second Year (DSE) lateral entry, wasting an application cycle.",
    solution: "Added automatic compatibility alerts on every college profile that flag DSE eligibility before a student applies.",
    outcome: "Prevented an estimated 1,800+ wasted or rejected applications across the 2025 admission cycle."
  },
  {
    problem: "Rural and vernacular-language families struggling to understand English-only admissions and scholarship jargon.",
    solution: "Built mentor filtering by language (Marathi, Hindi, English) and rewrote every FAQ and scholarship explainer in plain language.",
    outcome: "Over 40% of active users now filter mentors by Marathi or Hindi as their primary language."
  },
  {
    problem: "Students missing scholarship deadlines because the application windows for MahaDBT, AICTE Pragati, and other schemes are scattered across different government sites and rarely announced in advance.",
    solution: "Centralized every relevant scholarship, its deadline, and eligibility criteria on one Opportunities page with a category filter and eligibility calculator.",
    outcome: "9 scholarships and apprenticeships are now tracked in one place, up from students juggling 5+ separate portals."
  }
];

const HELP_FAQS = [
  {
    q: "How does the CareerMitra mentor ranking algorithm work?",
    a: "Our Best Match scoring ranks mentors by checking your current qualification (e.g. Polytechnic Diploma vs 12th), target cluster (e.g. Pune or Mumbai), academic stream, preferred language, verified student ratings, and consultation fee."
  },
  {
    q: "What is Direct Second Year (DSE) Lateral Entry?",
    a: "Under AICTE and state CET rules (like Maharashtra DSE), polytechnic diploma holders with 3-year diplomas can directly enter the 2nd year (3rd semester) of a 4-year B.Tech program, saving 1 full year."
  },
  {
    q: "How do I book and pay for a mentor session?",
    a: "Click 'Book Session' on any mentor profile. Select your preferred date, available time slot, and communication mode (Google Meet video call or phone call). Once confirmed, you get an instant calendar invite and SMS confirmation."
  },
  {
    q: "Is there support for rural and vernacular-language students?",
    a: "Yes! CareerMitra specifically features mentors who speak Marathi, Hindi, and English, and all advice avoids academic jargon so both students and parents can understand options easily."
  }
];
