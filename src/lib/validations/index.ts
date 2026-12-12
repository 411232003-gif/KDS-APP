import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().min(1, "Email wajib diisi").email("Email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
});

export const registerSchema = z
  .object({
    displayName: z.string().min(2, "Minimal 2 karakter").max(50),
    email: z.string().min(1).email("Email tidak valid"),
    password: z.string().min(8, "Minimal 8 karakter"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Kata sandi tidak sama",
    path: ["confirmPassword"],
  });

export const forgotSchema = z.object({
  email: z.string().min(1).email("Email tidak valid"),
});

export const usernameSchema = z
  .string()
  .min(3, "Minimal 3 karakter")
  .max(20, "Maksimal 20 karakter")
  .regex(/^[a-z0-9_.]+$/, "Hanya huruf kecil, angka, titik, dan garis bawah");

export const profileSchema = z.object({
  displayName: z.string().min(2).max(50),
  username: usernameSchema,
  bio: z.string().max(200).optional().or(z.literal("")),
  birthday: z.string().regex(/^(\d{4}-)?\d{2}-\d{2}$/).optional().or(z.literal("")),
});

export const familySchema = z.object({
  name: z.string().min(2, "Minimal 2 karakter").max(60),
  emoji: z.string().max(8).optional().or(z.literal("")),
});

export const albumSchema = z.object({
  title: z.string().min(1, "Judul wajib diisi").max(80),
  description: z.string().max(300).optional().or(z.literal("")),
});

export const messageSchema = z.object({
  text: z.string().min(1).max(4000),
});

export const groupSchema = z.object({
  name: z.string().min(2).max(60),
  description: z.string().max(300).optional().or(z.literal("")),
  memberIds: z.array(z.string()).min(1, "Pilih minimal 1 anggota"),
});

export const voiceRoomSchema = z.object({
  name: z.string().min(2).max(60),
  description: z.string().max(200).optional().or(z.literal("")),
  participantLimit: z.number().min(2).max(50),
  video: z.boolean(),
});

export const eventSchema = z.object({
  title: z.string().min(2).max(80),
  description: z.string().max(500).optional().or(z.literal("")),
  date: z.string().min(1, "Tanggal wajib diisi"),
  location: z.string().max(120).optional().or(z.literal("")),
});

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, "Kata sandi saat ini wajib diisi"),
    next: z.string().min(8, "Minimal 8 karakter"),
    confirm: z.string(),
  })
  .refine((d) => d.next === d.confirm, { message: "Kata sandi tidak sama", path: ["confirm"] });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type FamilyInput = z.infer<typeof familySchema>;
export type AlbumInput = z.infer<typeof albumSchema>;
export type GroupInput = z.infer<typeof groupSchema>;
export type VoiceRoomInput = z.infer<typeof voiceRoomSchema>;
export type EventInput = z.infer<typeof eventSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
