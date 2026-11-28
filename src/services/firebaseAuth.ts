import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from "firebase/auth";
import firebaseConfig from "../../firebase-applet-config.json";

// Initialize Firebase App singleton
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

// In-memory token cache ONLY — NEVER save to localStorage or sessionStorage per security guidelines
let inMemoryAccessToken: string | null = null;
let tokenExpiresAt: number | null = null;

// Drive scopes required
const DRIVE_SCOPES = [
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/drive",
];

export function getStoredAccessToken(): string | null {
  if (tokenExpiresAt && Date.now() > tokenExpiresAt) {
    inMemoryAccessToken = null;
    tokenExpiresAt = null;
  }
  return inMemoryAccessToken;
}

export function setStoredAccessToken(token: string | null, expiresInSeconds: number = 3600) {
  inMemoryAccessToken = token;
  tokenExpiresAt = token ? Date.now() + expiresInSeconds * 1000 : null;
}

export async function signInWithGoogleDrive(): Promise<{ user: User; token: string }> {
  const provider = new GoogleAuthProvider();
  DRIVE_SCOPES.forEach((scope) => provider.addScope(scope));
  provider.setCustomParameters({
    prompt: "consent",
    access_type: "offline",
  });

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const token = credential?.accessToken;

  if (!token) {
    throw new Error("Unable to obtain Google Drive access token from authentication flow.");
  }

  setStoredAccessToken(token, 3600);
  return { user: result.user, token };
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
  setStoredAccessToken(null);
}

export function subscribeToAuth(
  callback: (user: User | null, token: string | null) => void
): () => void {
  return onAuthStateChanged(auth, (user) => {
    callback(user, inMemoryAccessToken);
  });
}
