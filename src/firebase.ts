import {initializeApp} from 'firebase/app';
import {
  GoogleAuthProvider,
  UserCredential,
  browserLocalPersistence,
  getAuth,
  getRedirectResult,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const ADMIN_EMAIL = 'mianmuaraj0@gmail.com';
export const NOTIFICATION_EMAIL = 'mianmuaraj0@gmail.com';
export const ADMIN_EMAILS = ['mianmuaraj0@gmail.com'] as const;
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIREBASE_AUTH_SETTINGS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;
export const PRODUCTION_VERCEL_DOMAIN = 'sufi-marriage-bureau.vercel.app';

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL;
}

export function isInsideIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as {code: unknown}).code)
      : '';
  const hostname =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : PRODUCTION_VERCEL_DOMAIN;

  switch (code) {
    case 'auth/popup-closed-by-user':
      return `Sign-in popup was closed before completing login. Click "Sign in with Google" and choose ${ADMIN_EMAIL}.`;
    case 'auth/cancelled-popup-request':
      return 'Another sign-in popup was already open or interrupted. Please wait a moment and try again.';
    case 'auth/popup-blocked':
      return isInsideIframe()
        ? 'Your browser blocked the Google Sign-In popup. Please allow popups for this site and try again.'
        : 'Your browser blocked the Google Sign-In popup. Allow popups or use the "Full-Page Redirect Sign-In" button below.';
    case 'auth/unauthorized-domain':
      return `Domain "${hostname}" is not authorized in Firebase Authentication yet (auth/unauthorized-domain). Add "${hostname}" (and "${PRODUCTION_VERCEL_DOMAIN}") in Firebase Console -> Authentication -> Settings -> Authorized domains.`;
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is disabled in Firebase Authentication. Enable the Google provider in Firebase Console -> Authentication -> Sign-in method.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'Google Sign-In popup is not supported in this browser environment. Try Chrome or Safari directly.';
    case 'auth/network-request-failed':
      return 'Network error during Google Sign-In. Please check your internet connection and try again.';
    case 'auth/user-disabled':
      return 'This Google account has been disabled in Firebase Authentication.';
    case 'auth/internal-error':
      return isInsideIframe()
        ? 'Browser privacy or cookie settings interrupted sign-in. Allow popups/cookies for this site and try again.'
        : 'Browser storage or cookie settings interrupted sign-in. Try the "Full-Page Redirect Sign-In" button below.';
    default:
      if (code) {
        return `Google Sign-In failed (${code}). Ensure "${hostname}" is listed under Firebase Authorized domains and try again.`;
      }
      return 'Could not complete Google Sign-In. Please allow popups and try again.';
  }
}

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
  login_hint: ADMIN_EMAIL,
});

export async function signInWithAdminGoogle(): Promise<UserCredential | null> {
  await setPersistence(auth, browserLocalPersistence).catch(() => undefined);
  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as {code: unknown}).code)
        : '';
    if (
      (code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment') &&
      !isInsideIframe()
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function signInWithAdminGoogleRedirect(): Promise<void> {
  await setPersistence(auth, browserLocalPersistence).catch(() => undefined);
  await signInWithRedirect(auth, googleProvider);
}

export async function resolveGoogleRedirectResult(): Promise<UserCredential | null> {
  return getRedirectResult(auth);
}

export async function signOutAdmin(): Promise<void> {
  return signOut(auth);
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
