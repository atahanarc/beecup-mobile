import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth'; // Tüm modülü al
import { getAuth, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// TypeScript tanım dosyasında eksik olan fonksiyonu 'any' cast ile alıyoruz.
// Bu sayede kırmızı çizgi çıkmıyor ama kod çalışıyor.
const { getReactNativePersistence } = FirebaseAuth as any;

const firebaseConfig = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID
};








let app: any;
let auth: any;
let db: any;

if (firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId) {
  try {
    if (getApps().length === 0) {
        app = initializeApp(firebaseConfig);

        // React Native Persistence Ayarı
        if (getReactNativePersistence) {
            auth = initializeAuth(app, {
                persistence: getReactNativePersistence(AsyncStorage)
            });
        } else {
            console.warn("getReactNativePersistence function not found, falling back to default auth.");
            auth = getAuth(app);
        }
    } else {
        app = getApp();
        auth = getAuth(app);
    }

    db = getFirestore(app);
  } catch (error) {
    console.error("Firebase Initialization Error:", error);
  }
}

export { app, auth, db };

