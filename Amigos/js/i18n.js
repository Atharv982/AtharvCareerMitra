/**
 * CareerMitra - Lightweight interface translations.
 * The app renders in English first, then this layer translates stable UI text
 * into the student's selected reading language.
 */

const LANGUAGE_LOCALE_MAP = {
  English: "en",
  Hindi: "hi",
  Marathi: "mr",
  Gujarati: "gu",
  Kannada: "kn",
  Tamil: "ta",
  Telugu: "te",
  Bengali: "bn",
  Odia: "or",
  Punjabi: "pa",
  Malayalam: "ml"
};

const I18N_COMMON = {
  Hindi: {
    "CareerMitra": "करियरमित्र",
    "Mentors": "मेंटर्स",
    "Colleges": "कॉलेज",
    "Scholarships": "छात्रवृत्ति",
    "Opportunities": "अवसर",
    "Roadmap": "रोडमैप",
    "Profile Wizard": "प्रोफाइल विज़ार्ड",
    "About": "हमारे बारे में",
    "Reviews": "समीक्षाएँ",
    "Help": "सहायता",
    "Sign In": "साइन इन",
    "Get Started": "शुरू करें",
    "Browse Mentors": "मेंटर्स देखें",
    "Compare Colleges": "कॉलेज तुलना करें",
    "Scholarships & Grants": "छात्रवृत्ति और अनुदान",
    "Career Pathway Graph": "करियर मार्ग ग्राफ",
    "Profile Assessment": "प्रोफाइल आकलन",
    "Platform": "प्लेटफॉर्म",
    "Admissions": "प्रवेश",
    "Company & Support": "कंपनी और सहायता",
    "About CareerMitra": "करियरमित्र के बारे में",
    "Student Testimonials": "विद्यार्थी अनुभव",
    "Help Center & FAQ": "सहायता केंद्र और प्रश्न",
    "Customer Care": "ग्राहक सेवा",
    "Customer Support": "तकनीकी सहायता",
    "Project Team": "प्रोजेक्ट टीम",
    "Student Login": "विद्यार्थी लॉगिन",
    "Career Guidance Marketplace for Tier-2, 3 & Rural India": "टियर-2, टियर-3 और ग्रामीण भारत के लिए करियर मार्गदर्शन प्लेटफॉर्म",
    "Find the right mentor before choosing the wrong path.": "गलत रास्ता चुनने से पहले सही मेंटर खोजें।",
    "CareerMitra ranks verified mentors by profile match, location, rating, or budget, then seamlessly connects you to degree admissions, DSE lateral entry, scholarships, and verified nearby living options.": "करियरमित्र आपके प्रोफाइल, स्थान, रेटिंग और बजट के आधार पर सत्यापित मेंटर्स को रैंक करता है, फिर आपको डिग्री प्रवेश, DSE लेटरल एंट्री, छात्रवृत्ति और पास के सत्यापित रहने के विकल्पों से जोड़ता है।",
    "Complete Student Profile": "विद्यार्थी प्रोफाइल पूरी करें",
    "Verified Mentors": "सत्यापित मेंटर्स",
    "Average Rating": "औसत रेटिंग",
    "Starting 1-on-1 Fee": "शुरुआती 1-ऑन-1 शुल्क",
    "Students comparing real admission options": "वास्तविक प्रवेश विकल्पों की तुलना करते विद्यार्थी",
    "Mentor calls, forms, scholarships, and ROI in one place": "मेंटोर कॉल, फॉर्म, छात्रवृत्ति और ROI एक ही जगह",
    "Live Recommendation Engine": "लाइव सुझाव प्रणाली",
    "Sorted by Match": "मैच के अनुसार",
    "View All Ranked Mentors": "सभी रैंक किए गए मेंटर्स देखें",
    "Available": "उपलब्ध",
    "match": "मैच",
    "Verified Seniors": "सत्यापित सीनियर्स",
    "Identity, branch, and college checked before listing.": "लिस्टिंग से पहले पहचान, शाखा और कॉलेज की जांच की जाती है।",
    "CAP + DSE Ready": "CAP + DSE तैयार",
    "Guidance for CET, JEE, and direct second-year paths.": "CET, JEE और सीधे दूसरे वर्ष के मार्गों के लिए मार्गदर्शन।",
    "Budget Aware": "बजट के अनुसार",
    "Mentor fees, college ROI, and aid matched together.": "मेंटर फीस, कॉलेज ROI और सहायता को साथ में मिलाया जाता है।",
    "Your Next Step": "आपका अगला कदम",
    "Book your first mentor session": "अपना पहला मेंटर सेशन बुक करें",
    "Talk to a verified senior before you finalize any admission decision — sessions start at ₹149.": "प्रवेश का फैसला पक्का करने से पहले सत्यापित सीनियर से बात करें — सेशन ₹149 से शुरू होते हैं।",
    "Shortlist colleges & check scholarships": "कॉलेज शॉर्टलिस्ट करें और छात्रवृत्ति देखें",
    "You've booked a mentor call — now compare ROI across colleges and see which grants you qualify for.": "आपने मेंटर कॉल बुक कर ली है — अब कॉलेजों का ROI तुलना करें और देखें कि आप किन अनुदानों के पात्र हैं।",
    "You're all set — track your progress": "आप तैयार हैं — अपनी प्रगति देखें",
    "Review your scheduled calls and shortlisted colleges any time from your profile.": "अपने निर्धारित कॉल और शॉर्टलिस्ट कॉलेज कभी भी प्रोफाइल से देखें।",
    "View Career Roadmap": "करियर रोडमैप देखें",
    "Complete your student profile": "अपनी विद्यार्थी प्रोफाइल पूरी करें",
    "Takes about 3 minutes and unlocks mentor matches ranked specifically for your marks, stream, and budget.": "इसमें लगभग 3 मिनट लगते हैं और आपके अंक, शाखा और बजट के अनुसार मेंटर मैच खुलते हैं।",
    "Continue Profile Wizard": "प्रोफाइल विज़ार्ड जारी रखें",
    "Connecting Every Step": "हर कदम को जोड़ते हुए",
    "One Unified Guidance Architecture": "एक एकीकृत मार्गदर्शन प्रणाली",
    "Traditional education platforms separate college cutoffs, scholarships, and accommodations. CareerMitra ties them directly to your personal academic route.": "सामान्य शिक्षा प्लेटफॉर्म कॉलेज कटऑफ, छात्रवृत्ति और रहने के विकल्पों को अलग रखते हैं। करियरमित्र इन्हें आपके व्यक्तिगत शैक्षणिक मार्ग से जोड़ता है।",
    "1. Mentor-First Decisions": "1. पहले मेंटर से सलाह",
    "Talk directly to seniors from VJTI, COEP, and SPIT who walked the exact same polytechnic or state admission path.": "VJTI, COEP और SPIT के उन सीनियर्स से सीधे बात करें जिन्होंने वही पॉलिटेक्निक या राज्य प्रवेश मार्ग पार किया है।",
    "Best for: branch confusion, CAP option order, DSE doubts": "बेहतर उपयोग: शाखा भ्रम, CAP विकल्प क्रम, DSE सवाल",
    "2. Transparent Outcome & ROI": "2. स्पष्ट परिणाम और ROI",
    "Calculate true Return on Education (tuition + local PG rent vs median placement CTC) with our real-time payback slider.": "हमारे लाइव पेबैक स्लाइडर से शिक्षा का वास्तविक रिटर्न निकालें: फीस + PG किराया बनाम मेडियन प्लेसमेंट CTC।",
    "Compare: fees, median CTC, hostels, commute, top branches": "तुलना करें: फीस, मेडियन CTC, हॉस्टल, यात्रा, शीर्ष शाखाएँ",
    "3. Scholarships & Aid": "3. छात्रवृत्ति और सहायता",
    "Get matched with AICTE Pragati, MahaDBT EBC 50% tuition freeships, and NATS apprenticeships tailored to your profile.": "आपकी प्रोफाइल के अनुसार AICTE Pragati, MahaDBT EBC 50% फीस सहायता और NATS अप्रेंटिसशिप से मैच पाएं।",
    "Includes: eligibility, grants, deadlines, official portals": "शामिल: पात्रता, अनुदान, अंतिम तारीखें, आधिकारिक पोर्टल",
    "Interactive Assessment Wizard": "इंटरैक्टिव आकलन विज़ार्ड",
    "Complete Your Career Profile": "अपनी करियर प्रोफाइल पूरी करें",
    "Academic Details & Exams": "शैक्षणिक जानकारी और परीक्षाएँ",
    "Assessment Level": "आकलन स्तर",
    "Interests & Domains": "रुचियाँ और क्षेत्र",
    "Skill Ratings": "कौशल रेटिंग",
    "Location & Budget": "स्थान और बजट",
    "Mentor Sorting Priority": "मेंटर क्रम प्राथमिकता",
    "Preferred Language": "पसंदीदा भाषा",
    "Add your branch, percentage, and entrance exams so mentors can provide realistic admission cutoff advice.": "अपनी शाखा, प्रतिशत और प्रवेश परीक्षाएँ जोड़ें ताकि मेंटर वास्तविक कटऑफ सलाह दे सकें।",
    "Stream / Branch": "स्ट्रीम / शाखा",
    "State Domicile": "राज्य डोमिसाइल",
    "Suggested for this location:": "इस स्थान के लिए सुझाव:",
    "Aggregate Percentage / Score:": "कुल प्रतिशत / स्कोर:",
    "Target Admission Exams (comma separated)": "लक्षित प्रवेश परीक्षाएँ (कॉमा से अलग)",
    "Back": "पीछे",
    "Continue": "जारी रखें",
    "Save Profile & View Ranked Mentors": "प्रोफाइल सहेजें और रैंक मेंटर्स देखें",
    "Choose Primary Guidance Language": "मुख्य मार्गदर्शन भाषा चुनें",
    "Choose primary guidance language": "मुख्य मार्गदर्शन भाषा चुनें",
    "Also Comfortable With": "इन भाषाओं में भी सहज",
    "Auto suggested from location": "स्थान से अपने-आप सुझाव",
    "Use": "इसे उपयोग करें",
    "as primary language": "मुख्य भाषा के रूप में",
    "This is used first for mentor calls, parent counselling, and simplified advice notes.": "इस भाषा का उपयोग मेंटर कॉल, माता-पिता की काउंसलिंग और सरल सलाह नोट्स में पहले होगा।",
    "Mentor matches can include any of these languages. Keep Hindi or English selected if you want more mentor options.": "मेंटर मैच में ये भाषाएँ शामिल हो सकती हैं। अधिक विकल्पों के लिए हिंदी या अंग्रेजी रखें।",
    "Available Mentors Ranked For You": "आपके लिए रैंक किए गए मेंटर्स",
    "Verified Marketplace": "सत्यापित मार्केटप्लेस",
    "Edit Preferences": "पसंद बदलें",
    "Search mentor by name, city, DSE, branch, or expertise...": "नाम, शहर, DSE, शाखा या विशेषज्ञता से मेंटर खोजें...",
    "Sort by:": "क्रम:",
    "Best Match %": "सबसे अच्छा मैच %",
    "Highest Rating": "सबसे अधिक रेटिंग",
    "Nearest Location": "सबसे नजदीक",
    "Lowest Price": "सबसे कम शुल्क",
    "What Happens in a Session?": "सेशन में क्या होगा?",
    "Your Scheduled Calls": "आपकी निर्धारित कॉल",
    "No booked sessions yet. Pick a mentor on the left to schedule a call.": "अभी कोई सेशन बुक नहीं है। कॉल शेड्यूल करने के लिए मेंटर चुनें।",
    "Message": "संदेश",
    "Book Call": "कॉल बुक करें",
    "Verified": "सत्यापित",
    "Priority": "प्राथमिकता",
    "available": "उपलब्ध",
    "Explore Colleges by Area & Compare Outcomes": "क्षेत्र के अनुसार कॉलेज देखें और परिणाम तुलना करें",
    "Financial Aid & Training": "आर्थिक सहायता और प्रशिक्षण",
    "Scholarships, Apprenticeships & Government Grants": "छात्रवृत्ति, अप्रेंटिसशिप और सरकारी अनुदान",
    "Scholarship Eligibility Calculator": "छात्रवृत्ति पात्रता कैलकुलेटर",
    "From Diploma / SSC to Core Engineering Role": "डिप्लोमा / SSC से कोर इंजीनियरिंग भूमिका तक",
    "India's trusted career pathway marketplace connecting students with verified mentors, college outcome metrics, and rural-friendly educational aid.": "भारत का भरोसेमंद करियर मार्ग प्लेटफॉर्म, जो विद्यार्थियों को सत्यापित मेंटर्स, कॉलेज परिणामों और ग्रामीण विद्यार्थियों के लिए उपयोगी शैक्षणिक सहायता से जोड़ता है।",
    "Designed for DSE, Polytechnic, ITI, and Engineering aspirants.": "DSE, पॉलिटेक्निक, ITI और इंजीनियरिंग विद्यार्थियों के लिए बनाया गया।",
    "© 2026 CareerMitra Marketplace. Built for rural & tier-2/3 student empowerment.": "© 2026 करियरमित्र मार्केटप्लेस। ग्रामीण और टियर-2/3 विद्यार्थियों के सशक्तिकरण के लिए बनाया गया।",
    "Directly Deployable Web Application • Ready for Browser": "सीधे चलने वाला वेब एप्लिकेशन • ब्राउज़र के लिए तैयार",
    "India's trusted career pathway marketplace connecting students with verified mentors, college outcome metrics, and rural-friendly educational aid. Designed for DSE, Polytechnic, ITI, and Engineering aspirants.": "भारत का भरोसेमंद करियर मार्ग प्लेटफॉर्म, जो विद्यार्थियों को सत्यापित मेंटर्स, कॉलेज परिणामों और ग्रामीण विद्यार्थियों के लिए उपयोगी शैक्षणिक सहायता से जोड़ता है। DSE, पॉलिटेक्निक, ITI और इंजीनियरिंग विद्यार्थियों के लिए बनाया गया।",
    "© 2026 CareerMitra Marketplace. Built for rural & tier-2/3 student empowerment. Directly Deployable Web Application • Ready for Browser": "© 2026 करियरमित्र मार्केटप्लेस। ग्रामीण और टियर-2/3 विद्यार्थियों के सशक्तिकरण के लिए बनाया गया। सीधे चलने वाला वेब एप्लिकेशन • ब्राउज़र के लिए तैयार"
  },
  Marathi: {
    "CareerMitra": "करिअरमित्र",
    "Mentors": "मार्गदर्शक",
    "Colleges": "कॉलेज",
    "Scholarships": "शिष्यवृत्ती",
    "Opportunities": "संधी",
    "Roadmap": "मार्गनकाशा",
    "Profile Wizard": "प्रोफाइल विजार्ड",
    "About": "आमच्याबद्दल",
    "Reviews": "अभिप्राय",
    "Help": "मदत",
    "Sign In": "साइन इन",
    "Get Started": "सुरू करा",
    "Browse Mentors": "मार्गदर्शक पहा",
    "Compare Colleges": "कॉलेज तुलना करा",
    "Scholarships & Grants": "शिष्यवृत्ती आणि अनुदान",
    "Career Pathway Graph": "करिअर मार्ग ग्राफ",
    "Profile Assessment": "प्रोफाइल मूल्यांकन",
    "Platform": "प्लॅटफॉर्म",
    "Admissions": "प्रवेश",
    "Company & Support": "कंपनी आणि मदत",
    "About CareerMitra": "करिअरमित्र बद्दल",
    "Student Testimonials": "विद्यार्थी अनुभव",
    "Help Center & FAQ": "मदत केंद्र आणि प्रश्न",
    "Customer Care": "ग्राहक सेवा",
    "Customer Support": "तांत्रिक मदत",
    "Project Team": "प्रोजेक्ट टीम",
    "Student Login": "विद्यार्थी लॉगिन",
    "Career Guidance Marketplace for Tier-2, 3 & Rural India": "टियर-2, टियर-3 आणि ग्रामीण भारतासाठी करिअर मार्गदर्शन प्लॅटफॉर्म",
    "Find the right mentor before choosing the wrong path.": "चुकीचा मार्ग निवडण्यापूर्वी योग्य मार्गदर्शक शोधा.",
    "CareerMitra ranks verified mentors by profile match, location, rating, or budget, then seamlessly connects you to degree admissions, DSE lateral entry, scholarships, and verified nearby living options.": "करिअरमित्र तुमच्या प्रोफाइल, स्थान, रेटिंग आणि बजेटनुसार सत्यापित मार्गदर्शकांची रँकिंग करतो आणि तुम्हाला डिग्री प्रवेश, DSE लेटरल एंट्री, शिष्यवृत्ती आणि जवळच्या राहण्याच्या पर्यायांशी जोडतो.",
    "Complete Student Profile": "विद्यार्थी प्रोफाइल पूर्ण करा",
    "Verified Mentors": "सत्यापित मार्गदर्शक",
    "Average Rating": "सरासरी रेटिंग",
    "Starting 1-on-1 Fee": "सुरुवातीची 1-ऑन-1 फी",
    "Students comparing real admission options": "खरे प्रवेश पर्याय तुलना करणारे विद्यार्थी",
    "Mentor calls, forms, scholarships, and ROI in one place": "मार्गदर्शक कॉल, फॉर्म, शिष्यवृत्ती आणि ROI एकाच ठिकाणी",
    "Live Recommendation Engine": "लाइव्ह शिफारस प्रणाली",
    "Sorted by Match": "मॅचनुसार क्रम",
    "View All Ranked Mentors": "सर्व रँक केलेले मार्गदर्शक पहा",
    "Available": "उपलब्ध",
    "match": "मॅच",
    "Verified Seniors": "सत्यापित सीनियर्स",
    "Identity, branch, and college checked before listing.": "लिस्टिंगपूर्वी ओळख, शाखा आणि कॉलेज तपासले जाते.",
    "CAP + DSE Ready": "CAP + DSE साठी तयार",
    "Guidance for CET, JEE, and direct second-year paths.": "CET, JEE आणि थेट दुसऱ्या वर्षाच्या मार्गांसाठी मार्गदर्शन.",
    "Budget Aware": "बजेट लक्षात घेऊन",
    "Mentor fees, college ROI, and aid matched together.": "मार्गदर्शक फी, कॉलेज ROI आणि मदत एकत्र जुळवली जाते.",
    "Your Next Step": "तुमचा पुढचा टप्पा",
    "Book your first mentor session": "तुमचा पहिला मार्गदर्शक सेशन बुक करा",
    "Talk to a verified senior before you finalize any admission decision — sessions start at ₹149.": "प्रवेशाचा निर्णय पक्का करण्यापूर्वी सत्यापित सीनियरशी बोला — सेशन ₹149 पासून सुरू होतात.",
    "Shortlist colleges & check scholarships": "कॉलेज शॉर्टलिस्ट करा आणि शिष्यवृत्ती तपासा",
    "You've booked a mentor call — now compare ROI across colleges and see which grants you qualify for.": "तुम्ही मार्गदर्शक कॉल बुक केला आहे — आता कॉलेजांचा ROI तुलना करा आणि कोणत्या अनुदानासाठी पात्र आहात ते पहा.",
    "You're all set — track your progress": "तुम्ही तयार आहात — तुमची प्रगती पहा",
    "Review your scheduled calls and shortlisted colleges any time from your profile.": "तुमचे नियोजित कॉल आणि शॉर्टलिस्ट कॉलेज कधीही प्रोफाइलमधून पहा.",
    "View Career Roadmap": "करिअर रोडमॅप पहा",
    "Complete your student profile": "तुमची विद्यार्थी प्रोफाइल पूर्ण करा",
    "Takes about 3 minutes and unlocks mentor matches ranked specifically for your marks, stream, and budget.": "सुमारे 3 मिनिटांत तुमचे गुण, शाखा आणि बजेटनुसार मार्गदर्शक मॅचेस मिळतील.",
    "Continue Profile Wizard": "प्रोफाइल विजार्ड पुढे चालू ठेवा",
    "Connecting Every Step": "प्रत्येक टप्पा जोडत",
    "One Unified Guidance Architecture": "एकत्रित मार्गदर्शन प्रणाली",
    "Traditional education platforms separate college cutoffs, scholarships, and accommodations. CareerMitra ties them directly to your personal academic route.": "सामान्य शिक्षण प्लॅटफॉर्म कॉलेज कटऑफ, शिष्यवृत्ती आणि राहण्याचे पर्याय वेगळे ठेवतात. करिअरमित्र हे थेट तुमच्या शैक्षणिक मार्गाशी जोडतो.",
    "1. Mentor-First Decisions": "1. आधी मार्गदर्शकाचा सल्ला",
    "Talk directly to seniors from VJTI, COEP, and SPIT who walked the exact same polytechnic or state admission path.": "VJTI, COEP आणि SPIT मधील त्याच पॉलिटेक्निक किंवा राज्य प्रवेश मार्गाने गेलेल्या सीनियर्सशी थेट बोला.",
    "Best for: branch confusion, CAP option order, DSE doubts": "योग्य: शाखेचा गोंधळ, CAP पर्याय क्रम, DSE शंका",
    "2. Transparent Outcome & ROI": "2. स्पष्ट परिणाम आणि ROI",
    "Calculate true Return on Education (tuition + local PG rent vs median placement CTC) with our real-time payback slider.": "आमच्या लाइव्ह पेबॅक स्लायडरने शिक्षणाचा खरा परतावा मोजा: फी + PG भाडे विरुद्ध मेडियन प्लेसमेंट CTC.",
    "Compare: fees, median CTC, hostels, commute, top branches": "तुलना करा: फी, मेडियन CTC, हॉस्टेल, प्रवास, टॉप शाखा",
    "3. Scholarships & Aid": "3. शिष्यवृत्ती आणि मदत",
    "Get matched with AICTE Pragati, MahaDBT EBC 50% tuition freeships, and NATS apprenticeships tailored to your profile.": "तुमच्या प्रोफाइलनुसार AICTE Pragati, MahaDBT EBC 50% फी सवलत आणि NATS अप्रेंटिसशिप मिळवा.",
    "Includes: eligibility, grants, deadlines, official portals": "समाविष्ट: पात्रता, अनुदान, अंतिम तारखा, अधिकृत पोर्टल",
    "Interactive Assessment Wizard": "इंटरॅक्टिव मूल्यांकन विजार्ड",
    "Complete Your Career Profile": "तुमची करिअर प्रोफाइल पूर्ण करा",
    "Academic Details & Exams": "शैक्षणिक माहिती आणि परीक्षा",
    "Assessment Level": "मूल्यांकन स्तर",
    "Interests & Domains": "आवडी आणि क्षेत्रे",
    "Skill Ratings": "कौशल्य रेटिंग",
    "Location & Budget": "स्थान आणि बजेट",
    "Mentor Sorting Priority": "मार्गदर्शक क्रम प्राधान्य",
    "Preferred Language": "पसंतीची भाषा",
    "Add your branch, percentage, and entrance exams so mentors can provide realistic admission cutoff advice.": "तुमची शाखा, टक्केवारी आणि प्रवेश परीक्षा भरा, म्हणजे मार्गदर्शक योग्य कटऑफ सल्ला देतील.",
    "Stream / Branch": "स्ट्रीम / शाखा",
    "State Domicile": "राज्य डोमिसाइल",
    "Suggested for this location:": "या स्थानासाठी सुचवलेले:",
    "Aggregate Percentage / Score:": "एकूण टक्केवारी / स्कोर:",
    "Target Admission Exams (comma separated)": "लक्ष्य प्रवेश परीक्षा (कॉमाने वेगळ्या)",
    "Back": "मागे",
    "Continue": "पुढे",
    "Save Profile & View Ranked Mentors": "प्रोफाइल सेव्ह करा आणि रँक मार्गदर्शक पहा",
    "Choose Primary Guidance Language": "मुख्य मार्गदर्शन भाषा निवडा",
    "Choose primary guidance language": "मुख्य मार्गदर्शन भाषा निवडा",
    "Also Comfortable With": "या भाषांतही सोयीचे",
    "Auto suggested from location": "स्थानावरून आपोआप सुचवले",
    "Use": "वापरा",
    "as primary language": "मुख्य भाषा म्हणून",
    "This is used first for mentor calls, parent counselling, and simplified advice notes.": "ही भाषा मार्गदर्शक कॉल, पालक समुपदेशन आणि सोप्या नोट्ससाठी प्रथम वापरली जाईल.",
    "Mentor matches can include any of these languages. Keep Hindi or English selected if you want more mentor options.": "मार्गदर्शक मॅचमध्ये या भाषा येऊ शकतात. जास्त पर्यायांसाठी हिंदी किंवा इंग्रजी ठेवा.",
    "Available Mentors Ranked For You": "तुमच्यासाठी रँक केलेले मार्गदर्शक",
    "Verified Marketplace": "सत्यापित मार्केटप्लेस",
    "Edit Preferences": "पसंती बदला",
    "Search mentor by name, city, DSE, branch, or expertise...": "नाव, शहर, DSE, शाखा किंवा कौशल्याने मार्गदर्शक शोधा...",
    "Sort by:": "क्रम:",
    "Best Match %": "सर्वोत्तम मॅच %",
    "Highest Rating": "सर्वाधिक रेटिंग",
    "Nearest Location": "सर्वात जवळचे",
    "Lowest Price": "कमी फी",
    "What Happens in a Session?": "सेशनमध्ये काय होते?",
    "Your Scheduled Calls": "तुमचे नियोजित कॉल",
    "No booked sessions yet. Pick a mentor on the left to schedule a call.": "अजून कोणताही सेशन बुक नाही. कॉल शेड्यूल करण्यासाठी मार्गदर्शक निवडा.",
    "Message": "संदेश",
    "Book Call": "कॉल बुक करा",
    "Verified": "सत्यापित",
    "Priority": "प्राधान्य",
    "available": "उपलब्ध",
    "Explore Colleges by Area & Compare Outcomes": "क्षेत्रानुसार कॉलेज पहा आणि परिणाम तुलना करा",
    "Financial Aid & Training": "आर्थिक मदत आणि प्रशिक्षण",
    "Scholarships, Apprenticeships & Government Grants": "शिष्यवृत्ती, अप्रेंटिसशिप आणि सरकारी अनुदान",
    "Scholarship Eligibility Calculator": "शिष्यवृत्ती पात्रता कॅलक्युलेटर",
    "From Diploma / SSC to Core Engineering Role": "डिप्लोमा / SSC पासून कोर इंजिनिअरिंग भूमिकेपर्यंत",
    "India's trusted career pathway marketplace connecting students with verified mentors, college outcome metrics, and rural-friendly educational aid.": "भारताचा भरोसेमंद करिअर मार्ग प्लॅटफॉर्म, जो विद्यार्थ्यांना सत्यापित मार्गदर्शक, कॉलेज परिणाम आणि ग्रामीण विद्यार्थ्यांसाठी उपयुक्त शैक्षणिक मदतीशी जोडतो.",
    "Designed for DSE, Polytechnic, ITI, and Engineering aspirants.": "DSE, पॉलिटेक्निक, ITI आणि इंजिनिअरिंग विद्यार्थ्यांसाठी तयार.",
    "© 2026 CareerMitra Marketplace. Built for rural & tier-2/3 student empowerment.": "© 2026 करिअरमित्र मार्केटप्लेस. ग्रामीण आणि टियर-2/3 विद्यार्थ्यांच्या सक्षमीकरणासाठी तयार.",
    "Directly Deployable Web Application • Ready for Browser": "थेट चालणारे वेब अॅप्लिकेशन • ब्राउझरसाठी तयार",
    "India's trusted career pathway marketplace connecting students with verified mentors, college outcome metrics, and rural-friendly educational aid. Designed for DSE, Polytechnic, ITI, and Engineering aspirants.": "भारताचा भरोसेमंद करिअर मार्ग प्लॅटफॉर्म, जो विद्यार्थ्यांना सत्यापित मार्गदर्शक, कॉलेज परिणाम आणि ग्रामीण विद्यार्थ्यांसाठी उपयुक्त शैक्षणिक मदतीशी जोडतो. DSE, पॉलिटेक्निक, ITI आणि इंजिनिअरिंग विद्यार्थ्यांसाठी तयार.",
    "© 2026 CareerMitra Marketplace. Built for rural & tier-2/3 student empowerment. Directly Deployable Web Application • Ready for Browser": "© 2026 करिअरमित्र मार्केटप्लेस. ग्रामीण आणि टियर-2/3 विद्यार्थ्यांच्या सक्षमीकरणासाठी तयार. थेट चालणारे वेब अॅप्लिकेशन • ब्राउझरसाठी तयार"
  }
};

const I18N_REGIONAL_CORE = {
  Gujarati: {
    "CareerMitra": "કેરિયરમિત્ર",
    "Mentors": "માર્ગદર્શકો",
    "Colleges": "કોલેજો",
    "Scholarships": "શિષ્યવૃત્તિ",
    "Roadmap": "માર્ગનકશો",
    "Profile Wizard": "પ્રોફાઇલ વિઝાર્ડ",
    "Find the right mentor before choosing the wrong path.": "ખોટો રસ્તો પસંદ કરતા પહેલાં યોગ્ય માર્ગદર્શક શોધો.",
    "Complete Student Profile": "વિદ્યાર્થી પ્રોફાઇલ પૂર્ણ કરો",
    "Browse Mentors": "માર્ગદર્શકો જુઓ",
    "Preferred Language": "પસંદીદા ભાષા",
    "Choose Primary Guidance Language": "મુખ્ય માર્ગદર્શન ભાષા પસંદ કરો",
    "Available Mentors Ranked For You": "તમારા માટે ક્રમબદ્ધ માર્ગદર્શકો"
  },
  Kannada: {
    "CareerMitra": "ಕರಿಯರ್ ಮಿತ್ರ",
    "Mentors": "ಮಾರ್ಗದರ್ಶಕರು",
    "Colleges": "ಕಾಲೇಜುಗಳು",
    "Scholarships": "ವಿದ್ಯಾರ್ಥಿವೇತನ",
    "Roadmap": "ಮಾರ್ಗನಕ್ಷೆ",
    "Profile Wizard": "ಪ್ರೊಫೈಲ್ ವಿಜಾರ್ಡ್",
    "Find the right mentor before choosing the wrong path.": "ತಪ್ಪು ದಾರಿ ಆಯ್ಕೆ ಮಾಡುವ ಮೊದಲು ಸರಿಯಾದ ಮಾರ್ಗದರ್ಶಿಯನ್ನು ಹುಡುಕಿ.",
    "Complete Student Profile": "ವಿದ್ಯಾರ್ಥಿ ಪ್ರೊಫೈಲ್ ಪೂರ್ಣಗೊಳಿಸಿ",
    "Browse Mentors": "ಮಾರ್ಗದರ್ಶಕರನ್ನು ನೋಡಿ",
    "Preferred Language": "ಆದ್ಯತೆಯ ಭಾಷೆ",
    "Choose Primary Guidance Language": "ಮುಖ್ಯ ಮಾರ್ಗದರ್ಶನ ಭಾಷೆಯನ್ನು ಆರಿಸಿ",
    "Available Mentors Ranked For You": "ನಿಮಗಾಗಿ ಕ್ರಮಬದ್ಧ ಮಾರ್ಗದರ್ಶಕರು"
  },
  Tamil: {
    "CareerMitra": "கேரியர் மித்ரா",
    "Mentors": "வழிகாட்டிகள்",
    "Colleges": "கல்லூரிகள்",
    "Scholarships": "உதவித்தொகைகள்",
    "Opportunities": "வாய்ப்புகள்",
    "Roadmap": "வழிகாட்டுப் பாதை",
    "Profile Wizard": "சுயவிவர வழிகாட்டி",
    "About": "பற்றி",
    "Reviews": "மதிப்புரைகள்",
    "Help": "உதவி",
    "Platform": "தளம்",
    "Admissions": "சேர்க்கைகள்",
    "Company & Support": "நிறுவனம் மற்றும் உதவி",
    "Sign In": "உள்நுழைக",
    "Get Started": "தொடங்குங்கள்",
    "Career Guidance Marketplace for Tier-2, 3 & Rural India": "டையர்-2, டையர்-3 மற்றும் கிராமப்புற இந்தியாவுக்கான தொழில் வழிகாட்டல் தளம்",
    "Find the right mentor before choosing the wrong path.": "தவறான பாதையை தேர்வு செய்வதற்கு முன் சரியான வழிகாட்டியைத் தேடுங்கள்.",
    "CareerMitra ranks verified mentors by profile match, location, rating, or budget, then seamlessly connects you to degree admissions, DSE lateral entry, scholarships, and verified nearby living options.": "கேரியர் மித்ரா உங்கள் சுயவிவரம், இடம், மதிப்பீடு மற்றும் பட்ஜெட்டின் அடிப்படையில் சரிபார்க்கப்பட்ட வழிகாட்டிகளை வரிசைப்படுத்தி, பட்டப்படிப்பு சேர்க்கை, DSE நேரடி இரண்டாம் ஆண்டு சேர்க்கை, உதவித்தொகை மற்றும் அருகிலுள்ள நம்பகமான தங்குமிடங்களுடன் இணைக்கிறது.",
    "Complete Student Profile": "மாணவர் சுயவிவரத்தை முடிக்கவும்",
    "Browse Mentors": "வழிகாட்டிகளைப் பார்க்கவும்",
    "Compare Colleges": "கல்லூரிகளை ஒப்பிடுங்கள்",
    "Scholarships & Grants": "உதவித்தொகைகள் மற்றும் மானியங்கள்",
    "Career Pathway Graph": "தொழில் பாதை வரைபடம்",
    "Profile Assessment": "சுயவிவர மதிப்பீடு",
    "Verified Mentors": "சரிபார்க்கப்பட்ட வழிகாட்டிகள்",
    "Average Rating": "சராசரி மதிப்பீடு",
    "Starting 1-on-1 Fee": "தொடக்க 1-க்கு-1 கட்டணம்",
    "Students comparing real admission options": "உண்மையான சேர்க்கை விருப்பங்களை ஒப்பிடும் மாணவர்கள்",
    "Mentor calls, forms, scholarships, and ROI in one place": "வழிகாட்டி அழைப்புகள், படிவங்கள், உதவித்தொகைகள் மற்றும் ROI ஒரே இடத்தில்",
    "Live Recommendation Engine": "நேரடி பரிந்துரை அமைப்பு",
    "Sorted by Match": "பொருத்தத்தின் அடிப்படையில் வரிசை",
    "View All Ranked Mentors": "வரிசைப்படுத்தப்பட்ட எல்லா வழிகாட்டிகளையும் பார்க்கவும்",
    "Available": "கிடைக்கிறது",
    "match": "பொருத்தம்",
    "Verified Seniors": "சரிபார்க்கப்பட்ட மூத்தவர்கள்",
    "Identity, branch, and college checked before listing.": "பட்டியலிடுவதற்கு முன் அடையாளம், பிரிவு மற்றும் கல்லூரி சரிபார்க்கப்படும்.",
    "CAP + DSE Ready": "CAP + DSE தயாராக",
    "Guidance for CET, JEE, and direct second-year paths.": "CET, JEE மற்றும் நேரடி இரண்டாம் ஆண்டு வழிகளுக்கான வழிகாட்டல்.",
    "Budget Aware": "பட்ஜெட்டை கருத்தில் கொள்கிறது",
    "Mentor fees, college ROI, and aid matched together.": "வழிகாட்டி கட்டணம், கல்லூரி ROI மற்றும் உதவி ஒன்றாக பொருத்தப்படும்.",
    "Your Next Step": "உங்கள் அடுத்த படி",
    "Book your first mentor session": "உங்கள் முதல் வழிகாட்டி அமர்வை பதிவு செய்யுங்கள்",
    "Talk to a verified senior before you finalize any admission decision — sessions start at ₹149.": "சேர்க்கை முடிவை உறுதி செய்வதற்கு முன் சரிபார்க்கப்பட்ட மூத்தவருடன் பேசுங்கள் — அமர்வுகள் ₹149 முதல் தொடங்கும்.",
    "Shortlist colleges & check scholarships": "கல்லூரிகளை தேர்வு செய்து உதவித்தொகைகளை சரிபார்க்கவும்",
    "You've booked a mentor call — now compare ROI across colleges and see which grants you qualify for.": "நீங்கள் வழிகாட்டி அழைப்பை பதிவு செய்துள்ளீர்கள் — இப்போது கல்லூரிகளின் ROI-ஐ ஒப்பிட்டு எந்த மானியங்களுக்கு தகுதி உள்ளது என்பதை பாருங்கள்.",
    "You're all set — track your progress": "நீங்கள் தயார் — உங்கள் முன்னேற்றத்தைப் பாருங்கள்",
    "Review your scheduled calls and shortlisted colleges any time from your profile.": "உங்கள் திட்டமிட்ட அழைப்புகள் மற்றும் தேர்வு செய்த கல்லூரிகளை சுயவிவரத்தில் எப்போது வேண்டுமானாலும் பாருங்கள்.",
    "View Career Roadmap": "தொழில் பாதை வரைபடத்தைப் பார்க்கவும்",
    "Complete your student profile": "உங்கள் மாணவர் சுயவிவரத்தை முடிக்கவும்",
    "Takes about 3 minutes and unlocks mentor matches ranked specifically for your marks, stream, and budget.": "சுமார் 3 நிமிடங்களில் உங்கள் மதிப்பெண்கள், பிரிவு மற்றும் பட்ஜெட்டுக்கேற்ற வழிகாட்டி பொருத்தங்கள் கிடைக்கும்.",
    "Continue Profile Wizard": "சுயவிவர வழிகாட்டியை தொடரவும்",
    "Connecting Every Step": "ஒவ்வொரு படியையும் இணைக்கும்",
    "One Unified Guidance Architecture": "ஒருங்கிணைந்த வழிகாட்டல் அமைப்பு",
    "Traditional education platforms separate college cutoffs, scholarships, and accommodations. CareerMitra ties them directly to your personal academic route.": "பொதுவான கல்வி தளங்கள் கல்லூரி கட்ஆஃப், உதவித்தொகை மற்றும் தங்குமிடங்களை தனித்தனியாக காட்டும். கேரியர் மித்ரா அவற்றை உங்கள் தனிப்பட்ட கல்வி பாதையுடன் இணைக்கிறது.",
    "1. Mentor-First Decisions": "1. முதலில் வழிகாட்டி ஆலோசனை",
    "Talk directly to seniors from VJTI, COEP, and SPIT who walked the exact same polytechnic or state admission path.": "அதே பாலிடெக்னிக் அல்லது மாநில சேர்க்கை பாதையில் சென்ற VJTI, COEP மற்றும் SPIT மூத்தவர்களுடன் நேரடியாக பேசுங்கள்.",
    "Best for: branch confusion, CAP option order, DSE doubts": "சிறந்தது: பிரிவு குழப்பம், CAP விருப்ப வரிசை, DSE சந்தேகங்கள்",
    "2. Transparent Outcome & ROI": "2. தெளிவான முடிவுகள் மற்றும் ROI",
    "Calculate true Return on Education (tuition + local PG rent vs median placement CTC) with our real-time payback slider.": "கல்வியின் உண்மையான வருமானத்தை கணக்கிடுங்கள்: கட்டணம் + உள்ளூர் PG வாடகை மற்றும் நடுத்தர பிளேஸ்மெண்ட் CTC ஒப்பீடு.",
    "Compare: fees, median CTC, hostels, commute, top branches": "ஒப்பிடுங்கள்: கட்டணம், நடுத்தர CTC, விடுதி, பயணம், சிறந்த பிரிவுகள்",
    "3. Scholarships & Aid": "3. உதவித்தொகைகள் மற்றும் உதவி",
    "Get matched with AICTE Pragati, MahaDBT EBC 50% tuition freeships, and NATS apprenticeships tailored to your profile.": "உங்கள் சுயவிவரத்திற்கேற்ற AICTE Pragati, MahaDBT EBC 50% கட்டண உதவி மற்றும் NATS பயிற்சி வாய்ப்புகளைப் பெறுங்கள்.",
    "Includes: eligibility, grants, deadlines, official portals": "உள்ளடக்கம்: தகுதி, மானியம், கடைசி தேதிகள், அதிகாரப்பூர்வ தளங்கள்",
    "Preferred Language": "விருப்ப மொழி",
    "Choose Primary Guidance Language": "முதன்மை வழிகாட்டும் மொழியைத் தேர்வு செய்யுங்கள்",
    "Choose primary guidance language": "முதன்மை வழிகாட்டும் மொழியைத் தேர்வு செய்யுங்கள்",
    "Available Mentors Ranked For You": "உங்களுக்காக தரவரிசைப்படுத்தப்பட்ட வழிகாட்டிகள்",
    "Message": "செய்தி",
    "Book Call": "அழைப்பை பதிவு செய்யுங்கள்",
    "India's trusted career pathway marketplace connecting students with verified mentors, college outcome metrics, and rural-friendly educational aid.": "இந்தியாவின் நம்பகமான தொழில் பாதை தளம்; மாணவர்களை சரிபார்க்கப்பட்ட வழிகாட்டிகள், கல்லூரி முடிவு விவரங்கள் மற்றும் கிராமப்புற மாணவர்களுக்கு ஏற்ற கல்வி உதவியுடன் இணைக்கிறது.",
    "Designed for DSE, Polytechnic, ITI, and Engineering aspirants.": "DSE, பாலிடெக்னிக், ITI மற்றும் இன்ஜினியரிங் மாணவர்களுக்காக வடிவமைக்கப்பட்டது.",
    "© 2026 CareerMitra Marketplace. Built for rural & tier-2/3 student empowerment.": "© 2026 கேரியர் மித்ரா மார்க்கெட்ப்ளேஸ். கிராமப்புற மற்றும் டையர்-2/3 மாணவர் முன்னேற்றத்திற்காக உருவாக்கப்பட்டது.",
    "Directly Deployable Web Application • Ready for Browser": "நேரடியாக இயக்கக்கூடிய வலை பயன்பாடு • உலாவிக்குத் தயாராக"
  },
  Telugu: {
    "CareerMitra": "కెరీర్ మిత్ర",
    "Mentors": "మార్గదర్శకులు",
    "Colleges": "కాలేజీలు",
    "Scholarships": "విద్యార్థి వేతనాలు",
    "Roadmap": "మార్గపటం",
    "Profile Wizard": "ప్రొఫైల్ విజార్డ్",
    "Find the right mentor before choosing the wrong path.": "తప్పు మార్గాన్ని ఎంచుకునే ముందు సరైన మార్గదర్శకుడిని కనుగొనండి.",
    "Complete Student Profile": "విద్యార్థి ప్రొఫైల్ పూర్తి చేయండి",
    "Browse Mentors": "మార్గదర్శకులను చూడండి",
    "Preferred Language": "ఇష్టమైన భాష",
    "Choose Primary Guidance Language": "ప్రధాన మార్గదర్శక భాషను ఎంచుకోండి",
    "Available Mentors Ranked For You": "మీ కోసం ర్యాంక్ చేసిన మార్గదర్శకులు"
  },
  Bengali: {
    "CareerMitra": "ক্যারিয়ার মিত্র",
    "Mentors": "মেন্টর",
    "Colleges": "কলেজ",
    "Scholarships": "স্কলারশিপ",
    "Roadmap": "রোডম্যাপ",
    "Profile Wizard": "প্রোফাইল উইজার্ড",
    "Find the right mentor before choosing the wrong path.": "ভুল পথ বেছে নেওয়ার আগে সঠিক মেন্টর খুঁজুন।",
    "Complete Student Profile": "স্টুডেন্ট প্রোফাইল পূরণ করুন",
    "Browse Mentors": "মেন্টর দেখুন",
    "Preferred Language": "পছন্দের ভাষা",
    "Choose Primary Guidance Language": "প্রধান গাইডেন্স ভাষা বেছে নিন",
    "Available Mentors Ranked For You": "আপনার জন্য র‍্যাঙ্ক করা মেন্টর"
  },
  Odia: {
    "CareerMitra": "କ୍ୟାରିୟର ମିତ୍ର",
    "Mentors": "ମାର୍ଗଦର୍ଶକ",
    "Colleges": "କଲେଜ",
    "Scholarships": "ଛାତ୍ରବୃତ୍ତି",
    "Roadmap": "ରୋଡମ୍ୟାପ୍",
    "Profile Wizard": "ପ୍ରୋଫାଇଲ୍ ୱିଜାର୍ଡ",
    "Find the right mentor before choosing the wrong path.": "ଭୁଲ ପଥ ବାଛିବା ପୂର୍ବରୁ ଠିକ୍ ମାର୍ଗଦର୍ଶକ ବାଛନ୍ତୁ।",
    "Complete Student Profile": "ଛାତ୍ର ପ୍ରୋଫାଇଲ୍ ପୂରଣ କରନ୍ତୁ",
    "Browse Mentors": "ମାର୍ଗଦର୍ଶକ ଦେଖନ୍ତୁ",
    "Preferred Language": "ପସନ୍ଦର ଭାଷା",
    "Choose Primary Guidance Language": "ମୁଖ୍ୟ ମାର୍ଗଦର୍ଶନ ଭାଷା ବାଛନ୍ତୁ",
    "Available Mentors Ranked For You": "ଆପଣଙ୍କ ପାଇଁ ରାଙ୍କ ହୋଇଥିବା ମାର୍ଗଦର୍ଶକ"
  },
  Punjabi: {
    "CareerMitra": "ਕੈਰੀਅਰ ਮਿਤ੍ਰ",
    "Mentors": "ਮਾਰਗਦਰਸ਼ਕ",
    "Colleges": "ਕਾਲਜ",
    "Scholarships": "ਵਜ਼ੀਫ਼ੇ",
    "Roadmap": "ਰੋਡਮੈਪ",
    "Profile Wizard": "ਪ੍ਰੋਫਾਈਲ ਵਿਜ਼ਾਰਡ",
    "Find the right mentor before choosing the wrong path.": "ਗਲਤ ਰਸਤਾ ਚੁਣਨ ਤੋਂ ਪਹਿਲਾਂ ਸਹੀ ਮਾਰਗਦਰਸ਼ਕ ਲੱਭੋ।",
    "Complete Student Profile": "ਵਿਦਿਆਰਥੀ ਪ੍ਰੋਫਾਈਲ ਪੂਰੀ ਕਰੋ",
    "Browse Mentors": "ਮਾਰਗਦਰਸ਼ਕ ਵੇਖੋ",
    "Preferred Language": "ਪਸੰਦੀਦਾ ਭਾਸ਼ਾ",
    "Choose Primary Guidance Language": "ਮੁੱਖ ਮਾਰਗਦਰਸ਼ਨ ਭਾਸ਼ਾ ਚੁਣੋ",
    "Available Mentors Ranked For You": "ਤੁਹਾਡੇ ਲਈ ਦਰਜਾਬੰਦੀ ਕੀਤੇ ਮਾਰਗਦਰਸ਼ਕ"
  },
  Malayalam: {
    "CareerMitra": "കരിയർ മിത്ര",
    "Mentors": "മാർഗദർശകർ",
    "Colleges": "കോളേജുകൾ",
    "Scholarships": "സ്കോളർഷിപ്പുകൾ",
    "Roadmap": "റോഡ്മാപ്പ്",
    "Profile Wizard": "പ്രൊഫൈൽ വിസാർഡ്",
    "Find the right mentor before choosing the wrong path.": "തെറ്റായ വഴി തിരഞ്ഞെടുക്കുന്നതിന് മുമ്പ് ശരിയായ മാർഗദർശകനെ കണ്ടെത്തൂ.",
    "Complete Student Profile": "വിദ്യാർത്ഥി പ്രൊഫൈൽ പൂർത്തിയാക്കുക",
    "Browse Mentors": "മാർഗദർശകരെ കാണുക",
    "Preferred Language": "ഇഷ്ട ഭാഷ",
    "Choose Primary Guidance Language": "പ്രധാന മാർഗനിർദ്ദേശ ഭാഷ തിരഞ്ഞെടുക്കുക",
    "Available Mentors Ranked For You": "നിങ്ങൾക്കായി ക്രമീകരിച്ച മാർഗദർശകർ"
  }
};

const I18N_PATTERNS = {
  Hindi: [
    [/^Your Next Step • (\d+) of (\d+)$/i, (_, a, b) => `आपका अगला कदम • ${a} में से ${b}`],
    [/^Step (\d+) of (\d+):\s*(.+)$/i, (_, a, b, title) => `चरण ${a} में से ${b}: ${translatePhrase(title, "Hindi")}`],
    [/^Matches for (.+)$/i, (_, stream) => `${stream} के लिए मैच`],
    [/^View All Ranked Mentors \((\d+) Available\)$/i, (_, count) => `सभी रैंक किए गए मेंटर्स देखें (${count} उपलब्ध)`],
    [/^View All Ranked Mentors \((.+)\)$/i, (_, count) => `सभी रैंक किए गए मेंटर्स देखें (${count})`],
    [/^#(\d+) Priority$/i, (_, rank) => `#${rank} प्राथमिकता`],
    [/^(.+) Match$/i, (_, lang) => `${translatePhrase(lang, "Hindi")} भाषा मैच`],
    [/^(.+) available$/i, (_, text) => `${text} उपलब्ध`],
    [/^(.+) km away$/i, (_, distance) => `${distance} किमी दूर`],
    [/^Use (.+) as primary language$/i, (_, lang) => `${translatePhrase(lang, "Hindi")} को मुख्य भाषा बनाएं`]
  ],
  Marathi: [
    [/^Your Next Step • (\d+) of (\d+)$/i, (_, a, b) => `तुमचा पुढचा टप्पा • ${a} / ${b}`],
    [/^Step (\d+) of (\d+):\s*(.+)$/i, (_, a, b, title) => `टप्पा ${a} / ${b}: ${translatePhrase(title, "Marathi")}`],
    [/^Matches for (.+)$/i, (_, stream) => `${stream} साठी मॅचेस`],
    [/^View All Ranked Mentors \((\d+) Available\)$/i, (_, count) => `सर्व रँक केलेले मार्गदर्शक पहा (${count} उपलब्ध)`],
    [/^View All Ranked Mentors \((.+)\)$/i, (_, count) => `सर्व रँक केलेले मार्गदर्शक पहा (${count})`],
    [/^#(\d+) Priority$/i, (_, rank) => `#${rank} प्राधान्य`],
    [/^(.+) Match$/i, (_, lang) => `${translatePhrase(lang, "Marathi")} भाषा मॅच`],
    [/^(.+) available$/i, (_, text) => `${text} उपलब्ध`],
    [/^(.+) km away$/i, (_, distance) => `${distance} किमी दूर`],
    [/^Use (.+) as primary language$/i, (_, lang) => `${translatePhrase(lang, "Marathi")} मुख्य भाषा म्हणून वापरा`]
  ],
  Tamil: [
    [/^Your Next Step • (\d+) of (\d+)$/i, (_, a, b) => `உங்கள் அடுத்த படி • ${a} / ${b}`],
    [/^Step (\d+) of (\d+):\s*(.+)$/i, (_, a, b, title) => `படி ${a} / ${b}: ${translatePhrase(title, "Tamil")}`],
    [/^Matches for (.+)$/i, (_, stream) => `${stream}க்கான பொருத்தங்கள்`],
    [/^View All Ranked Mentors \((\d+) Available\)$/i, (_, count) => `வரிசைப்படுத்தப்பட்ட எல்லா வழிகாட்டிகளையும் பார்க்கவும் (${count} கிடைக்கிறது)`],
    [/^View All Ranked Mentors \((.+)\)$/i, (_, count) => `வரிசைப்படுத்தப்பட்ட எல்லா வழிகாட்டிகளையும் பார்க்கவும் (${count})`],
    [/^#(\d+) Priority$/i, (_, rank) => `#${rank} முன்னுரிமை`],
    [/^(.+) Match$/i, (_, lang) => `${translatePhrase(lang, "Tamil")} மொழி பொருத்தம்`],
    [/^(.+) available$/i, (_, text) => `${text} கிடைக்கிறது`],
    [/^(.+) km away$/i, (_, distance) => `${distance} கிமீ தொலைவில்`],
    [/^Use (.+) as primary language$/i, (_, lang) => `${translatePhrase(lang, "Tamil")} முதன்மை மொழியாக பயன்படுத்து`]
  ]
};

let activePageLanguage = "English";
let translationObserver = null;
let translationTimer = null;

function getTranslationDictionary(language) {
  return {
    ...(I18N_COMMON[language] || {}),
    ...(I18N_REGIONAL_CORE[language] || {})
  };
}

function translatePhrase(text, language) {
  if (!text || language === "English") return text;
  const dictionary = getTranslationDictionary(language);
  const clean = String(text).replace(/\s+/g, " ").trim();
  if (!clean) return text;
  if (dictionary[clean]) return dictionary[clean];

  const patterns = I18N_PATTERNS[language] || [];
  for (const [pattern, replacer] of patterns) {
    if (pattern.test(clean)) return clean.replace(pattern, replacer);
  }

  return text;
}

function translateAttributes(root, language) {
  const attrs = ["placeholder", "title", "aria-label"];
  root.querySelectorAll("*").forEach((el) => {
    if (el.closest("[translate='no'], [data-no-i18n]")) return;
    attrs.forEach((attr) => {
      const value = el.getAttribute(attr);
      if (!value) return;
      const translated = translatePhrase(value, language);
      if (translated !== value) el.setAttribute(attr, translated);
    });
  });
}

function translateTextNodes(root, language) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "IFRAME"].includes(parent.tagName)) {
        return NodeFilter.FILTER_REJECT;
      }
      if (parent.closest("[translate='no'], [data-no-i18n]")) {
        return NodeFilter.FILTER_REJECT;
      }
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });

  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);

  nodes.forEach((node) => {
    const original = node.nodeValue;
    const translated = translatePhrase(original, language);
    if (translated !== original) {
      const leading = original.match(/^\s*/)?.[0] || "";
      const trailing = original.match(/\s*$/)?.[0] || "";
      node.nodeValue = `${leading}${translated}${trailing}`;
    }
  });
}

function applyLanguageToPage(language) {
  const chosenLanguage = language || AppState?.profile?.language || "English";
  activePageLanguage = chosenLanguage;
  document.documentElement.lang = LANGUAGE_LOCALE_MAP[chosenLanguage] || "en";
  translateAttributes(document, chosenLanguage);
  translateTextNodes(document.body, chosenLanguage);
  ensureTranslationObserver();
}

function ensureTranslationObserver() {
  if (translationObserver || !document.body) return;

  translationObserver = new MutationObserver(() => {
    if (activePageLanguage === "English") return;
    window.clearTimeout(translationTimer);
    translationTimer = window.setTimeout(() => {
      translateAttributes(document, activePageLanguage);
      translateTextNodes(document.body, activePageLanguage);
    }, 20);
  });

  translationObserver.observe(document.body, {
    childList: true,
    subtree: true
  });
}
