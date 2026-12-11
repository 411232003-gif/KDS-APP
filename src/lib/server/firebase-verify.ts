/**
 * Server-side Firebase ID-token verification without firebase-admin.
 * Verifies RS256 signature against Google's Secure Token x509 certs,
 * plus issuer/audience/expiry claims. Also provides a tiny Firestore
 * REST client (requests are authenticated with the USER'S token, so
 * deployed security rules still enforce access).
 */
import crypto from "node:crypto";

const CERTS_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let certCache: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getCerts(): Promise<Record<string, string>> {
  if (certCache && certCache.expiresAt > Date.now()) return certCache.certs;
  const res = await fetch(CERTS_URL, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch Google public certs");
  const maxAge = /max-age=(\d+)/.exec(res.headers.get("cache-control") ?? "");
  certCache = {
    certs: await res.json(),
    expiresAt: Date.now() + (maxAge ? parseInt(maxAge[1], 10) : 3600) * 1000,
  };
  return certCache.certs;
}

function b64url(input: string): Buffer {
  return Buffer.from(input.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

export interface VerifiedUser {
  uid: string;
  email?: string;
}

export async function verifyFirebaseIdToken(idToken: string, projectId: string): Promise<VerifiedUser> {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("Malformed token");
  const header = JSON.parse(b64url(parts[0]).toString("utf8"));
  const payload = JSON.parse(b64url(parts[1]).toString("utf8"));
  if (header.alg !== "RS256" || !header.kid) throw new Error("Bad header");
  const certs = await getCerts();
  const cert = certs[header.kid];
  if (!cert) throw new Error("Unknown key id");
  const ok = crypto
    .createVerify("RSA-SHA256")
    .update(`${parts[0]}.${parts[1]}`)
    .verify(cert, b64url(parts[2]));
  if (!ok) throw new Error("Invalid signature");
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp <= now) throw new Error("Token expired");
  if (payload.aud !== projectId) throw new Error("Bad audience");
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) throw new Error("Bad issuer");
  if (!payload.sub) throw new Error("Missing subject");
  return { uid: payload.sub as string, email: payload.email as string | undefined };
}

/** Extract bearer token from a Request's Authorization header. */
export function bearerToken(req: Request): string | null {
  const h = req.headers.get("authorization") ?? "";
  return h.startsWith("Bearer ") ? h.slice(7) : null;
}

/** Firestore REST helper — runs under the end-user's idToken so security rules apply. */
export async function firestoreGet(
  projectId: string,
  docPath: string,
  idToken: string
): Promise<Record<string, unknown> | null> {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${docPath}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${idToken}` }, cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Firestore ${res.status}`);
  return res.json();
}

/** Field readers for Firestore REST value encoding. */
export function fsString(fields: Record<string, unknown>, key: string): string | null {
  const v = fields?.[key] as Record<string, unknown> | undefined;
  return (v?.stringValue as string) ?? null;
}
