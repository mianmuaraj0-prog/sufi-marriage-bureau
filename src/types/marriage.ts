export type PageId =
  | 'home'
  | 'brides'
  | 'grooms'
  | 'register'
  | 'stories'
  | 'about'
  | 'contact'
  | 'admin';

export type RegistrationStatus = 'new' | 'reviewed' | 'approved' | 'archived';
export type EmailNotificationStatus = 'sent' | 'pending_config' | 'failed';
export type WhatsappNotificationStatus =
  | 'sent'
  | 'partial'
  | 'pending_config'
  | 'failed';
export type ProfileGender = 'bride' | 'groom';

export type EducationLevel =
  | 'Uneducated (ان پڑھ)'
  | 'Primary'
  | 'Middle'
  | 'Matric'
  | 'Intermediate'
  | 'Graduate'
  | 'Master';

export type DistrictName = 'Faisalabad' | 'Nankana Sahib' | 'Sheikhupura';

export type TehsilName =
  | 'Khurrianwala'
  | 'Manawala'
  | 'Shahkot'
  | 'Sangla Hill'
  | 'Safdarabad'
  | 'Nankana Sahib'
  | 'Sheikhupura'
  | 'Faisalabad City'
  | 'Muridke'
  | 'Ferozewala';

export interface MatrimonialProfile {
  id: string;
  gender: ProfileGender;
  displayName: string;
  caste: string;
  age: number;
  height: string;
  maritalStatus: 'Single' | 'Divorced' | 'Widowed';
  education: EducationLevel;
  educationDetails?: string;
  occupation: string;
  monthlyIncome: string;
  district: DistrictName;
  tehsil: TehsilName;
  village: string;
  sect: string;
  familyDetails: string;
  partnerPreference: string;
  verifiedDate: string;
  isNewSubmission?: boolean;
}

export interface RegistrationSubmission extends MatrimonialProfile {
  guardianPhone: string;
  whatsappNumber: string;
  guardianEmail?: string;
  status: RegistrationStatus;
  emailNotificationStatus: EmailNotificationStatus;
  whatsappNotificationStatus?: WhatsappNotificationStatus;
  adminNotes?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface VillageEntry {
  id: string;
  name: string;
  district: DistrictName;
  tehsil: TehsilName;
  createdAtMs?: number;
}

export interface SearchFilters {
  query: string;
  district: string;
  tehsil: string;
  village: string;
  ageRange: string;
  education: string;
}

export interface SuccessStory {
  id: string;
  coupleTitle: string;
  urduTitle: string;
  cities: string;
  nikahDate: string;
  summary: string;
  familyQuote: string;
  guardianAttribution: string;
  image: string;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  urduNote: string;
  guardianName: string;
  role: string;
  city: string;
  outcome: string;
}
