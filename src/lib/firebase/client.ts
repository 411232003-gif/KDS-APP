"use client";

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getDatabase, type Database } from "firebase/database";
import { env, isFirebaseConfigured, isRtdbConfigured } from "@/lib/env";

export interface FirebaseServices {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  rtdb: Database | null;
}

let cached: FirebaseServices | null = null;

/**
 * Lazily initialised Firebase client bundle.
 * Returns null when env vars are missing so callers can show a
 * setup banner instead of crashing.
 */
export function getFirebase(): FirebaseServices | null {
  if (!isFirebaseConfigured()) return null;
  if (cached) return cached;
  const app = getApps().length ? getApps()[0] : initializeApp(env.firebase);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const rtdb = isRtdbConfigured() ? getDatabase(app) : null;
  cached = { app, auth, db, rtdb };
  return cached;
}

export function getDb(): Firestore | null {
  return getFirebase()?.db ?? null;
}

export function getAuthClient(): Auth | null {
  return getFirebase()?.auth ?? null;
}
