import {
  DistrictName,
  EducationLevel,
  MatrimonialProfile,
  SuccessStory,
  TehsilName,
  TestimonialItem,
  VillageEntry,
} from '../types/marriage';

export interface BureauContactNumber {
  id: 'primary' | 'secondary';
  label: string;
  display: string;
  tel: string;
  whatsappDigits: string;
}

export const BUREAU_CONTACTS: readonly BureauContactNumber[] = [
  {
    id: 'primary',
    label: 'Call & WhatsApp 1',
    display: '0341-6313726',
    tel: 'tel:+923416313726',
    whatsappDigits: '923416313726',
  },
  {
    id: 'secondary',
    label: 'Call & WhatsApp 2',
    display: '0308-8402832',
    tel: 'tel:+923088402832',
    whatsappDigits: '923088402832',
  },
] as const;

export const BUREAU_PHONE_DISPLAY = '0341-6313726';
export const BUREAU_PHONE_TEL = 'tel:+923416313726';
export const BUREAU_SECONDARY_DISPLAY = '0308-8402832';
export const BUREAU_SECONDARY_TEL = 'tel:+923088402832';
export const BUREAU_WHATSAPP_DISPLAY = '0341-6313726';
export const BUREAU_WHATSAPP_NUMBER = '923416313726';

export function buildWhatsAppUrlFor(
  whatsappDigits: string,
  message: string
): string {
  return `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppUrl(message: string): string {
  return buildWhatsAppUrlFor(BUREAU_WHATSAPP_NUMBER, message);
}

export const BUREAU_STATISTICS = [
  {
    id: 'matches',
    target: 480,
    suffix: '+',
    label: 'Successful Matches',
    urduLabel: 'کامیاب رشتے اور نکاح',
    detail:
      'Blessed Nikahs arranged across Faisalabad, Nankana Sahib, Sheikhupura & nearby Chaks',
  },
  {
    id: 'profiles',
    target: 1920,
    suffix: '+',
    label: 'Active Profiles',
    urduLabel: 'تصدیق شدہ پروفائلز',
    detail: 'Local rural and city bride & groom dossiers verified by elders',
  },
  {
    id: 'families',
    target: 1450,
    suffix: '+',
    label: 'Happy Families',
    urduLabel: 'مطمئن اور معزز خاندان',
    detail:
      'Respectable Punjabi households connected with dignity and complete privacy',
  },
] as const;

export const DISTRICT_VALUES: readonly DistrictName[] = [
  'Faisalabad',
  'Nankana Sahib',
  'Sheikhupura',
] as const;

export const DISTRICT_OPTIONS = ['All Districts', ...DISTRICT_VALUES] as const;

export const TEHSIL_VALUES: readonly TehsilName[] = [
  'Khurrianwala',
  'Manawala',
  'Shahkot',
  'Sangla Hill',
  'Safdarabad',
  'Nankana Sahib',
  'Sheikhupura',
  'Faisalabad City',
  'Muridke',
  'Ferozewala',
] as const;

export const TEHSIL_OPTIONS = [
  'All Tehsils / Cities',
  ...TEHSIL_VALUES,
] as const;

export const DISTRICT_TEHSILS: Record<DistrictName, readonly TehsilName[]> = {
  Faisalabad: ['Khurrianwala', 'Faisalabad City'],
  'Nankana Sahib': ['Nankana Sahib', 'Shahkot', 'Sangla Hill'],
  Sheikhupura: [
    'Sheikhupura',
    'Safdarabad',
    'Manawala',
    'Muridke',
    'Ferozewala',
  ],
};

export const DISTRICT_DEFAULT_TEHSIL: Record<DistrictName, TehsilName> = {
  Faisalabad: 'Khurrianwala',
  'Nankana Sahib': 'Nankana Sahib',
  Sheikhupura: 'Sheikhupura',
};

export function getTehsilsForDistrict(district: string): readonly TehsilName[] {
  if ((DISTRICT_VALUES as readonly string[]).includes(district)) {
    return DISTRICT_TEHSILS[district as DistrictName];
  }
  return TEHSIL_VALUES;
}

export const SEED_VILLAGES_BY_LOCATION: Record<
  DistrictName,
  Partial<Record<TehsilName, readonly string[]>>
> = {
  Faisalabad: {
    Khurrianwala: [
      'Chak 103 RB',
      'Chak 266 RB Khurrianwala',
      'Chak 197 RB',
      'Chak 100 RB',
      'Chak 198 RB',
      'Chak 267 RB',
    ],
    'Faisalabad City': [
      'Ghulam Muhammad Abad',
      'Madina Town',
      'Peoples Colony',
      'Samanabad',
      'Chak 204 RB',
      'Dijkot Road Chaks',
    ],
  },
  'Nankana Sahib': {
    Shahkot: [
      'Manawala',
      'Khai',
      'Chak No 12',
      'Chak No 45',
      'Kot Rehmat Khan',
      'Chak 78 RB Shahkot',
      'Nawan Pind Chak 82 RB',
    ],
    'Nankana Sahib': [
      'More Khunda / Chak 6 Nankana',
      'Bucheki',
      'Warburton',
      'Syedwala',
      'Chak 7 Nankana',
      'Mangtanwala',
    ],
    'Sangla Hill': [
      'Chak 44 RB Sangla',
      'Chak 42 RB',
      'Marh Balochan',
      'Chak 124 RB',
      'Salooni Jhal',
    ],
  },
  Sheikhupura: {
    Safdarabad: [
      'Chak 19 RB Safdarabad',
      'Khankah Dogran',
      'Bahaudinpur',
      'Miranpur',
      'Kotla Kalan',
    ],
    Manawala: [
      'Chak 12 Manawala',
      'Manawala Mandi',
      'Chak 14 Manawala',
      'Jandiala Sher Khan',
      'Bhikhi Road',
    ],
    Sheikhupura: [
      'Bhidiana Road Colony',
      'Feroze Wattwan',
      'Bhikhi',
      'Housing Colony',
      'Chak 16 Sheikhupura',
    ],
    Muridke: [
      'Kot Pindi Das',
      'Narang Mandi',
      'Kala Shah Kaku',
      'Dera Chahal',
    ],
    Ferozewala: [
      'Rachna Town / Chak 44 Ferozewala',
      'Shahdara Town',
      'Imamia Colony',
      'Khanpur',
    ],
  },
};

export function getVillagesForExactLocation(
  district: string,
  tehsil: string,
  registeredVillages: VillageEntry[] = [],
  profiles: MatrimonialProfile[] = []
): string[] {
  if (
    !district ||
    !tehsil ||
    !(DISTRICT_VALUES as readonly string[]).includes(district) ||
    !(TEHSIL_VALUES as readonly string[]).includes(tehsil)
  ) {
    return [];
  }

  const dist = district as DistrictName;
  const teh = tehsil as TehsilName;
  const seen = new Map<string, string>();

  const addName = (raw: string | undefined) => {
    const cleaned = (raw || '').trim();
    if (!cleaned || cleaned.toLowerCase() === 'not specified') return;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, cleaned);
    }
  };

  // 1. Dynamically registered villages from Firestore under (District, Tehsil)
  for (const v of registeredVillages) {
    if (v.district === dist && v.tehsil === teh) {
      addName(v.name);
    }
  }

  // 2. Curated seed villages for (District, Tehsil)
  const seeds = SEED_VILLAGES_BY_LOCATION[dist]?.[teh] || [];
  for (const s of seeds) {
    addName(s);
  }

  // 3. Villages from verified/registered matrimonial profiles matching (District, Tehsil)
  for (const p of profiles) {
    if (p.district === dist && p.tehsil === teh) {
      addName(p.village);
    }
  }

  return Array.from(seen.values()).sort((a, b) =>
    a.localeCompare(b, undefined, {numeric: true, sensitivity: 'base'})
  );
}

export function getVillagesForFilter(
  district: string,
  tehsil: string,
  registeredVillages: VillageEntry[] = [],
  profiles: MatrimonialProfile[] = []
): string[] {
  const hasDistrict =
    Boolean(district) &&
    district !== 'All Districts' &&
    (DISTRICT_VALUES as readonly string[]).includes(district);
  const hasTehsil =
    Boolean(tehsil) &&
    tehsil !== 'All Tehsils / Cities' &&
    (TEHSIL_VALUES as readonly string[]).includes(tehsil);

  const seen = new Map<string, string>();
  const addName = (raw: string | undefined) => {
    const cleaned = (raw || '').trim();
    if (!cleaned || cleaned.toLowerCase() === 'not specified') return;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, cleaned);
    }
  };

  for (const v of registeredVillages) {
    if (hasDistrict && v.district !== district) continue;
    if (hasTehsil && v.tehsil !== tehsil) continue;
    addName(v.name);
  }

  for (const d of DISTRICT_VALUES) {
    if (hasDistrict && d !== district) continue;
    const byTehsil = SEED_VILLAGES_BY_LOCATION[d] || {};
    for (const [t, names] of Object.entries(byTehsil)) {
      if (hasTehsil && t !== tehsil) continue;
      for (const name of names || []) {
        addName(name);
      }
    }
  }

  for (const p of profiles) {
    if (hasDistrict && p.district !== district) continue;
    if (hasTehsil && p.tehsil !== tehsil) continue;
    addName(p.village);
  }

  return Array.from(seen.values()).sort((a, b) =>
    a.localeCompare(b, undefined, {numeric: true, sensitivity: 'base'})
  );
}

export const AGE_RANGE_OPTIONS = [
  'All Ages',
  '18–23',
  '24–28',
  '29–34',
  '35+',
] as const;

export const EDUCATION_VALUES: readonly EducationLevel[] = [
  'Uneducated (ان پڑھ)',
  'Primary',
  'Middle',
  'Matric',
  'Intermediate',
  'Graduate',
  'Master',
] as const;

export const EDUCATION_OPTIONS = [
  'All Education',
  ...EDUCATION_VALUES,
] as const;

export const INITIAL_PROFILES: MatrimonialProfile[] = [
  // BRIDE PROFILES (Local Punjab — Faisalabad, Nankana Sahib, Sheikhupura & Villages)
  {
    id: 'SMB-B101',
    gender: 'bride',
    displayName: 'Ayesha Bibi',
    caste: 'Arain',
    age: 22,
    height: "5'3\"",
    maritalStatus: 'Single',
    education: 'Intermediate',
    educationDetails: 'FA (Govt Girls College Khurrianwala)',
    occupation: 'Home Tailoring & Homemaker',
    monthlyIncome: 'Family Supported',
    district: 'Faisalabad',
    tehsil: 'Khurrianwala',
    village: 'Chak 103 RB',
    sect: 'Sunni',
    familyDetails:
      'Father owns 6 acres agricultural land & vegetable farm. 2 brothers (1 shopkeeper, 1 farmer), 1 married sister. Own 10-marla pakka home in Chak 103 RB.',
    partnerPreference:
      'Respectful, hard-working Arain or good Sunni family from Faisalabad, Khurrianwala, or nearby chaks with halal earnings.',
    verifiedDate: 'December 2026',
  },
  {
    id: 'SMB-B102',
    gender: 'bride',
    displayName: 'Sadia Noor',
    caste: 'Jutt',
    age: 24,
    height: "5'4\"",
    maritalStatus: 'Single',
    education: 'Graduate',
    educationDetails: 'BA / B.Ed',
    occupation: 'Private School Teacher',
    monthlyIncome: 'PKR 28,000',
    district: 'Nankana Sahib',
    tehsil: 'Sangla Hill',
    village: 'Chak 44 RB Sangla',
    sect: 'Sunni',
    familyDetails:
      'Father retired school teacher & small landowner. 1 brother (works in dairy & transport), 2 sisters (1 married). Own house in Chak 44 RB.',
    partnerPreference:
      'Educated or settled zamindar / govt employee aged 25–30 in Sangla Hill, Shahkot, or Nankana Sahib district.',
    verifiedDate: 'December 2026',
  },
  {
    id: 'SMB-B103',
    gender: 'bride',
    displayName: 'Rukhsana K.',
    caste: 'Rajput',
    age: 21,
    height: "5'2\"",
    maritalStatus: 'Single',
    education: 'Matric',
    occupation: 'Homemaker (Expert in Household)',
    monthlyIncome: 'Family Supported',
    district: 'Sheikhupura',
    tehsil: 'Manawala',
    village: 'Chak 12 Manawala',
    sect: 'Sunni',
    familyDetails:
      'Father runs grain & khad agency in Manawala Mandi. 3 brothers (all in family business), 1 sister. Own 1-kanal family home.',
    partnerPreference:
      'Deendar, respectful Rajput or reputable family in Manawala, Safdarabad, or Sheikhupura with own residence.',
    verifiedDate: 'November 2026',
  },
  {
    id: 'SMB-B104',
    gender: 'bride',
    displayName: 'Mahnoor Fatima',
    caste: 'Syed',
    age: 25,
    height: "5'5\"",
    maritalStatus: 'Single',
    education: 'Master',
    educationDetails: 'MA Islamiat',
    occupation: 'Govt School Educator (PST)',
    monthlyIncome: 'PKR 55,000',
    district: 'Faisalabad',
    tehsil: 'Faisalabad City',
    village: 'Ghulam Muhammad Abad',
    sect: 'Sunni',
    familyDetails:
      'Father owns cloth wholesale shop in Faisalabad. 1 brother (bank officer), 1 younger sister. Own 7-marla home.',
    partnerPreference:
      'Well-mannered, practicing Muslim groom from Syed or respectable family settled in Faisalabad City or surrounding tehsils.',
    verifiedDate: 'December 2026',
  },
  {
    id: 'SMB-B105',
    gender: 'bride',
    displayName: 'Kalsoom B.',
    caste: 'Gujjar',
    age: 23,
    height: "5'3\"",
    maritalStatus: 'Single',
    education: 'Primary',
    occupation: 'Homemaker & Embroidery',
    monthlyIncome: 'Family Supported',
    district: 'Sheikhupura',
    tehsil: 'Muridke',
    village: 'Kot Pindi Das',
    sect: 'Sunni',
    familyDetails:
      'Father owns cattle dairy farm & 4 acres land. 2 brothers (managing dairy), 2 married sisters. Simple, religious village household.',
    partnerPreference:
      'Honest, caring husband from Muridke, Ferozewala, or Sheikhupura villages; simple Nikah preferred.',
    verifiedDate: 'November 2026',
  },
  {
    id: 'SMB-B106',
    gender: 'bride',
    displayName: 'Nadia Tariq',
    caste: 'Malik (Awan)',
    age: 27,
    height: "5'4\"",
    maritalStatus: 'Divorced',
    education: 'Middle',
    occupation: 'Homemaker (Clean Character)',
    monthlyIncome: 'Family Supported',
    district: 'Nankana Sahib',
    tehsil: 'Shahkot',
    village: 'Nawan Pind Chak 82 RB',
    sect: 'Sunni',
    familyDetails:
      'Father retired WAPDA lineman. 2 brothers (electrician & factory supervisor). Respectable, peaceful home near Shahkot.',
    partnerPreference:
      'Sincere, mature gentleman (Single or respectfully Divorced) in Shahkot, Sangla Hill, or Safdarabad.',
    verifiedDate: 'December 2026',
  },

  // GROOM PROFILES (Local Punjab — Faisalabad, Nankana Sahib, Sheikhupura & Villages)
  {
    id: 'SMB-G201',
    gender: 'groom',
    displayName: 'Ch. Usman Arain',
    caste: 'Arain',
    age: 26,
    height: "5'10\"",
    maritalStatus: 'Single',
    education: 'Graduate',
    educationDetails: 'B.Com',
    occupation: 'Zamindara & Commission Agent (Ghalla Mandi)',
    monthlyIncome: 'PKR 160,000',
    district: 'Nankana Sahib',
    tehsil: 'Shahkot',
    village: 'Chak 78 RB Shahkot',
    sect: 'Sunni',
    familyDetails:
      'Owns 12 acres fertile agricultural land and Arhat shop in Shahkot Mandi. Parents alive, 1 brother (married), 2 sisters (married). Own spacious dera & home.',
    partnerPreference:
      'Humble, family-oriented bride aged 19–24 from Arain or respectable rural/town family in Nankana Sahib or Faisalabad district.',
    verifiedDate: 'December 2026',
  },
  {
    id: 'SMB-G202',
    gender: 'groom',
    displayName: 'Bilal Ahmad',
    caste: 'Jutt',
    age: 25,
    height: "5'9\"",
    maritalStatus: 'Single',
    education: 'Matric',
    occupation: 'Textile Factory Supervisor (Khurrianwala)',
    monthlyIncome: 'PKR 75,000',
    district: 'Faisalabad',
    tehsil: 'Khurrianwala',
    village: 'Chak 266 RB Khurrianwala',
    sect: 'Sunni',
    familyDetails:
      'Father retired mill worker. 1 younger brother, 2 sisters (1 married). Own 5-marla home in Chak 266 RB near Jhumra Road.',
    partnerPreference:
      'Modest, well-mannered bride (Matric or Intermediate) from Khurrianwala, Faisalabad, or nearby chaks.',
    verifiedDate: 'December 2026',
  },
  {
    id: 'SMB-G203',
    gender: 'groom',
    displayName: 'Hafiz Zubair Raza',
    caste: 'Sheikh',
    age: 28,
    height: "5'11\"",
    maritalStatus: 'Single',
    education: 'Master',
    educationDetails: 'M.Sc & Hifz-ul-Quran',
    occupation: 'Pharmacy & Medical Store Owner',
    monthlyIncome: 'PKR 135,000',
    district: 'Sheikhupura',
    tehsil: 'Sheikhupura',
    village: 'Bhidiana Road Colony',
    sect: 'Sunni',
    familyDetails:
      'Father respected businessman. 2 brothers (both running family business), 1 married sister. Own 10-marla double-storey home.',
    partnerPreference:
      'Practicing Muslim, gentle-natured bride from Sheikhupura, Manawala, or Nankana Sahib.',
    verifiedDate: 'November 2026',
  },
  {
    id: 'SMB-G204',
    gender: 'groom',
    displayName: 'Rana Kashif',
    caste: 'Rajput',
    age: 27,
    height: "5'10\"",
    maritalStatus: 'Single',
    education: 'Intermediate',
    occupation: 'Govt Clerk (Revenue Department)',
    monthlyIncome: 'PKR 62,000',
    district: 'Nankana Sahib',
    tehsil: 'Nankana Sahib',
    village: 'More Khunda / Chak 6 Nankana',
    sect: 'Sunni',
    familyDetails:
      'Father agriculturalist (5 acres own land). 1 brother, 1 sister (married). Own home in Chak 6 Nankana Sahib.',
    partnerPreference:
      'Respectful Rajput or Sunni family bride from Nankana Sahib, Safdarabad, or Sheikhupura district.',
    verifiedDate: 'December 2026',
  },
  {
    id: 'SMB-G205',
    gender: 'groom',
    displayName: 'Imran Haider',
    caste: 'Doger',
    age: 24,
    height: "5'8\"",
    maritalStatus: 'Single',
    education: 'Middle',
    occupation: 'Auto Workshop Owner & Spare Parts',
    monthlyIncome: 'PKR 85,000',
    district: 'Sheikhupura',
    tehsil: 'Ferozewala',
    village: 'Rachna Town / Chak 44 Ferozewala',
    sect: 'Sunni',
    familyDetails:
      'Father deceased; lives with mother and 1 younger sister. Own 5-marla house and own shop on main GT Road.',
    partnerPreference:
      'Caring, simple family-minded bride from Ferozewala, Muridke, or Sheikhupura; no dowry demands.',
    verifiedDate: 'November 2026',
  },
  {
    id: 'SMB-G206',
    gender: 'groom',
    displayName: 'Mian Sajid Mahmood',
    caste: 'Gujjar',
    age: 30,
    height: "5'11\"",
    maritalStatus: 'Single',
    education: 'Uneducated (ان پڑھ)',
    occupation: 'Dairy Farm Owner & Livestock Trader',
    monthlyIncome: 'PKR 140,000',
    district: 'Sheikhupura',
    tehsil: 'Safdarabad',
    village: 'Chak 19 RB Safdarabad',
    sect: 'Sunni',
    familyDetails:
      'Well-settled village landowner with 8 acres and 25 buffaloes dairy farm. 2 married brothers living separately, parents with him.',
    partnerPreference:
      'Homely, respectful village bride from Safdarabad, Manawala, Sangla Hill, or nearby chaks; simple Islamic Nikah.',
    verifiedDate: 'December 2026',
  },
];

export const SUCCESS_STORIES: SuccessStory[] = [
  {
    id: 'story-1',
    coupleTitle: 'Ch. Salman & Ayesha',
    urduTitle: 'کھرڑیانوالہ اور شاہکوٹ کے دو معزز گھرانوں کا باوقار نکاح',
    cities: 'Khurrianwala (Faisalabad) & Shahkot',
    nikahDate: 'November 2026',
    summary:
      'Two respected Arain farming and mandi families in Chak 103 RB Khurrianwala and Shahkot connected through Sufi Marriage Bureau’s elder consultation. Within four weeks of home visits, a blessed Nikah was solemnized.',
    familyQuote:
      'We wanted a trustworthy rishta from our own district culture without running to big cities. Sufi Marriage Bureau checked every detail personally and arranged everything with full respect.',
    guardianAttribution: 'Haji Muhammad Akram, Father of the Bride (Chak 103 RB)',
    image: '/src/assets/images/story_lahore_couple_1796147343265.jpg',
  },
  {
    id: 'story-2',
    coupleTitle: 'Usman & Sadia',
    urduTitle: 'سانگلہ ہل اور شیخوپورہ میں اعتماد کے ساتھ رشتہ',
    cities: 'Sangla Hill & Sheikhupura',
    nikahDate: 'October 2026',
    summary:
      'A school teacher’s family in Sangla Hill was looking for a sincere, settled groom near Sheikhupura. Our desk introduced them to a verified pharmacy business family, leading to a joyful Nikah.',
    familyQuote:
      'Privacy and honesty mattered most to us. Neither side had to circulate numbers publicly, and our elders verified everything face to face.',
    guardianAttribution: 'Master Abdul Razzaq, Father of the Bride (Sangla Hill)',
    image: '/src/assets/images/story_islamabad_nikah_1796147344060.jpg',
  },
  {
    id: 'story-3',
    coupleTitle: 'Bilal & Rukhsana',
    urduTitle: 'مانانوالہ اور صفدرآباد کے گاؤں میں سادہ اور بابرکت نکاح',
    cities: 'Manawala & Safdarabad',
    nikahDate: 'September 2026',
    summary:
      'Both rural households in Manawala and Safdarabad wanted a simple Sunnah Nikah with zero unnecessary demands. Direct guardian introduction brought both families together within five weeks.',
    familyQuote:
      'They understood our village traditions and financial expectations clearly and never wasted our time with mismatched proposals.',
    guardianAttribution: 'Ch. Zulfiqar Ali, Elder Brother of the Groom (Manawala)',
    image: '/src/assets/images/story_karachi_couple_1796148968974.jpg',
  },
];

export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'test-1',
    quote:
      'We were searching within our own Biradri around Khurrianwala and Faisalabad for over a year. Sufi Marriage Bureau verified the boy’s land and family personally and guided our elders until the Nikah.',
    urduNote: 'دیہات اور تحصیل سطح پر قابلِ اعتماد سروس',
    guardianName: 'Ch. Muhammad Nawaz',
    role: 'Father of the Bride',
    city: 'Khurrianwala, Faisalabad',
    outcome: 'Matched in 4 weeks · Nikah November 2026',
  },
  {
    id: 'test-2',
    quote:
      'Unlike big city bureaus that ignore rural families, they knew every Chak around Shahkot and Sangla Hill and introduced us to a very noble, modest family.',
    urduNote: 'چکوں اور قصبوں کے معزز خاندانوں کا بھروسہ',
    guardianName: 'Mrs. Shamim Akhtar',
    role: 'Mother of the Groom',
    city: 'Shahkot, Nankana Sahib',
    outcome: 'Verified local match · Nikah October 2026',
  },
  {
    id: 'test-3',
    quote:
      'Our daughter’s privacy was protected completely. Only after both families spoke with the bureau elders were home visits arranged in Sheikhupura.',
    urduNote: 'پردہ، عزت اور باوقار رہنمائی',
    guardianName: 'Haji Ghulam Rasool',
    role: 'Father of the Bride',
    city: 'Manawala, Sheikhupura',
    outcome: 'Dignified family visit · Nikah September 2026',
  },
  {
    id: 'test-4',
    quote:
      'Whether a family is educated or simple Zamindar, Sufi Marriage Bureau respects everyone equally and focuses on real character and halal livelihood.',
    urduNote: 'سادگی اور دیانتداری کی بہترین مثال',
    guardianName: 'Rana Muhammad Ashraf',
    role: 'Elder of the Groom',
    city: 'Safdarabad & Muridke',
    outcome: 'Simple Sunnah Nikah · August 2026',
  },
];
