import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type { UserProfile } from '../types/studio';
import { cleanText } from '../utils/sanitize';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from './firebaseClient';

const MOBILE_SESSION_KEY = 'thumbcraft_mobile_session_v1';
const ADMIN_EMAIL = 'anandsinghrajput152@gmail.com';

function readStoredMobileSession(): UserProfile | null {
  try {
    const raw =
      sessionStorage.getItem(MOBILE_SESSION_KEY) ||
      localStorage.getItem(MOBILE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserProfile;
    if (!parsed || !parsed.uid || !parsed.name) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveMobileSession(user: UserProfile | null): void {
  try {
    if (!user) {
      sessionStorage.removeItem(MOBILE_SESSION_KEY);
      localStorage.removeItem(MOBILE_SESSION_KEY);
      return;
    }
    const serialized = JSON.stringify(user);
    sessionStorage.setItem(MOBILE_SESSION_KEY, serialized);
    localStorage.setItem(MOBILE_SESSION_KEY, serialized);
  } catch {
    // Ignore storage quota errors
  }
}

async function syncGoogleUserToFirestore(fbUser: FirebaseUser): Promise<UserProfile> {
  const uid = fbUser.uid;
  const email = cleanText(fbUser.email || '', 120);
  const fallbackName = cleanText(fbUser.displayName || email.split('@')[0] || 'Creator', 80);
  const isAdmin = Boolean(fbUser.emailVerified && email.toLowerCase() === ADMIN_EMAIL);

  if (!db) {
    return {
      uid,
      name: fallbackName,
      mobile: '',
      email,
      authMode: 'google',
      isAdmin,
    };
  }

  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid,
        name: cleanText(String(data.name || fallbackName), 80),
        mobile: cleanText(String(data.mobile || ''), 20),
        email: cleanText(String(data.email || email), 120),
        authMode: 'google',
        isAdmin,
      };
    }

    const newProfile = {
      uid,
      name: fallbackName,
      mobile: '',
      email,
      authMode: 'google' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, newProfile);
    return {
      uid,
      name: fallbackName,
      mobile: '',
      email,
      authMode: 'google',
      isAdmin,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export const AuthService = {
  subscribeAuth(callback: (user: UserProfile | null, ready: boolean) => void): () => void {
    void testFirestoreConnection();

    if (!auth) {
      callback(readStoredMobileSession(), true);
      return () => {};
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const profile = await syncGoogleUserToFirestore(fbUser);
          saveMobileSession(null);
          callback(profile, true);
        } catch {
          callback(
            {
              uid: fbUser.uid,
              name: cleanText(fbUser.displayName || 'Creator', 80),
              mobile: '',
              email: cleanText(fbUser.email || '', 120),
              authMode: 'google',
              isAdmin: Boolean(
                fbUser.emailVerified &&
                  fbUser.email?.toLowerCase() === ADMIN_EMAIL
              ),
            },
            true
          );
        }
      } else {
        callback(readStoredMobileSession(), true);
      }
    });

    return unsubscribe;
  },

  async signInWithGoogle(): Promise<UserProfile> {
    if (!auth || !googleProvider) {
      throw new Error(
        'Google Sign-In is unavailable because Firebase Auth is not configured. Please use Mobile Sign-In.'
      );
    }
    const result = await signInWithPopup(auth, googleProvider);
    return syncGoogleUserToFirestore(result.user);
  },

  async requestMobileOtp(name: string, mobile: string): Promise<{ previewOtp: string }> {
    const cleanName = cleanText(name, 80);
    const digits = mobile.replace(/\D/g, '');
    if (!cleanName) {
      throw new Error('Please enter your name / कृपया अपना नाम दर्ज करें।');
    }
    if (!/^\d{10}$/.test(digits)) {
      throw new Error('Please enter a valid 10-digit mobile number / कृपया 10 अंकों का मोबाइल नंबर दर्ज करें।');
    }

    const res = await fetch('/api/auth/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: cleanName, mobile: digits }),
    });
    const data = (await res.json()) as { previewOtp?: string; error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Failed to send OTP.');
    }
    return { previewOtp: data.previewOtp || '123456' };
  },

  async verifyMobileOtp(name: string, mobile: string, code: string): Promise<UserProfile> {
    const cleanName = cleanText(name, 80);
    const digits = mobile.replace(/\D/g, '');
    const cleanCode = code.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      throw new Error('Please enter the 6-digit OTP code.');
    }

    const res = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: digits, code: cleanCode }),
    });
    const data = (await res.json()) as { user?: UserProfile; error?: string };
    if (!res.ok || !data.user) {
      throw new Error(data.error || 'OTP verification failed.');
    }

    const profile: UserProfile = {
      uid: data.user.uid,
      name: cleanName || data.user.name,
      mobile: digits,
      email: '',
      authMode: 'mobile',
      isAdmin: false,
    };
    saveMobileSession(profile);
    return profile;
  },

  async updateProfileName(user: UserProfile, newName: string): Promise<UserProfile> {
    const sanitizedName = cleanText(newName, 80);
    if (!sanitizedName) {
      throw new Error('Display name cannot be empty.');
    }

    if (user.authMode === 'google' && db && auth?.currentUser) {
      const userPath = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          name: sanitizedName,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    }

    const updated: UserProfile = {
      ...user,
      name: sanitizedName,
    };
    if (user.authMode === 'mobile') {
      saveMobileSession(updated);
    }
    return updated;
  },

  async logout(): Promise<void> {
    saveMobileSession(null);
    if (auth?.currentUser) {
      await signOut(auth);
    }
  },
};
