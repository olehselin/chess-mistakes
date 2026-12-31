import { FirebaseError } from 'firebase/app';
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { firebaseServices, missingFirebaseEnv } from '../lib/firebase';

export interface AuthUser {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

export type AuthState =
  | { status: 'disabled' } // Firebase not configured → local only
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: AuthUser };

const SILENT_CODES = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled']);

function authErrorMessage(err: unknown): string | null {
  if (err instanceof FirebaseError) {
    if (SILENT_CODES.has(err.code)) return null;
    switch (err.code) {
      case 'auth/popup-blocked':
        return 'Браузер заблокував вікно входу. Дозволь спливаючі вікна для цього сайту.';
      case 'auth/unauthorized-domain':
        return 'Цей домен не додано в Firebase → Authentication → Authorized domains.';
      case 'auth/operation-not-allowed':
        return 'Вхід через Google не увімкнено у Firebase Console.';
      case 'auth/network-request-failed':
        return 'Немає з’єднання з мережею.';
    }
  }
  return 'Не вдалося увійти. Спробуй ще раз.';
}

export function useAuth() {
  const [state, setState] = useState<AuthState>(() =>
    firebaseServices ? { status: 'loading' } : { status: 'disabled' },
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!firebaseServices) return;
    return onAuthStateChanged(firebaseServices.auth, (u) =>
      setState(
        u
          ? { status: 'signedIn', user: { uid: u.uid, displayName: u.displayName, email: u.email, photoURL: u.photoURL } }
          : { status: 'signedOut' },
      ),
    );
  }, []);

  /** Resolves to an error message, or null on success / user cancel. */
  const signIn = useCallback(async (): Promise<string | null> => {
    if (!firebaseServices) {
      return `Firebase ще не налаштовано (${missingFirebaseEnv.join(', ')}). Створи .env.local за зразком .env.example.`;
    }
    setBusy(true);
    try {
      await signInWithPopup(firebaseServices.auth, firebaseServices.googleProvider);
      return null;
    } catch (err) {
      console.error(err);
      return authErrorMessage(err);
    } finally {
      setBusy(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (firebaseServices) await fbSignOut(firebaseServices.auth);
  }, []);

  return { state, busy, signIn, signOut };
}
