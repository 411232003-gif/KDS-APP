import { describe, expect, it } from "vitest";
import {
  albumSchema, eventSchema, familySchema, groupSchema, loginSchema,
  registerSchema, usernameSchema, voiceRoomSchema,
} from "@/lib/validations";

describe("auth schemas", () => {
  it("login requires valid email", () => {
    expect(loginSchema.safeParse({ email: "bad", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
  it("register enforces matching passwords and length", () => {
    expect(
      registerSchema.safeParse({ displayName: "An", email: "a@b.co", password: "12345678", confirmPassword: "12345678" }).success
    ).toBe(true);
    expect(
      registerSchema.safeParse({ displayName: "An", email: "a@b.co", password: "12345678", confirmPassword: "nope" }).success
    ).toBe(false);
    expect(
      registerSchema.safeParse({ displayName: "An", email: "a@b.co", password: "short", confirmPassword: "short" }).success
    ).toBe(false);
  });
});

describe("username", () => {
  it("accepts lowercase slug", () => {
    expect(usernameSchema.safeParse("anas.fauzi_9").success).toBe(true);
  });
  it("rejects uppercase / spaces / short", () => {
    expect(usernameSchema.safeParse("Anas").success).toBe(false);
    expect(usernameSchema.safeParse("a b").success).toBe(false);
    expect(usernameSchema.safeParse("ab").success).toBe(false);
  });
});

describe("feature schemas", () => {
  it("family", () => {
    expect(familySchema.safeParse({ name: "Keluarga", emoji: "🏠" }).success).toBe(true);
    expect(familySchema.safeParse({ name: "x" }).success).toBe(false);
  });
  it("album", () => {
    expect(albumSchema.safeParse({ title: "Liburan" }).success).toBe(true);
    expect(albumSchema.safeParse({ title: "" }).success).toBe(false);
  });
  it("group requires members", () => {
    expect(groupSchema.safeParse({ name: "Geng", memberIds: [] }).success).toBe(false);
    expect(groupSchema.safeParse({ name: "Geng", memberIds: ["u1"] }).success).toBe(true);
  });
  it("voice room limits", () => {
    expect(voiceRoomSchema.safeParse({ name: "Ngobrol", participantLimit: 10, video: false }).success).toBe(true);
    expect(voiceRoomSchema.safeParse({ name: "Ngobrol", participantLimit: 999, video: false }).success).toBe(false);
  });
  it("event requires date", () => {
    expect(eventSchema.safeParse({ title: "Piknik", date: "" }).success).toBe(false);
    expect(eventSchema.safeParse({ title: "Piknik", date: "2026-01-01" }).success).toBe(true);
  });
});
