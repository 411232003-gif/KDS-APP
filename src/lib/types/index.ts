import type { Timestamp } from "firebase/firestore";

export type Role = "owner" | "admin" | "moderator" | "member";
export type Mood = "happy" | "excited" | "relaxed" | "tired" | "sad" | "busy" | "available";

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  username: string;
  photoURL: string | null;
  bio: string;
  mood: Mood | null;
  moodVisible: boolean;
  birthday: string | null; // "YYYY-MM-DD" (data lama: "MM-DD")
  theme: "light" | "dark" | "system";
  language: "id" | "en";
  familyIds: string[];
  onboardingComplete: boolean;
  /** Uids yang diblokir agar tidak bisa mengirim chat pribadi ke user ini. */
  blockedUsers?: string[];
  /** Token device FCM untuk push notification latar belakang. */
  fcmTokens?: string[];
  createdAt: Timestamp | null;
}

export interface Family {
  id: string;
  name: string;
  emoji: string;
  photoURL: string | null;
  createdBy: string;
  memberIds: string[];
  createdAt: Timestamp | null;
}

export interface FamilyMember {
  uid: string;
  role: Role;
  displayName: string;
  photoURL: string | null;
  joinedAt: Timestamp | null;
}

export interface Invitation {
  id: string;
  code: string;
  familyId: string;
  createdBy: string;
  createdAt: Timestamp | null;
  expiresAt: Timestamp | null;
  maxUses: number;
  uses: number;
  revoked: boolean;
}

export interface Album {
  id: string;
  familyId: string;
  title: string;
  description: string;
  coverURL: string | null;
  createdBy: string;
  photoCount: number;
  createdAt: Timestamp | null;
}

export interface Photo {
  id: string;
  familyId: string;
  albumId: string;
  url: string;
  thumbUrl: string | null;
  storagePath: string;
  thumbPath: string | null;
  width: number;
  height: number;
  size: number;
  description: string;
  location: string | null;
  takenAt: Timestamp | null;
  favoriteBy: string[];
  reactions: Record<string, string[]>;
  edited: boolean;
  editMeta: Record<string, unknown> | null;
  uploaderId: string;
  uploaderName: string;
  /** "hidden" = hanya terlihat oleh pengunggah; default/undefined = publik. */
  visibility?: "public" | "hidden";
  createdAt: Timestamp | null;
}

export interface PhotoComment {
  id: string;
  photoId: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: Timestamp | null;
}

export type MessageType = "text" | "image" | "voice" | "sticker" | "system";

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderPhoto: string | null;
  type: MessageType;
  text: string;
  mediaURL: string | null;
  mediaDuration: number | null;
  stickerId: string | null;
  replyTo: { id: string; senderName: string; text: string } | null;
  reactions: Record<string, string[]>;
  mentions: string[];
  pinned: boolean;
  editedAt: Timestamp | null;
  readBy: string[];
  createdAt: Timestamp | null;
}

export interface Conversation {
  id: string;
  type: "direct" | "group";
  familyId: string;
  memberIds: string[];
  name: string | null;
  description: string | null;
  photoURL: string | null;
  createdBy: string;
  admins: string[];
  moderators: string[];
  lastMessage: { text: string; senderName: string; type: MessageType } | null;
  lastMessageAt: Timestamp | null;
  lastRead: Record<string, Timestamp>;
  /** Kode undangan grup (dipakai untuk tautan/QR gabung grup). */
  inviteCode?: string | null;
  createdAt: Timestamp | null;
}

export interface GroupInvite {
  id: string;
  code: string;
  conversationId: string;
  familyId: string;
  groupName: string;
  createdBy: string;
  createdAt: Timestamp | null;
}

export interface VoiceRoom {
  id: string;
  familyId: string;
  name: string;
  description: string;
  hostId: string;
  inviteCode?: string;
  video: boolean;
  participantLimit: number;
  active: boolean;
  createdAt: Timestamp | null;
}

export interface FamilyEvent {
  id: string;
  familyId: string;
  title: string;
  description: string;
  date: Timestamp | null;
  location: string | null;
  createdBy: string;
  rsvp: Record<string, "going" | "maybe" | "declined">;
  createdAt: Timestamp | null;
}

export interface AppNotification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  createdAt: Timestamp | null;
}

export interface Sticker {
  id: string;
  category: string;
  emoji?: string;
  url?: string;
  familyId?: string;
  createdBy?: string;
  createdAt?: Timestamp;
}

export const MOODS: { id: Mood; emoji: string; labelId: string; labelEn: string }[] = [
  { id: "happy", emoji: "😊", labelId: "Senang", labelEn: "Happy" },
  { id: "excited", emoji: "🤩", labelId: "Bersemangat", labelEn: "Excited" },
  { id: "relaxed", emoji: "😌", labelId: "Santai", labelEn: "Relaxed" },
  { id: "tired", emoji: "😴", labelId: "Lelah", labelEn: "Tired" },
  { id: "sad", emoji: "😢", labelId: "Sedih", labelEn: "Sad" },
  { id: "busy", emoji: "🏃", labelId: "Sibuk", labelEn: "Busy" },
  { id: "available", emoji: "💬", labelId: "Luang", labelEn: "Available" },
];
