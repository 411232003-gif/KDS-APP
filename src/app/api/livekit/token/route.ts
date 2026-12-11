import { NextResponse } from "next/server";
import { AccessToken } from "livekit-server-sdk";
import { bearerToken, firestoreGet, fsString, verifyFirebaseIdToken } from "@/lib/server/firebase-verify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/livekit/token
 * Body: { roomId: string }
 * Verifies the Firebase ID token, checks the caller is a member of the
 * room's family space (via Firestore REST under the user's own token so
 * deployed security rules apply), then mints a LiveKit access token.
 * LIVEKIT_API_KEY / LIVEKIT_API_SECRET never leave the server.
 */
export async function POST(req: Request) {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  if (!apiKey || !apiSecret) {
    return NextResponse.json({ error: "LIVEKIT_API_KEY / LIVEKIT_API_SECRET not configured" }, { status: 503 });
  }
  if (!projectId) {
    return NextResponse.json({ error: "Firebase not configured" }, { status: 503 });
  }

  const idToken = bearerToken(req);
  if (!idToken) return NextResponse.json({ error: "Missing bearer token" }, { status: 401 });

  let user;
  try {
    user = await verifyFirebaseIdToken(idToken, projectId);
  } catch {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const { roomId } = (await req.json().catch(() => ({}))) as { roomId?: string };
  if (!roomId || !/^[\w-]{4,64}$/.test(roomId)) {
    return NextResponse.json({ error: "Bad roomId" }, { status: 400 });
  }

  // Fetch the room under the user's token — rules allow family members only.
  let room;
  try {
    room = await firestoreGet(projectId, `voiceRooms/${roomId}`, idToken);
  } catch {
    return NextResponse.json({ error: "Room access denied" }, { status: 403 });
  }
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  const fields = room.fields as Record<string, unknown>;
  const familyId = fsString(fields, "familyId");
  const roomName = fsString(fields, "name") ?? roomId;
  if (!familyId) return NextResponse.json({ error: "Bad room" }, { status: 400 });

  // Membership check — member doc readable only by family members per rules.
  try {
    const member = await firestoreGet(projectId, `families/${familyId}/members/${user.uid}`, idToken);
    if (!member) return NextResponse.json({ error: "Not a family member" }, { status: 403 });
  } catch {
    return NextResponse.json({ error: "Not a family member" }, { status: 403 });
  }

  const at = new AccessToken(apiKey, apiSecret, {
    identity: user.uid,
    name: user.email ?? user.uid,
    ttl: "2h",
  });
  at.addGrant({
    room: roomId,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
    roomAdmin: false,
  });
  const token = await at.toJwt();
  return NextResponse.json({ token, roomName });
}
