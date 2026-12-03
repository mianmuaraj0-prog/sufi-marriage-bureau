import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  DistrictName,
  EducationLevel,
  EmailNotificationStatus,
  MaritalStatus,
  MatrimonialProfile,
  ProfileGender,
  RegistrationStatus,
  RegistrationSubmission,
  TehsilName,
  VillageEntry,
  WhatsappNotificationStatus,
} from '../types/marriage';
import {OperationType, db, handleFirestoreError} from '../firebase';
import {DISTRICT_VALUES, EDUCATION_VALUES, TEHSIL_VALUES} from '../data/profiles';

export interface SubmitRegistrationInput {
  profile: MatrimonialProfile;
  guardianPhone: string;
  whatsappNumber: string;
  guardianEmail?: string;
  photoDataUrl?: string;
}

export interface SubmitRegistrationResult {
  emailDelivered: boolean;
  emailNotificationStatus: EmailNotificationStatus;
  whatsappNotificationStatus: WhatsappNotificationStatus;
  whatsappDeliveredCount: number;
  emailReason?: string;
}

export function generateUniqueRegistrationId(_gender?: ProfileGender): string {
  const year = new Date().getFullYear();
  let numericSuffix = '';
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    numericSuffix = String((buf[0] % 900000) + 100000);
  } else {
    numericSuffix = String(Math.floor(100000 + Math.random() * 900000));
  }
  return `SMB-${year}-${numericSuffix}`;
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (
    val &&
    typeof val === 'object' &&
    'seconds' in val &&
    typeof (val as {seconds: unknown}).seconds === 'number'
  ) {
    return (val as {seconds: number}).seconds * 1000;
  }
  return Date.now();
}

function normalizeDistrict(val: unknown): DistrictName {
  const str = String(val || '').trim();
  if ((DISTRICT_VALUES as readonly string[]).includes(str)) {
    return str as DistrictName;
  }
  return str || 'Faisalabad';
}

function normalizeTehsil(val: unknown): TehsilName {
  const str = String(val || '').trim();
  if ((TEHSIL_VALUES as readonly string[]).includes(str)) {
    return str as TehsilName;
  }
  return str || 'Faisalabad City';
}

function normalizeMaritalStatus(val: unknown): MaritalStatus {
  const str = String(val || '').trim();
  if (str === 'Divorce' || str === 'Divorced') return 'Divorce';
  if (str === 'Widow/Widower' || str === 'Widowed') return 'Widow/Widower';
  return 'Single';
}

function normalizeEducation(val: unknown): EducationLevel {
  const str = String(val || '').trim();
  if (str === 'Uneducated (ان پڑھ)') return 'Uneducated';
  if ((EDUCATION_VALUES as readonly string[]).includes(str)) {
    return str as EducationLevel;
  }
  return 'Matric';
}

function mapDocToProfile(
  d: Record<string, unknown>,
  docId: string
): MatrimonialProfile {
  const maritalStatus = normalizeMaritalStatus(d.maritalStatus);

  const legacyFamily = [d.fatherOccupation, d.siblings, d.residence]
    .filter((v) => typeof v === 'string' && v.trim())
    .join(' · ');

  return {
    id: String(d.id || docId),
    gender: d.gender === 'groom' ? 'groom' : 'bride',
    displayName: String(d.displayName || ''),
    caste: String(d.caste || ''),
    age: Number(d.age || 24),
    height: String(d.height || ''),
    maritalStatus,
    education: normalizeEducation(d.education),
    ...(d.educationDetails
      ? {educationDetails: String(d.educationDetails)}
      : {}),
    occupation: String(d.occupation || d.profession || 'Not specified'),
    monthlyIncome: String(d.monthlyIncome || 'Discussed with family'),
    district: normalizeDistrict(d.district || d.city),
    tehsil: normalizeTehsil(d.tehsil),
    village: String(d.village || d.area || 'Not specified'),
    sect: String(d.sect || 'Sunni'),
    familyDetails: String(
      d.familyDetails || legacyFamily || 'Shared during guardian call'
    ),
    partnerPreference: String(d.partnerPreference || ''),
    verifiedDate: String(d.verifiedDate || ''),
    isNewSubmission: Boolean(d.isNewSubmission),
  };
}

function slugPart(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function stableShortHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function buildVillageDocId(
  district: DistrictName,
  tehsil: TehsilName,
  villageName: string
): string {
  const normalized = villageName.trim().toLowerCase();
  const dSlug = slugPart(district) || 'dist';
  const tSlug = slugPart(tehsil) || 'teh';
  const vSlug = slugPart(normalized) || `u-${stableShortHash(normalized)}`;
  const raw = `v_${dSlug}_${tSlug}_${vSlug}`.slice(0, 118);
  const safe = raw.replace(/[^a-zA-Z0-9_-]/g, '');
  return safe.length >= 4 ? safe : `v_${stableShortHash(`${district}:${tehsil}:${normalized}`)}`;
}

export async function ensureVillageRegistered(
  district: DistrictName,
  tehsil: TehsilName,
  villageName: string
): Promise<VillageEntry | null> {
  const trimmedName = villageName.trim().slice(0, 120);
  if (!trimmedName) return null;

  const id = buildVillageDocId(district, tehsil, trimmedName);
  const docPath = `villages/${id}`;
  const villageRef = doc(db, 'villages', id);

  try {
    const existing = await getDoc(villageRef);
    if (existing.exists()) {
      const d = existing.data();
      return {
        id: String(d.id || id),
        name: String(d.name || trimmedName),
        district: normalizeDistrict(d.district),
        tehsil: normalizeTehsil(d.tehsil),
        createdAtMs: timestampToMs(d.createdAt),
      };
    }

    await setDoc(villageRef, {
      id,
      name: trimmedName,
      district,
      tehsil,
      createdAt: serverTimestamp(),
    });

    return {
      id,
      name: trimmedName,
      district,
      tehsil,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
    return null;
  }
}

export function subscribeVillages(
  onUpdate: (villages: VillageEntry[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'villages';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: VillageEntry[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          name: String(d.name || ''),
          district: normalizeDistrict(d.district),
          tehsil: normalizeTehsil(d.tehsil),
          createdAtMs: timestampToMs(d.createdAt),
        };
      });
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export interface SubmitRegistrationResult {
  emailDelivered: boolean;
  emailNotificationStatus: EmailNotificationStatus;
  whatsappNotificationStatus: WhatsappNotificationStatus;
  whatsappDeliveredCount: number;
  emailReason?: string;
  emailMessage?: string;
}

export function normalizeAsciiPhone(raw: string): string {
  const withAsciiDigits = raw
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660));
  return withAsciiDigits
    .replace(/[^0-9+\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20);
}

export async function sendTestBureauNotification(): Promise<{
  ok: boolean;
  emailDelivered: boolean;
  emailStatus: EmailNotificationStatus;
  provider?: string;
  message?: string;
  whatsapp: {
    configured: boolean;
    status: WhatsappNotificationStatus;
    deliveredCount: number;
    recipients: Array<{number: string; delivered: boolean; status: string}>;
  };
}> {
  const response = await fetch('/api/notify-registration', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      id: `TEST-${Date.now().toString(36).toUpperCase().slice(-6)}`,
      gender: 'groom',
      displayName: 'Admin Notification Test',
      caste: 'Arain',
      age: 26,
      height: "5'10\"",
      maritalStatus: 'Single',
      education: 'Graduate',
      occupation: 'System Verification Test',
      monthlyIncome: 'PKR 100,000',
      district: 'Faisalabad',
      tehsil: 'Khurrianwala',
      village: 'Chak 103 RB',
      sect: 'Sunni',
      familyDetails:
        'Automated test sent from Sufi Marriage Bureau Admin Dashboard.',
      partnerPreference: 'Verification test only — safe to ignore.',
      guardianPhone: '03416313726',
      whatsappNumber: '03427314611',
      guardianEmail: 'mianmuaraj0@gmail.com',
    }),
  });
  if (!response.ok) {
    throw new Error(`Server returned HTTP ${response.status}`);
  }
  return response.json();
}

export async function submitRegistration(
  input: SubmitRegistrationInput
): Promise<SubmitRegistrationResult> {
  const {profile, guardianPhone, whatsappNumber, guardianEmail, photoDataUrl} =
    input;
  const trimmedPhone = normalizeAsciiPhone(guardianPhone);
  const trimmedWhatsapp = normalizeAsciiPhone(whatsappNumber || guardianPhone);
  const safeAge = Math.min(65, Math.max(18, Math.round(Number(profile.age) || 24)));
  const safeDistrict = normalizeDistrict(profile.district);
  const safeTehsil =
    profile.tehsil
      .trim()
      .replace(/[^a-zA-Z0-9\s\-\.\(\)/]/g, '')
      .slice(0, 60) || 'Faisalabad City';
  const safeVillage = profile.village.trim().slice(0, 120) || 'Not specified';
  const safeName = profile.displayName.trim().slice(0, 80);
  const safeCaste = profile.caste.trim().slice(0, 50) || 'Sunni';
  const safeHeight = profile.height.trim().slice(0, 24) || "5'5\"";
  const safeOccupation =
    profile.occupation.trim().slice(0, 120) || 'Not specified';
  const safeIncome =
    profile.monthlyIncome.trim().slice(0, 80) || 'Discussed with family';
  const safeSect = profile.sect.trim().slice(0, 40) || 'Sunni';
  const safeFamily =
    profile.familyDetails.trim().slice(0, 400) || 'Shared during guardian call';
  const safePreference =
    profile.partnerPreference.trim().slice(0, 600) ||
    'Suitable respectable family';
  const safeVerifiedDate =
    profile.verifiedDate.trim().slice(0, 40) || 'December 2026';

  const safePhotoDataUrl =
    photoDataUrl &&
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(
      photoDataUrl
    ) &&
    photoDataUrl.length <= 150000
      ? photoDataUrl
      : undefined;

  let emailDelivered = false;
  let emailNotificationStatus: EmailNotificationStatus = 'pending_config';
  let whatsappNotificationStatus: WhatsappNotificationStatus = 'pending_config';
  let whatsappDeliveredCount = 0;
  let emailReason: string | undefined;
  let emailMessage: string | undefined;

  const controller = new AbortController();
  const fetchTimer = setTimeout(() => controller.abort(), 8500);
  try {
    const response = await fetch('/api/notify-registration', {
      method: 'POST',
      signal: controller.signal,
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        ...profile,
        displayName: safeName,
        caste: safeCaste,
        age: safeAge,
        height: safeHeight,
        occupation: safeOccupation,
        monthlyIncome: safeIncome,
        district: safeDistrict,
        tehsil: safeTehsil,
        village: safeVillage,
        sect: safeSect,
        familyDetails: safeFamily,
        partnerPreference: safePreference,
        guardianPhone: trimmedPhone,
        whatsappNumber: trimmedWhatsapp,
        ...(guardianEmail?.trim()
          ? {guardianEmail: guardianEmail.trim().slice(0, 120)}
          : {}),
        ...(safePhotoDataUrl ? {photoDataUrl: safePhotoDataUrl} : {}),
      }),
    });

    if (response.ok) {
      const data = (await response.json()) as {
        delivered?: boolean;
        emailDelivered?: boolean;
        emailStatus?: EmailNotificationStatus;
        reason?: string;
        message?: string;
        whatsapp?: {
          status?: WhatsappNotificationStatus;
          deliveredCount?: number;
        };
      };
      emailDelivered = Boolean(data.emailDelivered ?? data.delivered);
      emailReason = data.reason;
      emailMessage = data.message;
      emailNotificationStatus =
        data.emailStatus ||
        (emailDelivered
          ? 'sent'
          : data.reason === 'email_not_configured'
            ? 'pending_config'
            : 'failed');
      if (data.whatsapp?.status) {
        whatsappNotificationStatus = data.whatsapp.status;
      }
      whatsappDeliveredCount = Number(data.whatsapp?.deliveredCount || 0);
    } else {
      emailNotificationStatus = 'failed';
      whatsappNotificationStatus = 'failed';
      emailReason = 'delivery_failed';
    }
  } catch {
    emailNotificationStatus = 'failed';
    whatsappNotificationStatus = 'failed';
    emailReason = 'network_error';
  } finally {
    clearTimeout(fetchTimer);
  }

  const docPath = `registrations/${profile.id}`;
  const docPayload: Record<string, unknown> = {
    id: profile.id,
    gender: profile.gender,
    displayName: safeName,
    caste: safeCaste,
    age: safeAge,
    height: safeHeight,
    maritalStatus: profile.maritalStatus,
    education: profile.education,
    occupation: safeOccupation,
    monthlyIncome: safeIncome,
    district: safeDistrict,
    tehsil: safeTehsil,
    village: safeVillage,
    sect: safeSect,
    familyDetails: safeFamily,
    partnerPreference: safePreference,
    guardianPhone: trimmedPhone,
    whatsappNumber: trimmedWhatsapp,
    verifiedDate: safeVerifiedDate,
    status: 'new',
    emailNotificationStatus,
    whatsappNotificationStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (profile.educationDetails && profile.educationDetails.trim()) {
    docPayload.educationDetails = profile.educationDetails.trim().slice(0, 120);
  }

  if (guardianEmail && guardianEmail.trim()) {
    docPayload.guardianEmail = guardianEmail.trim().slice(0, 120);
  }

  if (safePhotoDataUrl) {
    docPayload.photoDataUrl = safePhotoDataUrl;
  }

  try {
    await setDoc(doc(db, 'registrations', profile.id), docPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  // Persist the village under (District, Tehsil) so future registrations list it automatically
  await ensureVillageRegistered(
    safeDistrict,
    safeTehsil,
    safeVillage
  ).catch(() => null);

  return {
    emailDelivered,
    emailNotificationStatus,
    whatsappNotificationStatus,
    whatsappDeliveredCount,
    emailReason,
    emailMessage,
  };
}

export function subscribePublicProfiles(
  onUpdate: (profiles: MatrimonialProfile[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'publicProfiles';
  const q = query(collection(db, path), orderBy('publishedAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: MatrimonialProfile[] = snapshot.docs.map((docSnap) =>
        mapDocToProfile(docSnap.data(), docSnap.id)
      );
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

function mapDocToSubmission(
  d: Record<string, unknown>,
  docId: string
): RegistrationSubmission {
  const base = mapDocToProfile(d, docId);
  return {
    ...base,
    isNewSubmission: true,
    guardianPhone: String(d.guardianPhone || ''),
    whatsappNumber: String(d.whatsappNumber || d.guardianPhone || ''),
    guardianEmail: d.guardianEmail ? String(d.guardianEmail) : undefined,
    photoDataUrl:
      typeof d.photoDataUrl === 'string' &&
      /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(
        d.photoDataUrl
      )
        ? d.photoDataUrl
        : undefined,
    status: (d.status as RegistrationStatus) || 'new',
    emailNotificationStatus:
      (d.emailNotificationStatus as EmailNotificationStatus) ||
      'pending_config',
    whatsappNotificationStatus:
      (d.whatsappNotificationStatus as WhatsappNotificationStatus) ||
      'pending_config',
    adminNotes: d.adminNotes ? String(d.adminNotes) : undefined,
    createdAtMs: timestampToMs(d.createdAt),
    updatedAtMs: timestampToMs(d.updatedAt),
  };
}

export async function getRegistrationById(
  id: string
): Promise<RegistrationSubmission | null> {
  const cleanId = id.trim();
  if (!/^[a-zA-Z0-9_-]{4,128}$/.test(cleanId)) return null;
  const docSnap = await getDoc(doc(db, 'registrations', cleanId));
  if (!docSnap.exists()) return null;
  return mapDocToSubmission(docSnap.data(), docSnap.id);
}

export async function getPublicProfileById(
  id: string
): Promise<MatrimonialProfile | null> {
  const cleanId = id.trim();
  if (!/^[a-zA-Z0-9_-]{4,128}$/.test(cleanId)) return null;
  const docSnap = await getDoc(doc(db, 'publicProfiles', cleanId));
  if (!docSnap.exists()) return null;
  return mapDocToProfile(docSnap.data(), docSnap.id);
}

export function subscribeAllRegistrations(
  onUpdate: (items: RegistrationSubmission[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'registrations';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: RegistrationSubmission[] = snapshot.docs.map((docSnap) =>
        mapDocToSubmission(docSnap.data(), docSnap.id)
      );
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function updateRegistrationRecord(
  id: string,
  updates: {status?: RegistrationStatus; adminNotes?: string}
) {
  const path = `registrations/${id}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.status !== undefined) {
    payload.status = updates.status;
  }
  if (updates.adminNotes !== undefined) {
    payload.adminNotes = updates.adminNotes.trim().slice(0, 600);
  }
  try {
    await updateDoc(doc(db, 'registrations', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function publishRegistrationToDirectory(
  submission: RegistrationSubmission
) {
  const batch = writeBatch(db);
  const regRef = doc(db, 'registrations', submission.id);
  const pubRef = doc(db, 'publicProfiles', submission.id);

  batch.update(regRef, {
    status: 'approved',
    updatedAt: serverTimestamp(),
  });

  const publicPayload: Record<string, unknown> = {
    id: submission.id,
    gender: submission.gender,
    displayName: submission.displayName,
    caste: submission.caste,
    age: submission.age,
    height: submission.height,
    maritalStatus: submission.maritalStatus,
    education: submission.education,
    occupation: submission.occupation,
    monthlyIncome: submission.monthlyIncome,
    district: submission.district,
    tehsil: submission.tehsil,
    village: submission.village,
    sect: submission.sect,
    familyDetails: submission.familyDetails,
    partnerPreference: submission.partnerPreference,
    verifiedDate: submission.verifiedDate,
    isNewSubmission: true,
    publishedAt: serverTimestamp(),
  };

  if (submission.educationDetails && submission.educationDetails.trim()) {
    publicPayload.educationDetails = submission.educationDetails.trim();
  }

  batch.set(pubRef, publicPayload);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `publicProfiles/${submission.id}`
    );
  }
}

export async function unpublishFromDirectory(id: string) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'publicProfiles', id));
  batch.update(doc(db, 'registrations', id), {
    status: 'reviewed',
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `publicProfiles/${id}`);
  }
}

export async function deleteRegistrationRecord(id: string) {
  try {
    await deleteDoc(doc(db, 'registrations', id));
    await deleteDoc(doc(db, 'publicProfiles', id)).catch(() => undefined);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `registrations/${id}`);
  }
}
