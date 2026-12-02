import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  DistrictName,
  FeedbackMessage,
  FeedbackStatus,
  SiteDailyStat,
  TehsilName,
} from '../types/marriage';
import {OperationType, db, handleFirestoreError} from '../firebase';

export function getPakistanDateKeys(date: Date = new Date()): {
  dayKey: string;
  monthKey: string;
} {
  try {
    const formatted = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Karachi',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
    if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) {
      return {
        dayKey: formatted,
        monthKey: formatted.slice(0, 7),
      };
    }
  } catch {
    // Fallback to local calendar formatting
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const dayKey = `${y}-${m}-${d}`;
  return {
    dayKey,
    monthKey: `${y}-${m}`,
  };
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

type DailyStatField = 'visitors' | 'whatsappClicks' | 'callClicks';

async function incrementDailyMetric(field: DailyStatField): Promise<void> {
  const {dayKey, monthKey} = getPakistanDateKeys();
  const ref = doc(db, 'siteDailyStats', dayKey);

  try {
    await updateDoc(ref, {
      [field]: increment(1),
      updatedAt: serverTimestamp(),
    });
    return;
  } catch {
    // Document may not exist yet for today; attempt initial creation below
  }

  try {
    await setDoc(ref, {
      dayKey,
      monthKey,
      visitors: field === 'visitors' ? 1 : 0,
      whatsappClicks: field === 'whatsappClicks' ? 1 : 0,
      callClicks: field === 'callClicks' ? 1 : 0,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Handle concurrent first-hit creation race cleanly with one retry
    try {
      await updateDoc(ref, {
        [field]: increment(1),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Ignore silent telemetry write failures offline
    }
  }
}

export async function recordWebsiteVisitOncePerSession(): Promise<void> {
  const {dayKey} = getPakistanDateKeys();
  const storageKey = `smb_visit_${dayKey}`;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      if (window.sessionStorage.getItem(storageKey) === '1') {
        return;
      }
      window.sessionStorage.setItem(storageKey, '1');
    }
  } catch {
    // Continue even if sessionStorage is restricted
  }
  await incrementDailyMetric('visitors');
}

export function trackButtonClick(type: 'whatsapp' | 'call'): void {
  void incrementDailyMetric(
    type === 'whatsapp' ? 'whatsappClicks' : 'callClicks'
  );
}

export function subscribeSiteDailyStats(
  onUpdate: (stats: SiteDailyStat[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'siteDailyStats';
  const q = query(collection(db, path), orderBy('dayKey', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: SiteDailyStat[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const dayKey = String(d.dayKey || docSnap.id);
        return {
          dayKey,
          monthKey: String(d.monthKey || dayKey.slice(0, 7)),
          visitors: Number(d.visitors || 0),
          whatsappClicks: Number(d.whatsappClicks || 0),
          callClicks: Number(d.callClicks || 0),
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

export interface SubmitFeedbackInput {
  name: string;
  phone: string;
  district: DistrictName;
  tehsil: TehsilName;
  message: string;
}

function generateFeedbackId(): string {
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
  return `MSG-${timeCode}-${randCode}`.slice(0, 40);
}

export async function submitFeedbackMessage(
  input: SubmitFeedbackInput
): Promise<string> {
  const id = generateFeedbackId();
  const path = `feedbackMessages/${id}`;
  const payload = {
    id,
    name: input.name.trim().slice(0, 80),
    phone: input.phone.replace(/\s+/g, ' ').trim().slice(0, 20),
    district: input.district,
    tehsil: input.tehsil,
    message: input.message.trim().slice(0, 1000),
    status: 'new' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'feedbackMessages', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeFeedbackMessages(
  onUpdate: (messages: FeedbackMessage[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'feedbackMessages';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: FeedbackMessage[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          name: String(d.name || ''),
          phone: String(d.phone || ''),
          district: String(d.district || 'Faisalabad'),
          tehsil: String(d.tehsil || ''),
          message: String(d.message || ''),
          status: d.status === 'reviewed' ? 'reviewed' : 'new',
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

export async function updateFeedbackMessageStatus(
  id: string,
  status: FeedbackStatus
): Promise<void> {
  const path = `feedbackMessages/${id}`;
  try {
    await updateDoc(doc(db, 'feedbackMessages', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFeedbackMessage(id: string): Promise<void> {
  const path = `feedbackMessages/${id}`;
  try {
    await deleteDoc(doc(db, 'feedbackMessages', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
