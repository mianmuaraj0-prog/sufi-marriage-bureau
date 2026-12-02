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

export function generateUniqueRegistrationId(gender: ProfileGender): string {
  const prefix = gender === 'bride' ? 'SMB-B' : 'SMB-G';
  const timeCode = Date.now().toString(36).toUpperCase().slice(-5);
  let randCode = '';
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    randCode = globalThis.crypto
      .randomUUID()
      .replace(/-/g, '')
      .slice(0, 6)
      .toUpperCase();
  } else {
    randCode = Math.random().toString(36).slice(2, 8).toUpperCase();
  }
  return `${prefix}-${timeCode}-${randCode}`.slice(0, 24);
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

export async function submitRegistration(
  input: SubmitRegistrationInput
): Promise<SubmitRegistrationResult> {
  const {profile, guardianPhone, whatsappNumber, guardianEmail, photoDataUrl} =
    input;
  const trimmedPhone = guardianPhone.replace(/\s+/g, ' ').trim().slice(0, 20);
  const trimmedWhatsapp = (whatsappNumber || guardianPhone)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20);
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

  const controller = new AbortController();
  const fetchTimer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch('/api/notify-registration', {
      method: 'POST',
      signal: controller.signal,
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        ...profile,
        guardianPhone: trimmedPhone,
        whatsappNumber: trimmedWhatsapp,
        ...(guardianEmail?.trim()
          ? {guardianEmail: guardianEmail.trim()}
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
        whatsapp?: {
          status?: WhatsappNotificationStatus;
          deliveredCount?: number;
        };
      };
      emailDelivered = Boolean(data.emailDelivered ?? data.delivered);
      emailReason = data.reason;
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
    displayName: profile.displayName,
    caste: profile.caste,
    age: profile.age,
    height: profile.height,
    maritalStatus: profile.maritalStatus,
    education: profile.education,
    occupation: profile.occupation,
    monthlyIncome: profile.monthlyIncome,
    district: profile.district,
    tehsil: profile.tehsil,
    village: profile.village,
    sect: profile.sect,
    familyDetails: profile.familyDetails,
    partnerPreference: profile.partnerPreference,
    guardianPhone: trimmedPhone,
    whatsappNumber: trimmedWhatsapp,
    verifiedDate: profile.verifiedDate,
    status: 'new',
    emailNotificationStatus,
    whatsappNotificationStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (profile.educationDetails && profile.educationDetails.trim()) {
    docPayload.educationDetails = profile.educationDetails.trim();
  }

  if (guardianEmail && guardianEmail.trim()) {
    docPayload.guardianEmail = guardianEmail.trim();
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
    profile.district,
    profile.tehsil,
    profile.village
  ).catch(() => null);

  return {
    emailDelivered,
    emailNotificationStatus,
    whatsappNotificationStatus,
    whatsappDeliveredCount,
    emailReason,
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

export function subscribeAllRegistrations(
  onUpdate: (items: RegistrationSubmission[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'registrations';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: RegistrationSubmission[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const base = mapDocToProfile(d, docSnap.id);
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
