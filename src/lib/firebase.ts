import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  linkWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  initializeFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfigJson from '../../firebase-applet-config.json';
import { UserAccountDoc } from '../types';

const firebaseConfig = firebaseConfigJson as {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = initializeFirestore(
  app,
  { experimentalAutoDetectLongPolling: true },
  firebaseConfig.firestoreDatabaseId
);

export const SUPER_ADMIN_EMAIL = 'padmakarshinde043@gmail.com';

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
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testConnection(): Promise<{ offline: boolean }> {
  if (connectionTested) return { offline: false };
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { offline: false };
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client is offline.');
      return { offline: true };
    }
    return { offline: false };
  }
}

export function createDriveGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.addScope('https://www.googleapis.com/auth/drive.file');
  provider.addScope('https://www.googleapis.com/auth/spreadsheets');
  provider.setCustomParameters({
    prompt: 'select_account',
  });
  return provider;
}

export async function signInWithGoogleDrive(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  const provider = createDriveGoogleProvider();
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  return {
    user: result.user,
    accessToken: credential?.accessToken ?? null,
  };
}

export async function connectGoogleDriveForExistingUser(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  const provider = createDriveGoogleProvider();
  const current = auth.currentUser;
  if (current) {
    try {
      const linked = await linkWithPopup(current, provider);
      const cred = GoogleAuthProvider.credentialFromResult(linked);
      return { user: linked.user, accessToken: cred?.accessToken ?? null };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/provider-already-linked' ||
        code === 'auth/credential-already-in-use' ||
        code === 'auth/email-already-in-use'
      ) {
        const result = await signInWithPopup(auth, provider);
        const cred = GoogleAuthProvider.credentialFromResult(result);
        return { user: result.user, accessToken: cred?.accessToken ?? null };
      }
      throw err;
    }
  }
  return signInWithGoogleDrive();
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

/**
 * Quota-safe single-doc read/create/update on login.
 */
export async function ensureUserMetadata(
  user: User,
  overrides?: { displayName?: string; mobile?: string; designation?: string }
): Promise<UserAccountDoc> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const nowIso = new Date().toISOString();
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as UserAccountDoc;
      const patch: Record<string, unknown> = {
        lastLoginAt: nowIso,
        updatedAt: serverTimestamp(),
      };
      if (overrides?.displayName) patch.displayName = overrides.displayName.slice(0, 120);
      if (overrides?.mobile) patch.mobile = overrides.mobile.slice(0, 15);
      if (overrides?.designation) patch.designation = overrides.designation.slice(0, 100);
      await updateDoc(ref, patch);
      return {
        ...existing,
        ...(overrides?.displayName ? { displayName: overrides.displayName } : {}),
        ...(overrides?.mobile ? { mobile: overrides.mobile } : {}),
        ...(overrides?.designation ? { designation: overrides.designation } : {}),
        lastLoginAt: nowIso,
      };
    }

    const payload: UserAccountDoc = {
      uid: user.uid,
      email: user.email || '',
      displayName: (overrides?.displayName || user.displayName || '').slice(0, 120),
      mobile: (overrides?.mobile || '').slice(0, 15),
      designation: (overrides?.designation || 'केंद्रप्रमुख').slice(0, 100),
      role: 'user',
      masterSheetId: '',
      masterSheetTitle: 'SmartCRC_Master_Database',
      setupCompleted: false,
      lastSyncedAt: '',
      lastLoginAt: nowIso,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserSheetMetadata(
  uid: string,
  patch: Partial<
    Pick<
      UserAccountDoc,
      | 'displayName'
      | 'mobile'
      | 'designation'
      | 'masterSheetId'
      | 'masterSheetTitle'
      | 'setupCompleted'
      | 'lastSyncedAt'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    await updateDoc(ref, {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Super Admin only: bounded one-time read of registered officers.
 */
export async function fetchAllRegisteredUsers(): Promise<UserAccountDoc[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserAccountDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
