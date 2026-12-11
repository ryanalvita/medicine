// Google sign-in and per-user data in Firebase. Framework-free, so it can move into site-template later.
// Data lives at users/{uid}/sites/{siteId}, one document per user per site. firestore.rules keeps it private.
import { initializeApp } from "firebase/app";
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut as fbSignOut, type User } from "firebase/auth";
import { doc, getDoc, getFirestore, serverTimestamp, setDoc } from "firebase/firestore";

const app = initializeApp({
  apiKey: import.meta.env.PUBLIC_FIREBASE_API_KEY,
  authDomain: import.meta.env.PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.PUBLIC_FIREBASE_PROJECT_ID,
});
const auth = getAuth(app);
const db = getFirestore(app);

// Remembers whether someone is signed in (no name or data), so the header can show the right
// button before Firebase loads. The inline script in BaseLayout.astro reads it.
const HINT_KEY = "signedIn";

// Local development without a Google account: `PUBLIC_DEV_USER=1 npm run dev` signs in a fake user and keeps the
// data in localStorage. import.meta.env.DEV is false in a build, so this never ships. It does not test
// firestore.rules or the real saving; see "Develop without Google" in README.md.
const DEV_USER = import.meta.env.DEV && !!import.meta.env.PUBLIC_DEV_USER;
const DEV_KEY = "devUser";
const devListeners = new Set<(user: User | null) => void>();
const devUser = (): User | null => (localStorage.getItem(DEV_KEY) ? ({ uid: "dev-user", email: "dev@example.test" } as User) : null);
const devSet = (on: boolean) => {
  if (on) localStorage.setItem(DEV_KEY, "1");
  else localStorage.removeItem(DEV_KEY);
  devListeners.forEach((cb) => cb(devUser()));
};

function markSignedIn(user: unknown) {
  document.documentElement.classList.toggle("signed-in", !!user);
  try {
    if (user) localStorage.setItem(HINT_KEY, "1");
    else localStorage.removeItem(HINT_KEY);
  } catch {
    // Storage blocked: the header just falls back to Sign in.
  }
}
if (DEV_USER) {
  devListeners.add(markSignedIn);
  markSignedIn(devUser());
} else {
  onAuthStateChanged(auth, markSignedIn);
}

export type { User };

/** Calls cb with the user, or null when signed out. Returns an unsubscribe function. */
export function onUser(cb: (user: User | null) => void): () => void {
  if (DEV_USER) {
    devListeners.add(cb);
    cb(devUser());
    return () => devListeners.delete(cb);
  }
  return onAuthStateChanged(auth, cb);
}

export async function signIn(): Promise<void> {
  if (DEV_USER) return devSet(true);
  await signInWithPopup(auth, new GoogleAuthProvider());
}

export async function signOut(): Promise<void> {
  if (DEV_USER) return devSet(false);
  await fbSignOut(auth);
}

function userDoc(siteId: string) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Not signed in");
  return doc(db, "users", uid, "sites", siteId);
}

/** The signed-in user's data for this site, or null when there is none yet. */
export async function loadUserData<T>(siteId: string): Promise<T | null> {
  if (DEV_USER) {
    const raw = localStorage.getItem(`dev:${siteId}`);
    return raw ? (JSON.parse(raw) as T) : null;
  }
  const snap = await getDoc(userDoc(siteId));
  return snap.exists() ? (snap.data() as T) : null;
}

export async function saveUserData<T extends object>(siteId: string, data: T): Promise<void> {
  if (DEV_USER) return void localStorage.setItem(`dev:${siteId}`, JSON.stringify(data));
  await setDoc(userDoc(siteId), { ...data, updatedAt: serverTimestamp() });
}
