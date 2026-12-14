import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from '../firebase';
import {
  BLUEPRINT_LIMITS,
  sanitizeNonEmpty,
  toSafeDocId,
} from '../utils/firestoreValidation';

interface FirebaseContextValue {
  authReady: boolean;
  user: User | null;
  isSigningIn: boolean;
  authNotice: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  clearAuthNotice: () => void;
  reportAsyncError: (err: Error) => void;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

async function ensureUserProfile(user: User) {
  if (!user.emailVerified) return;
  const uid = toSafeDocId(user.uid, 'user');
  const displayName = sanitizeNonEmpty(
    user.displayName || user.email?.split('@')[0] || 'Justus Staff',
    BLUEPRINT_LIMITS.displayNameMax,
    'Justus Staff'
  );
  const email = sanitizeNonEmpty(
    user.email || `${uid}@users.local`,
    BLUEPRINT_LIMITS.emailMax,
    `${uid}@users.local`
  );

  const profilePath = `users/${uid}`;
  const profileRef = doc(db, 'users', uid);

  try {
    const snap = await getDoc(profileRef);
    if (!snap.exists()) {
      await setDoc(profileRef, {
        uid,
        displayName,
        role: 'staff',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (snap.data()?.displayName !== displayName) {
      await setDoc(
        profileRef,
        {
          uid,
          displayName,
          role: snap.data()?.role || 'staff',
          createdAt: snap.data()?.createdAt,
          updatedAt: serverTimestamp(),
        },
        { merge: false }
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }

  const privatePath = `users/${uid}/private/info`;
  const privateRef = doc(db, 'users', uid, 'private', 'info');
  try {
    const privSnap = await getDoc(privateRef);
    if (!privSnap.exists() || privSnap.data()?.email !== email) {
      await setDoc(privateRef, {
        uid,
        email,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }
}

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser) {
        void ensureUserProfile(nextUser).catch((err) => {
          setAsyncError(err instanceof Error ? err : new Error(String(err)));
        });
      }
    });
    return unsubscribe;
  }, []);

  const signIn = useCallback(async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('auth/configuration-not-found') || msg.includes('operation-not-allowed')) {
        setAuthNotice(
          'Google Sign-In belum diaktifkan di Firebase Console project-checker-94133 (Authentication -> Sign-in method -> Google).'
        );
      } else if (!msg.includes('auth/popup-closed-by-user')) {
        setAuthNotice(`Gagal masuk Google: ${msg}`);
      }
    } finally {
      setIsSigningIn(false);
    }
  }, [isSigningIn]);

  const signOut = useCallback(async () => {
    setAuthNotice(null);
    await signOutUser();
  }, []);

  const clearAuthNotice = useCallback(() => setAuthNotice(null), []);
  const reportAsyncError = useCallback((err: Error) => {
    setAsyncError(err);
  }, []);

  return (
    <FirebaseContext.Provider
      value={{
        authReady,
        user,
        isSigningIn,
        authNotice,
        signIn,
        signOut,
        clearAuthNotice,
        reportAsyncError,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
