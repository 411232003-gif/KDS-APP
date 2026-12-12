/**
 * FCM push sending via the HTTP v1 API — no firebase-admin needed.
 * Signs a service-account JWT, exchanges it for an OAuth2 access token,
 * then calls /v1/projects/{id}/messages:send per device token.
 *
 * Required env (from a Firebase service-account JSON):
 *   FIREBASE_CLIENT_EMAIL   — client_email
 *   FIREBASE_PRIVATE_KEY    — private_key (newlines may be escaped as \n)
 * or a single FIREBASE_SERVICE_ACCOUNT env containing the whole JSON.
 */
import crypto from "node:crypto";

interface ServiceAccount { email: string; key: string; projectId: string }

function serviceAccount(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (raw) {
    try {
      const j = JSON.parse(raw);
      if (j.client_email && j.private_key) {
        return {
          email: j.client_email,
          key: j.private_key,
          projectId: j.project_id ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
        };
      }
    } catch {}
  }
  const email = process.env.FIREBASE_CLIENT_EMAIL;
  const key = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "";
  if (email && key && projectId) return { email, key, projectId };
  return null;
}

export function isFcmConfigured(): boolean {
  return serviceAccount() !== null;
}

let tokenCache: { token: string; expiresAt: number } | null = null;

async function accessToken(sa: ServiceAccount): Promise<string> {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 60_000) return tokenCache.token;
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: sa.email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const sig = crypto.sign("RSA-SHA256", Buffer.from(unsigned), sa.key).toString("base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=${encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer")}&assertion=${unsigned}.${sig}`,
    cache: "no-store",
  });
  const data = await res.json();
  if (!data.access_token) throw new Error(`OAuth2 failed: ${data.error_description ?? res.status}`);
  tokenCache = { token: data.access_token, expiresAt: Date.now() + (data.expires_in ?? 3500) * 1000 };
  return data.access_token;
}

export interface PushPayload { title: string; body: string; link?: string }

/**
 * Send a webpush to each FCM token. Returns tokens FCM rejected as
 * unregistered so the caller can clean them up if desired.
 */
export async function sendFcmPush(tokens: string[], payload: PushPayload): Promise<string[]> {
  const sa = serviceAccount();
  if (!sa || tokens.length === 0) return [];
  const auth = await accessToken(sa);
  const bad: string[] = [];
  await Promise.all(
    tokens.map(async (token) => {
      const res = await fetch(
        `https://fcm.googleapis.com/v1/projects/${sa.projectId}/messages:send`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth}` },
          body: JSON.stringify({
            message: {
              token,
              data: { title: payload.title, body: payload.body, link: payload.link ?? "/notifications" },
              webpush: {
                notification: {
                  title: payload.title,
                  body: payload.body,
                  icon: "/icons/icon-192.png",
                  badge: "/icons/icon-badge.png",
                },
                fcmOptions: { link: payload.link ?? "/notifications" },
              },
            },
          }),
          cache: "no-store",
        }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const code = err?.error?.details?.[0]?.errorCode ?? err?.error?.status ?? "";
        if (code === "UNREGISTERED" || code === "INVALID_ARGUMENT") bad.push(token);
      }
    })
  );
  return bad;
}
