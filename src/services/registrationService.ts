import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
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
  MatrimonialProfile,
  RegistrationStatus,
  RegistrationSubmission,
  TehsilName,
} from '../types/marriage';
import {OperationType, db, handleFirestoreError} from '../firebase';
import {DISTRICT_VALUES, EDUCATION_VALUES, TEHSIL_VALUES} from '../data/profiles';

export interface SubmitRegistrationInput {
  profile: MatrimonialProfile;
  guardianPhone: string;
  guardianEmail?: string;
}

export interface SubmitRegistrationResult {
  emailDelivered: boolean;
  emailNotificationStatus: EmailNotificationStatus;
  emailReason?: string;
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
  const str = String(val || '');
  if ((DISTRICT_VALUES as readonly string[]).includes(str)) {
    return str as DistrictName;
  }
  return 'Faisalabad';
}

function normalizeTehsil(val: unknown): TehsilName {
  const str = String(val || '');
  if ((TEHSIL_VALUES as readonly string[]).includes(str)) {
    return str as TehsilName;
  }
  return 'Faisalabad City';
}

function normalizeEducation(val: unknown): EducationLevel {
  const str = String(val || '');
  if ((EDUCATION_VALUES as readonly string[]).includes(str)) {
    return str as EducationLevel;
  }
  return 'Matric';
}

function mapDocToProfile(
  d: Record<string, unknown>,
  docId: string
): MatrimonialProfile {
  const rawMarital = String(d.maritalStatus || 'Single');
  const maritalStatus: MatrimonialProfile['maritalStatus'] =
    rawMarital === 'Divorced' || rawMarital === 'Widowed'
      ? rawMarital
      : 'Single';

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

export async function submitRegistration(
  input: SubmitRegistrationInput
): Promise<SubmitRegistrationResult> {
  const {profile, guardianPhone, guardianEmail} = input;

  let emailDelivered = false;
  let emailNotificationStatus: EmailNotificationStatus = 'pending_config';
  let emailReason: string | undefined;

  try {
    const response = await fetch('/api/notify-registration', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        ...profile,
        guardianPhone: guardianPhone.trim(),
        ...(guardianEmail?.trim()
          ? {guardianEmail: guardianEmail.trim()}
          : {}),
      }),
    });

    if (response.ok) {
      const data = (await response.json()) as {
        delivered?: boolean;
        reason?: string;
      };
      emailDelivered = Boolean(data.delivered);
      emailReason = data.reason;
      emailNotificationStatus = data.delivered
        ? 'sent'
        : data.reason === 'email_not_configured'
          ? 'pending_config'
          : 'failed';
    } else {
      emailNotificationStatus = 'failed';
      emailReason = 'delivery_failed';
    }
  } catch {
    emailNotificationStatus = 'failed';
    emailReason = 'network_error';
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
    guardianPhone: guardianPhone.trim(),
    verifiedDate: profile.verifiedDate,
    status: 'new',
    emailNotificationStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (profile.educationDetails && profile.educationDetails.trim()) {
    docPayload.educationDetails = profile.educationDetails.trim();
  }

  if (guardianEmail && guardianEmail.trim()) {
    docPayload.guardianEmail = guardianEmail.trim();
  }

  try {
    await setDoc(doc(db, 'registrations', profile.id), docPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  return {
    emailDelivered,
    emailNotificationStatus,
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
          guardianEmail: d.guardianEmail ? String(d.guardianEmail) : undefined,
          status: (d.status as RegistrationStatus) || 'new',
          emailNotificationStatus:
            (d.emailNotificationStatus as EmailNotificationStatus) ||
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
