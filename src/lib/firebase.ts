import { initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { GoogleAuthProvider, getAuth, type Auth } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';

export const REQUIRED_FIREBASE_ENV = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

export interface FirebaseServices {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  googleProvider: GoogleAuthProvider;
}

const env = import.meta.env;

/** Names of env variables that are missing/empty. */
export const missingFirebaseEnv: string[] = REQUIRED_FIREBASE_ENV.filter((key) => !env[key]?.trim());

function initFirebase(): FirebaseServices | null {
  if (missingFirebaseEnv.length > 0) {
    console.info(
      `[ChessMistakes] Firebase не налаштовано (відсутні: ${missingFirebaseEnv.join(', ')}). ` +
        'Працюємо в локальному режимі — див. .env.example.',
    );
    return null;
  }

  const config: FirebaseOptions = {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  };

  try {
    const app = initializeApp(config);
    let db: Firestore;
    try {
      // Offline cache shared between tabs: instant UI + writes queued while offline.
      db = initializeFirestore(app, {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      });
    } catch {
      db = getFirestore(app);
    }
    const googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
    return { app, auth: getAuth(app), db, googleProvider };
  } catch (err) {
    console.error('[ChessMistakes] Не вдалося ініціалізувати Firebase — локальний режим.', err);
    return null;
  }
}

/** null → Firebase is not configured; the app works in local (guest) mode only. */
export const firebaseServices: FirebaseServices | null = initFirebase();
export const isFirebaseEnabled = firebaseServices !== null;
