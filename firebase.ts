import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { getAuth, initializeAuth, type Persistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { inspect } from './services/firebaseConfig';
import { recordFailure } from './services/diagnostics';

// Keep static access for Metro's EXPO_PUBLIC_ inlining.
const settings = {
  API_KEY: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  AUTH_DOMAIN: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  PROJECT_ID: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  STORAGE_BUCKET: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  MESSAGING_SENDER_ID: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  APP_ID: process.env.EXPO_PUBLIC_FIREBASE_APP_ID
};

function connect() {
  if (inspect(settings).length) {
    recordFailure('firebase');
    return;
  }
  try {
    const existing = getApps().length > 0;
    const app = existing ? getApp() : initializeApp({
      apiKey: settings.API_KEY, authDomain: settings.AUTH_DOMAIN,
      projectId: settings.PROJECT_ID, storageBucket: settings.STORAGE_BUCKET,
      messagingSenderId: settings.MESSAGING_SENDER_ID, appId: settings.APP_ID,
    });
    if (app.options.appId !== settings.APP_ID) throw Error('Restart required');
    // Firebase's native entry exports this helper but its shared declarations omit it.
    const {getReactNativePersistence} = FirebaseAuth as typeof FirebaseAuth & {
      getReactNativePersistence?: (storage: typeof AsyncStorage) => Persistence;
    };
    const auth = existing || !getReactNativePersistence ? getAuth(app) : initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage)
    });
    auth.languageCode="tr";
    return {app,auth,db:getFirestore(app)};
  } catch (error) {
    recordFailure('firebase',error);
  }
}
const client = connect();
export const app = client?.app;
export const auth = client?.auth;
export const db = client?.db;
