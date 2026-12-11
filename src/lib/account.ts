// Google sign-in and per-user data in Firebase. Framework-free, so it can move into site-template later.
// Data lives at users/{uid}/sites/{siteId}, one document per user per site. firestore.rules keeps it private.
import { initializeApp } from "firebase/app";
import { GoogleAuthProvider, connectAuthEmulator, getAuth, onAuthStateChanged, signInWithPopup, signOut as fbSignOut, type User } from "firebase/auth";
import { connectFirestoreEmulator, doc, getDoc, getFirestore, serverTimestamp, setDoc } from "firebase/firestore";

const app = initializeApp({
  apiKey: import.meta.env.PUBLIC_FIREBASE_API_KEY,
  authDomain: import.meta.env.PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.PUBLIC_FIREBASE_PROJECT_ID,
});
const auth = getAuth(app);
const db = getFirestore(app);

// Local development without a real Google account: see "Develop without Google" in README.md.
if (import.meta.env.DEV && import.meta.env.PUBLIC_USE_EMULATOR) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}

// Remembers whether someone is signed in (no name or data), so the header can show the right
// button before Firebase loads. The inline script in BaseLayout.astro reads it.
const HINT_KEY = "signedIn";
onAuthStateChanged(auth, (user) => {
  document.documentElement.classList.toggle("signed-in", !!user);
  try {
    if (user) localStorage.setItem(HINT_KEY, "1");
    else localStorage.removeItem(HINT_KEY);
  } catch {
    // Storage blocked: the header just falls back to Sign in.
  }
});

export type { User };

/** Calls cb with the user, or null when signed out. Returns an unsubscribe function. */
export function onUser(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signIn(): Promise<void> {
  await signInWithPopup(auth, new GoogleAuthProvider());
}

export async function signOut(): Promise<void> {
  await fbSignOut(auth);
}

function userDoc(siteId: string) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Not signed in");
  return doc(db, "users", uid, "sites", siteId);
}

/** The signed-in user's data for this site, or null when there is none yet. */
export async function loadUserData<T>(siteId: string): Promise<T | null> {
  const snap = await getDoc(userDoc(siteId));
  return snap.exists() ? (snap.data() as T) : null;
}

export async function saveUserData<T extends object>(siteId: string, data: T): Promise<void> {
  await setDoc(userDoc(siteId), { ...data, updatedAt: serverTimestamp() });
}
