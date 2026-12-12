import { NextResponse } from "next/server";
import { RoomServiceClient } from "livekit-server-sdk";
import { bearerToken, firestoreGet, fsString, verifyFirebaseIdToken } from "@/lib/server/firebase-verify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  const livekitUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL;
  if (!projectId || !apiKey || !apiSecret || !livekitUrl) {
    return NextResponse.json({ error: "LiveKit is not configured" }, { status: 503 });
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

  let room;
  try {
    room = await firestoreGet(projectId, `voiceRooms/${roomId}`, idToken);
  } catch {
    return NextResponse.json({ error: "Room access denied" }, { status: 403 });
  }
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  const fields = room.fields as Record<string, unknown>;
  if (fsString(fields, "hostId") !== user.uid) {
    return NextResponse.json({ error: "Only the room host can delete this room" }, { status: 403 });
  }

  try {
    const serviceUrl = livekitUrl.replace(/^wss:/, "https:").replace(/^ws:/, "http:");
    const service = new RoomServiceClient(serviceUrl, apiKey, apiSecret);
    const existingRooms = await service.listRooms([roomId]);
    if (existingRooms.length) await service.deleteRoom(roomId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not close the LiveKit room" }, { status: 502 });
  }
}
