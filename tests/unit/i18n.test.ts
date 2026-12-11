import { describe, expect, it } from "vitest";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { FRAMES } from "@/features/editor/frames";
import { MOODS } from "@/lib/types";

describe("i18n dictionaries", () => {
  it("id and en have identical keys", () => {
    const idKeys = Object.keys(dictionaries.id).sort();
    const enKeys = Object.keys(dictionaries.en).sort();
    expect(enKeys).toEqual(idKeys);
  });
  it("no empty translations", () => {
    for (const [k, v] of Object.entries(dictionaries.id)) expect(v, k).toBeTruthy();
    for (const [k, v] of Object.entries(dictionaries.en)) expect(v, k).toBeTruthy();
  });
});

describe("design assets", () => {
  it("has frame templates with unique ids", () => {
    expect(FRAMES.length).toBeGreaterThanOrEqual(5);
    expect(new Set(FRAMES.map((f) => f.id)).size).toBe(FRAMES.length);
  });
  it("has all required moods", () => {
    const ids = MOODS.map((m) => m.id);
    for (const m of ["happy", "excited", "relaxed", "tired", "sad", "busy", "available"]) {
      expect(ids).toContain(m);
    }
  });
});
