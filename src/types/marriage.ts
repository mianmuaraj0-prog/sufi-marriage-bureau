export type PageId =
  | 'home'
  | 'brides'
  | 'grooms'
  | 'register'
  | 'stories'
  | 'about'
  | 'contact'
  | 'admin'
  | 'profile';

export type RegistrationStatus = 'new' | 'reviewed' | 'approved' | 'archived';
export type EmailNotificationStatus = 'sent' | 'pending_config' | 'failed';
export type WhatsappNotificationStatus =
  | 'sent'
  | 'partial'
  | 'pending_config'
  | 'failed';
export type ProfileGender = 'bride' | 'groom';

export type MaritalStatus = 'Single' | 'Divorce' | 'Widow/Widower';

export type EducationLevel =
  | 'Uneducated'
  | 'Primary'
  | 'Middle'
  | 'Matric'
  | 'Intermediate'
  | 'Graduate'
  | 'Master'
  | 'Islamic Education';

export type DistrictName = string;
export type TehsilName = string;

export interface MatrimonialProfile {
  id: string;
  gender: ProfileGender;
  displayName: string;
  caste: string;
  age: number;
  height: string;
  maritalStatus: MaritalStatus;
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
  photoDataUrl?: string;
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
  caste: string;
  maritalStatus: string;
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

export interface SiteDailyStat {
  dayKey: string;
  monthKey: string;
  visitors: number;
  whatsappClicks: number;
  callClicks: number;
  updatedAtMs: number;
}

export type FeedbackStatus = 'new' | 'reviewed';

export interface FeedbackMessage {
  id: string;
  name: string;
  phone: string;
  district: DistrictName;
  tehsil: TehsilName;
  message: string;
  status: FeedbackStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

