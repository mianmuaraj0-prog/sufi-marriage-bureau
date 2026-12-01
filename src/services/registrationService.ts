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
  EmailNotificationStatus,
  MatrimonialProfile,
  RegistrationStatus,
  RegistrationSubmission,
} from '../types/marriage';
import {OperationType, db, handleFirestoreError} from '../firebase';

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
    age: profile.age,
    height: profile.height,
    city: profile.city,
    area: profile.area,
    maritalStatus: profile.maritalStatus,
    education: profile.education,
    educationCategory: profile.educationCategory,
    profession: profile.profession,
    professionCategory: profile.professionCategory,
    caste: profile.caste,
    sect: profile.sect,
    fatherOccupation: profile.fatherOccupation,
    siblings: profile.siblings,
    residence: profile.residence,
    partnerPreference: profile.partnerPreference,
    guardianPhone: guardianPhone.trim(),
    verifiedDate: profile.verifiedDate,
    status: 'new',
    emailNotificationStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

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
      const items: MatrimonialProfile[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          gender: d.gender === 'groom' ? 'groom' : 'bride',
          displayName: String(d.displayName || ''),
          age: Number(d.age || 24),
          height: String(d.height || ''),
          city: String(d.city || ''),
          area: String(d.area || ''),
          maritalStatus:
            d.maritalStatus === 'Divorced' || d.maritalStatus === 'Widowed'
              ? d.maritalStatus
              : 'Single',
          education: String(d.education || ''),
          educationCategory:
            d.educationCategory as MatrimonialProfile['educationCategory'],
          profession: String(d.profession || ''),
          professionCategory:
            d.professionCategory as MatrimonialProfile['professionCategory'],
          caste: String(d.caste || ''),
          sect: String(d.sect || ''),
          fatherOccupation: String(d.fatherOccupation || ''),
          siblings: String(d.siblings || ''),
          residence: String(d.residence || ''),
          partnerPreference: String(d.partnerPreference || ''),
          verifiedDate: String(d.verifiedDate || ''),
          isNewSubmission: Boolean(d.isNewSubmission),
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
        return {
          id: String(d.id || docSnap.id),
          gender: d.gender === 'groom' ? 'groom' : 'bride',
          displayName: String(d.displayName || ''),
          age: Number(d.age || 24),
          height: String(d.height || ''),
          city: String(d.city || ''),
          area: String(d.area || ''),
          maritalStatus:
            d.maritalStatus === 'Divorced' || d.maritalStatus === 'Widowed'
              ? d.maritalStatus
              : 'Single',
          education: String(d.education || ''),
          educationCategory:
            d.educationCategory as MatrimonialProfile['educationCategory'],
          profession: String(d.profession || ''),
          professionCategory:
            d.professionCategory as MatrimonialProfile['professionCategory'],
          caste: String(d.caste || ''),
          sect: String(d.sect || ''),
          fatherOccupation: String(d.fatherOccupation || ''),
          siblings: String(d.siblings || ''),
          residence: String(d.residence || ''),
          partnerPreference: String(d.partnerPreference || ''),
          verifiedDate: String(d.verifiedDate || ''),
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

  batch.set(pubRef, {
    id: submission.id,
    gender: submission.gender,
    displayName: submission.displayName,
    age: submission.age,
    height: submission.height,
    city: submission.city,
    area: submission.area,
    maritalStatus: submission.maritalStatus,
    education: submission.education,
    educationCategory: submission.educationCategory,
    profession: submission.profession,
    professionCategory: submission.professionCategory,
    caste: submission.caste,
    sect: submission.sect,
    fatherOccupation: submission.fatherOccupation,
    siblings: submission.siblings,
    residence: submission.residence,
    partnerPreference: submission.partnerPreference,
    verifiedDate: submission.verifiedDate,
    isNewSubmission: true,
    publishedAt: serverTimestamp(),
  });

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
