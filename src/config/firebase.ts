import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getFirestore, Firestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

const FIREBASE_CONFIG_KEY = '@chitieu_firebase_config_v1';

// Default embedded configuration for DUVANSI Expense App (Zero-Config out of the box)
export const DEFAULT_FIREBASE_CONFIG: FirebaseConfig = {
  apiKey: 'AIzaSyCG2L32e9VOb6P41n-UUH-lxH6FU02wLkw',
  authDomain: 'appchitieu-7f3b8.firebaseapp.com',
  projectId: 'appchitieu-7f3b8',
  storageBucket: 'appchitieu-7f3b8.firebasestorage.app',
  messagingSenderId: '405601029254',
  appId: '1:405601029254:web:6b6685edda78ac699e1f63',
};

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;

export const isValidFirebaseConfig = (config?: FirebaseConfig | null): boolean => {
  if (!config) return false;
  return Boolean(
    config.apiKey?.trim() &&
    config.projectId?.trim() &&
    config.appId?.trim()
  );
};

export const initFirebase = (config: FirebaseConfig): { app: FirebaseApp | null; db: Firestore | null } => {
  try {
    if (!isValidFirebaseConfig(config)) {
      return { app: null, db: null };
    }

    if (getApps().length > 0) {
      cachedApp = getApp();
    } else {
      cachedApp = initializeApp(config);
    }

    cachedDb = getFirestore(cachedApp);
    return { app: cachedApp, db: cachedDb };
  } catch (error) {
    console.warn('Firebase init error:', error);
    return { app: null, db: null };
  }
};

export const getFirestoreDb = (): Firestore | null => {
  if (cachedDb) return cachedDb;
  if (getApps().length > 0) {
    try {
      cachedApp = getApp();
      cachedDb = getFirestore(cachedApp);
      return cachedDb;
    } catch {
      return null;
    }
  }
  return null;
};

export const loadStoredFirebaseConfig = async (): Promise<FirebaseConfig | null> => {
  try {
    const raw = await AsyncStorage.getItem(FIREBASE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidFirebaseConfig(parsed)) {
        initFirebase(parsed);
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Could not load stored Firebase config:', e);
  }

  // Fallback to embedded default project configuration (Zero-config out of the box!)
  if (isValidFirebaseConfig(DEFAULT_FIREBASE_CONFIG)) {
    initFirebase(DEFAULT_FIREBASE_CONFIG);
    return DEFAULT_FIREBASE_CONFIG;
  }

  return null;
};

export const saveFirebaseConfig = async (config: FirebaseConfig): Promise<boolean> => {
  try {
    if (isValidFirebaseConfig(config)) {
      await AsyncStorage.setItem(FIREBASE_CONFIG_KEY, JSON.stringify(config));
      initFirebase(config);
      return true;
    } else {
      // Clear config to return to local offline mode
      await AsyncStorage.removeItem(FIREBASE_CONFIG_KEY);
      cachedDb = null;
      cachedApp = null;
      return true;
    }
  } catch (e) {
    console.warn('Could not save Firebase config:', e);
    return false;
  }
};
