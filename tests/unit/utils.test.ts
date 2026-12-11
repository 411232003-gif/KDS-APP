import { describe, expect, it } from "vitest";
import { formatBytes, daysUntilBirthday, initials, timeAgo } from "@/lib/utils/format";
import { directConversationId, invitationCode, randomId } from "@/lib/utils/id";
import { validateImageFile, LIMITS, photoStoragePath } from "@/lib/utils/image";

describe("format utils", () => {
  it("formats bytes", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(3 * 1024 * 1024)).toBe("3.0 MB");
  });

  it("initials", () => {
    expect(initials("Anas Fauzi")).toBe("AF");
    expect(initials("budi")).toBe("B");
    expect(initials("")).toBe("?");
  });

  it("daysUntilBirthday wraps year", () => {
    const now = new Date(2026, 11, 10); // Dec 10
    expect(daysUntilBirthday(12, 10, now)).toBe(0);
    expect(daysUntilBirthday(12, 25, now)).toBe(15);
    expect(daysUntilBirthday(1, 5, now)).toBe(26);
  });

  it("timeAgo just now", () => {
    expect(timeAgo(new Date(), "id-ID")).toBe("baru saja");
  });
});

describe("id utils", () => {
  it("invitation code shape", () => {
    expect(invitationCode()).toMatch(/^FAM-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  });
  it("direct conversation id is symmetric", () => {
    expect(directConversationId("a", "b")).toBe(directConversationId("b", "a"));
    expect(directConversationId("u1", "u2")).toBe("dm_u1_u2");
  });
  it("randomId length + alphabet", () => {
    const id = randomId(16);
    expect(id).toHaveLength(16);
    expect(id).toMatch(/^[a-zA-Z0-9]+$/);
  });
  it("storage path layout", () => {
    expect(photoStoragePath("fam1", "u1", "img9")).toBe("fam1/u1/img9.webp");
  });
});

describe("image validation", () => {
  const mk = (type: string, size = 100) => new File([new Uint8Array(size)], "x", { type });
  it("accepts jpeg/png/webp/gif", () => {
    for (const ty of ["image/jpeg", "image/png", "image/webp", "image/gif"]) {
      expect(validateImageFile(mk(ty))).toBeNull();
    }
  });
  it("rejects other types", () => {
    expect(validateImageFile(mk("application/pdf"))).toBeTruthy();
    expect(validateImageFile(mk("video/mp4"))).toBeTruthy();
  });
  it("rejects oversize", () => {
    expect(validateImageFile(mk("image/png", LIMITS.photo + 1))).toBeTruthy();
    expect(validateImageFile(mk("image/png", LIMITS.photo - 1))).toBeNull();
  });
});
