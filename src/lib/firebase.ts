
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  "projectId": "royal-rumble-ojio9",
  "appId": "1:232340384539:web:750b6ad66114d5a47ec1be",
  "storageBucket": "royal-rumble-ojio9.firebasestorage.app",
  "apiKey": "AIzaSyD_O7WROYVyHfa9o2oliNFbHCExtepYw2g",
  "authDomain": "royal-rumble-ojio9.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "232340384539"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { db };
