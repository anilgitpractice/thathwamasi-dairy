// app/js/config.js — Isolated v2 Configuration (does not touch v1 live data)

export const APP_ENV = "v2";
export const STORAGE_KEY = "dairy2_v2";          // v1 uses "dairy2"
export const FIRESTORE_COLLECTION = "dairy";
export const FIRESTORE_DOC = "v2_state";         // v1 uses "main_state"
export const CREAM_CENTRE_NAME = "V.Madhu cream centre";

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyA44_VDH_x0XV6edP4-vSSiMmfshGKITDQ",
  authDomain: "thathwamasi-dairy.firebaseapp.com",
  projectId: "thathwamasi-dairy",
  storageBucket: "thathwamasi-dairy.firebasestorage.app",
  messagingSenderId: "71836738739",
  appId: "1:71836738739:web:7090a0e6147251c6987cc6"
};

// Replace with your real Firebase Auth emails (all lowercase)
export const ROLES = {
  admins: [
    "anilstark6@gmail.com",
    "itsmeanilpagadala@gmail.com"
  ],
  helpers: [
    "anildevops005@gmail.com"
  ]
  // Any other verified signed-in user defaults to "viewer" (read-only)
};
