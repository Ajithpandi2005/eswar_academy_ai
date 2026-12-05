import { getApps, initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyCqDaH__M2BW4TAJ7215ulspVJyB931PAY',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'eswar-army-academy.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'eswar-army-academy',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'eswar-army-academy.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '78140484668',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:78140484668:web:9e208f7f3519e0ac062739',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-3786T5S9KM',
};

export const firebaseApp =
  getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);

export let analytics = null;
if (typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(firebaseApp);
      }
    })
    .catch(() => {});
}
