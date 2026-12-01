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

export interface RegistrationSubmission extends MatrimonialProfile {
  guardianPhone: string;
  guardianEmail?: string;
  status: RegistrationStatus;
  emailNotificationStatus: EmailNotificationStatus;
  adminNotes?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type ProfileGender = 'bride' | 'groom';

export interface MatrimonialProfile {
  id: string;
  gender: ProfileGender;
  displayName: string;
  age: number;
  height: string;
  city: string;
  area: string;
  maritalStatus: 'Single' | 'Divorced' | 'Widowed';
  education: string;
  educationCategory:
    | 'MBBS / Medical'
    | 'Masters / MS'
    | 'Bachelors / BS'
    | 'CA / ACCA / MBA'
    | 'PhD / Specialist'
    | 'Islamic & Modern';
  profession: string;
  professionCategory:
    | 'Doctor / Medical'
    | 'Engineer / IT'
    | 'Business / Entrepreneur'
    | 'Banker / Finance'
    | 'Lecturer / Educator'
    | 'Civil Services / Govt'
    | 'Homemaker / Family';
  caste: string;
  sect: string;
  fatherOccupation: string;
  siblings: string;
  residence: string;
  partnerPreference: string;
  verifiedDate: string;
  isNewSubmission?: boolean;
}

export interface SearchFilters {
  query: string;
  city: string;
  ageRange: string;
  educationCategory: string;
  professionCategory: string;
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
