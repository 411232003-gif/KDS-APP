import { describe, expect, it } from "vitest";
import { envStatus, isFirebaseConfigured, missingFirebaseVars } from "@/lib/env";

describe("env validation", () => {
  it("reports missing firebase vars without crashing", () => {
    const missing = missingFirebaseVars();
    expect(Array.isArray(missing)).toBe(true);
    // in test env nothing is configured → all required vars missing
    expect(missing.length).toBeGreaterThan(0);
    expect(isFirebaseConfigured()).toBe(false);
  });
  it("envStatus covers all integrations", () => {
    const s = envStatus();
    for (const k of ["firebase", "firebaseRtdb", "supabase", "supabaseService", "livekit", "gemini"]) {
      expect(s).toHaveProperty(k);
      expect(s[k as keyof typeof s].ok).toBe(false);
    }
  });
});
