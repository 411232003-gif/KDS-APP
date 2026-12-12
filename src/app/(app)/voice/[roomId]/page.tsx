"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { LiveKitRoom, RoomAudioRenderer, useParticipants, useLocalParticipant, useTracks, isTrackReference, useConnectionState } from "@livekit/components-react";
import { Track, ConnectionState } from "livekit-client";
import { getFirebase } from "@/lib/firebase/client";
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { paths } from "@/lib/services/paths";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "@/features/family/family-context";
import { useDoc } from "@/lib/hooks/data";
import { env, isLivekitConfigured } from "@/lib/env";
import { Avatar } from "@/components/ui/avatar";
import { SetupBanner } from "@/components/ui/setup-banner";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils/cn";
import {
  ArrowLeft, Copy, Mic, MicOff, MonitorUp, PhoneOff, QrCode, Trash2, Video, VideoOff, Camera,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import QRCode from "react-qr-code";
import { invitationCode } from "@/lib/utils/id";
import type { VoiceRoom as VRoom } from "@/lib/types";
import "@livekit/components-styles";

function ParticipantBubble({ identity, name }: { identity: string; name: string }) {
  const { members } = useFamily();
  const participants = useParticipants();
  const p = participants.find((x) => x.identity === identity);
  const m = members.find((x) => x.uid === identity);
  const speaking = p?.isSpeaking ?? false;
  const muted = !(p?.isMicrophoneEnabled ?? false);
  const camTrack = p?.getTrackPublication(Track.Source.Camera);
  const camOn = camTrack && !camTrack.isMuted;
  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className={cn(
          "relative rounded-full p-1 transition-all duration-300",
          speaking && "shadow-glow bg-gradient-to-br from-fam-pink to-fam-purple"
        )}
      >
        {camOn && camTrack?.track ? (
          <video
            ref={(el) => {
              if (el && camTrack.track) camTrack.track.attach(el);
            }}
            autoPlay
            playsInline
            muted
            className="h-24 w-24 rounded-full object-cover md:h-28 md:w-28"
          />
        ) : (
          <Avatar src={m?.photoURL} name={m?.displayName ?? name} size={96} className="md:scale-110" />
        )}
        {muted && (
          <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-red-400 text-white shadow">
            <MicOff className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <span className="max-w-[110px] truncate text-sm font-extrabold text-white drop-shadow">
          {m?.displayName ?? name}
        </span>
        {speaking && (
          <span className="voice-wave text-fam-softpink">
            <span /><span /><span /><span />
          </span>
        )}
      </div>
    </div>
  );
}

function RoomControls({ video }: { video: boolean }) {
  const { localParticipant } = useLocalParticipant();
  const router = useRouter();
  const { t } = useI18n();
  const micOn = localParticipant.isMicrophoneEnabled;
  const camOn = localParticipant.isCameraEnabled;
  const screenOn = localParticipant.isScreenShareEnabled;

  const toggleMic = async () => {
    try {
      await localParticipant.setMicrophoneEnabled(!micOn);
    } catch {}
  };
  const toggleCam = async () => {
    try {
      await localParticipant.setCameraEnabled(!camOn);
    } catch {}
  };
  const toggleScreen = async () => {
    try {
      await localParticipant.setScreenShareEnabled(!screenOn);
    } catch {}
  };
  const flipCamera = async () => {
    try {
      const pub = localParticipant.getTrackPublication(Track.Source.Camera);
      const track = pub?.track;
      if (track && "restartTrack" in track) {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cams = devices.filter((d) => d.kind === "videoinput");
        if (cams.length > 1) {
          const cur = cams.findIndex((c) => c.label === pub?.trackName || track.mediaStreamTrack.label === c.label);
          const next = cams[(cur + 1) % cams.length];
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await (track as any).restartTrack({ deviceId: next.deviceId });
        }
      }
    } catch {}
  };
  const leave = async () => {
    router.push("/voice");
  };

  return (
    <div className="fixed inset-x-0 bottom-8 z-20 flex items-center justify-center gap-3 px-4">
      <button
        onClick={toggleMic}
        aria-label={micOn ? t("voice.mute") : t("voice.unmute")}
        className={cn(
          "flex h-14 w-14 items-center justify-center rounded-full shadow-puffy transition-all active:scale-90",
          micOn ? "glass text-foreground" : "bg-red-400 text-white"
        )}
      >
        {micOn ? <Mic className="h-6 w-6" /> : <MicOff className="h-6 w-6" />}
      </button>
      {video && (
        <>
          <button
            onClick={toggleCam}
            aria-label={camOn ? t("voice.disableVideo") : t("voice.enableVideo")}
            className={cn(
              "flex h-14 w-14 items-center justify-center rounded-full shadow-puffy transition-all active:scale-90",
              camOn ? "glass text-foreground" : "glass text-muted-foreground"
            )}
          >
            {camOn ? <Video className="h-6 w-6" /> : <VideoOff className="h-6 w-6" />}
          </button>
          {camOn && (
            <button onClick={flipCamera} aria-label="Flip camera" className="glass flex h-14 w-14 items-center justify-center rounded-full text-foreground shadow-puffy">
              <Camera className="h-6 w-6" />
            </button>
          )}
        </>
      )}
      <button onClick={toggleScreen} aria-label={t("voice.shareScreen")} className="glass hidden h-14 w-14 items-center justify-center rounded-full text-foreground shadow-puffy md:flex">
        <MonitorUp className="h-6 w-6" />
      </button>
      <button
        onClick={leave}
        aria-label={t("voice.leave")}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-rose-400 to-red-500 text-white shadow-puffy transition-all active:scale-90"
      >
        <PhoneOff className="h-6 w-6" />
      </button>
    </div>
  );
}

function RoomStage({ video }: { video: boolean }) {
  const participants = useParticipants();
  const { t } = useI18n();
  const screenTracks = useTracks([Track.Source.ScreenShare]);
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center pb-32">
      {screenTracks.filter(isTrackReference).map((tr) => (
        <div key={tr.participant.identity + "-screen"} className="mb-6 w-full max-w-3xl px-4">
          <video
            ref={(el) => {
              if (el) tr.publication.track?.attach(el);
            }}
            autoPlay
            playsInline
            className="w-full rounded-3xl shadow-puffy"
          />
        </div>
      ))}
      <div className="flex max-w-3xl flex-wrap items-center justify-center gap-x-8 gap-y-6 px-4">
        {participants.map((p) => (
          <ParticipantBubble key={p.identity} identity={p.identity} name={p.name || p.identity} />
        ))}
        {participants.length === 0 && (
          <p className="text-sm font-bold text-white/70">{t("common.loading")}</p>
        )}
      </div>
      <RoomControls video={video} />
      <RoomAudioRenderer />
    </div>
  );
}

export default function VoiceRoomPage() {
  return (
    <Suspense fallback={<div className="flex min-h-dvh items-center justify-center font-bold">Memuat ruang…</div>}>
      <RoomAccessGate />
    </Suspense>
  );
}

function RoomAccessGate() {
  const { roomId } = useParams<{ roomId: string }>();
  const params = useSearchParams();
  const { firebaseUser } = useAuth();
  const { t } = useI18n();
  const [ready, setReady] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseUser) return;
    let cancelled = false;
    (async () => {
      const inviteCode = params.get("invite");
      if (inviteCode) {
        const fb = getFirebase();
        if (!fb) throw new Error("Firebase tidak tersedia");
        const memberRef = doc(fb.db, paths.voiceRoom(roomId), "members", firebaseUser.uid);
        const member = await getDoc(memberRef);
        if (!member.exists()) {
          await setDoc(memberRef, { inviteCode, joinedAt: serverTimestamp() });
        }
      }
      if (!cancelled) setReady(true);
    })().catch(() => {
      if (!cancelled) {
        setAccessError("Tautan undangan ruang tidak valid atau sudah tidak berlaku.");
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [firebaseUser, params, roomId]);

  if (!ready) {
    return <div className="flex min-h-dvh items-center justify-center font-bold">{t("common.loading")}</div>;
  }
  if (accessError) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <div className="card-3d max-w-sm p-6 text-center">
          <p className="font-extrabold">{accessError}</p>
          <button onClick={() => window.location.assign("/voice")} className="mt-4 font-bold text-fam-purple">
            Kembali ke ruang suara
          </button>
        </div>
      </div>
    );
  }
  return <VoiceRoomContent roomId={roomId} />;
}

function VoiceRoomContent({ roomId }: { roomId: string }) {
  const { firebaseUser } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { data: room } = useDoc<VRoom>(paths.voiceRoom(roomId));
  const [connState, setConnState] = useState<ConnectionState>(ConnectionState.Disconnected);
  const [shareOpen, setShareOpen] = useState(false);
  const { confirm, dialog: confirmDialog } = useConfirm();
  const [shareCode, setShareCode] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const roomLink = shareCode
    ? `${env.appUrl}/voice/${roomId}?invite=${encodeURIComponent(shareCode)}`
    : "";

  const openShare = async () => {
    if (!room) return;
    const code = room.inviteCode ?? invitationCode("ROOM");
    if (!room.inviteCode) {
      const fb = getFirebase();
      if (!fb) return;
      try {
        await updateDoc(doc(fb.db, paths.voiceRoom(roomId)), { inviteCode: code });
      } catch (e) {
        setError((e as Error).message);
        return;
      }
    }
    setShareCode(code);
    setShareOpen(true);
  };

  const deleteRoom = async () => {
    if (!firebaseUser || !room) return;
    if (!(await confirm({ title: t("voice.delete"), message: t("voice.deleteConfirm"), danger: true }))) return;
    setDeleting(true);
    try {
      const idToken = await firebaseUser.getIdToken();
      const res = await fetch("/api/livekit/delete-room", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ roomId }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Could not delete room");
      const fb = getFirebase();
      if (fb) await deleteDoc(doc(fb.db, paths.voiceRoom(roomId)));
      router.replace("/voice");
    } catch (e) {
      setError((e as Error).message);
      setDeleting(false);
    }
  };

  useEffect(() => {
    if (!firebaseUser || !isLivekitConfigured()) return;
    (async () => {
      try {
        const idToken = await firebaseUser.getIdToken();
        const res = await fetch("/api/livekit/token", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
          body: JSON.stringify({ roomId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "token failed");
        setToken(data.token);
      } catch (e) {
        setError((e as Error).message);
      }
    })();
  }, [firebaseUser, roomId]);

  if (!isLivekitConfigured()) {
    return (
      <div className="mx-auto max-w-lg p-6 pt-16">
        <SetupBanner
          title={t("voice.setup")}
          missing={["NEXT_PUBLIC_LIVEKIT_URL", "LIVEKIT_API_KEY", "LIVEKIT_API_SECRET"]}
        />
      </div>
    );
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-gradient-to-br from-fam-purple via-[#9a7fd0] to-[#6d5599]">
      <div className="blob left-[10%] top-[15%] h-40 w-40 animate-float bg-white/15" />
      <div className="blob bottom-[20%] right-[8%] h-56 w-56 animate-float-slow bg-fam-pink/25" />
      <header className="glass absolute inset-x-0 top-0 z-20 flex items-center gap-3 border-0 bg-white/10 px-4 py-3 pt-safe text-white">
        <button onClick={() => router.push("/voice")} className="rounded-full bg-white/15 p-2">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-extrabold">{room?.name ?? "…"}</p>
          <p className="text-xs font-bold text-white/70">
            {connState === ConnectionState.Connecting ? t("common.loading") : room?.description ?? "…"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={openShare}
            aria-label={t("voice.share")}
            title={t("voice.share")}
            className="rounded-full bg-white/15 p-2"
          >
            <QrCode className="h-5 w-5" />
          </button>
          {room?.hostId === firebaseUser?.uid && (
            <button
              onClick={deleteRoom}
              disabled={deleting}
              aria-label={t("voice.delete")}
              title={t("voice.delete")}
              className="rounded-full bg-white/15 p-2 text-rose-100 disabled:opacity-50"
            >
              <Trash2 className="h-5 w-5" />
            </button>
          )}
        </div>
      </header>

      <Modal open={shareOpen} onClose={() => setShareOpen(false)} title={t("voice.share")}>
        <div className="flex flex-col items-center gap-3">
          <div className="rounded-2xl bg-white p-3 shadow-puffy-sm">
            <QRCode value={roomLink} size={180} />
          </div>
          <p className="w-full truncate rounded-xl bg-muted px-3 py-2 text-center text-xs font-bold" title={roomLink}>
            {roomLink}
          </p>
          <Button variant="soft" className="w-full" onClick={() => navigator.clipboard?.writeText(roomLink)}>
            <Copy className="h-4 w-4" /> {t("chat.copyLink")}
          </Button>
          <p className="text-center text-[11px] text-muted-foreground">{t("voice.shareHint")}</p>
        </div>
      </Modal>

      {confirmDialog}

      {error ? (
        <div className="flex min-h-dvh items-center justify-center p-6">
          <div className="card-3d max-w-sm p-6 text-center">
            <img src="/cats/cat-gray.png" alt="" className="h-14 w-14 object-contain" />
            <p className="mt-2 text-sm font-bold">{error}</p>
          </div>
        </div>
      ) : token ? (
        <LiveKitRoom
          serverUrl={env.livekitUrl}
          token={token}
          connect
          audio={{ echoCancellation: true, noiseSuppression: true }}
          video={room?.video ? { facingMode: "user" } : false}
          onConnected={() => setConnState(ConnectionState.Connected)}
          onDisconnected={() => router.push("/voice")}
          onError={(e: Error) => setError(e.message)}
          options={{ adaptiveStream: true, dynacast: true }}
        >
          <ConnStateWatcher onState={setConnState} />
          <RoomStage video={room?.video ?? false} />
        </LiveKitRoom>
      ) : (
        <div className="flex min-h-dvh items-center justify-center">
          <p className="animate-pulse font-bold text-white/80">{t("common.loading")}</p>
        </div>
      )}
    </div>
  );
}

function ConnStateWatcher({ onState }: { onState: (s: ConnectionState) => void }) {
  const state = useConnectionState();
  const ref = useRef(onState);
  ref.current = onState;
  useEffect(() => {
    ref.current(state);
  }, [state]);
  return null;
}
