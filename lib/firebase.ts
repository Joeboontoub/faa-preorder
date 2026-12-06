import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore";

// Loaded only when someone orders, checks an order or opens the admin page,
// so the gallery itself never downloads the Firebase SDK.

const emulator = process.env.NEXT_PUBLIC_USE_EMULATOR === "1";

const config = emulator
  ? { apiKey: "demo-key", projectId: "demo-faa-preorder", authDomain: "localhost" }
  : {
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    };

let app: FirebaseApp | undefined;
let db: Firestore | undefined;
let auth: Auth | undefined;

function firebaseApp() {
  if (!config.projectId) throw new Error("Firebase is not configured: copy .env.example to .env.local.");
  app ??= getApps()[0] ?? initializeApp(config);
  return app;
}

export function firestore() {
  if (!db) {
    db = getFirestore(firebaseApp());
    if (emulator) connectFirestoreEmulator(db, "127.0.0.1", 8080);
  }
  return db;
}

export function firebaseAuth() {
  if (!auth) {
    auth = getAuth(firebaseApp());
    if (emulator) connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  }
  return auth;
}
