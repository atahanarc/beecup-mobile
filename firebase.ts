import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth'; // Tüm modülü al
import { getAuth, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// TypeScript tanım dosyasında eksik olan fonksiyonu 'any' cast ile alıyoruz.
// Bu sayede kırmızı çizgi çıkmıyor ama kod çalışıyor.
const { getReactNativePersistence } = FirebaseAuth as any;

const firebaseConfig = {
    apiKey: "AIzaSyAxOqxvqD72VOqCKKl-dH2I-VkUhJonslA",
    authDomain: "beecup-5ad27.firebaseapp.com",
    projectId: "beecup-5ad27",
    storageBucket: "beecup-5ad27.firebasestorage.app",
    messagingSenderId: "586223080700",
    appId: "1:586223080700:web:c72de78fefe5e884d6b379"
};

let app: any;
let auth: any;
let db: any;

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

export { app, auth, db };

