import { describe, expect, it } from "vitest";
import {
  VERDICTS,
  matchConfidence,
  matchMethod,
  needsAttention,
  showsDifferences,
  tone,
  verdict,
} from "./verdict";

describe("verdict", () => {
  it("falls back to UNKNOWN_ASSET for unknown or missing status", () => {
    expect(verdict("SOMETHING_NEW")).toBe(VERDICTS.UNKNOWN_ASSET);
    expect(verdict(undefined)).toBe(VERDICTS.UNKNOWN_ASSET);
  });

  it("uses owner wording by default and third-party wording otherwise", () => {
    expect(verdict("VERIFIED_AUTHENTIC").headline).toBe("This is your original");
    expect(verdict("VERIFIED_AUTHENTIC", { ownsOriginal: false }).headline).toBe(
      "An exact match is found",
    );
  });

  it("keeps the owner wording when a verdict has no third-party variant", () => {
    expect(verdict("RESAVED_COPY", { ownsOriginal: false })).toBe(VERDICTS.RESAVED_COPY);
  });

  it("gives every verdict a label, headline, icon and known tone", () => {
    for (const v of Object.values(VERDICTS)) {
      expect(v.label && v.headline && v.explanation && v.Icon).toBeTruthy();
      expect(tone(v.tone).pill).toBeTruthy();
    }
  });
});

describe("tone", () => {
  it("defaults to neutral", () => {
    expect(tone("nope")).toBe(tone("neutral"));
  });
});

describe("status helpers", () => {
  it("flags only the verdicts that need action", () => {
    expect(needsAttention("TAMPERED_MANIPULATED")).toBe(true);
    expect(needsAttention("AMBIGUOUS_MATCH")).toBe(true);
    expect(needsAttention("VERIFIED_AUTHENTIC")).toBe(false);
  });

  it("shows differences only against a different original", () => {
    expect(showsDifferences("TAMPERED_MANIPULATED")).toBe(true);
    expect(showsDifferences("EARLIER_ORIGINAL_EXISTS")).toBe(true);
    expect(showsDifferences("RESAVED_COPY")).toBe(false);
    expect(verdict("CROPPED_COPY").headline).toBe("This might be cropped");
    expect(needsAttention("CROPPED_COPY")).toBe(true);
  });
});

describe("match details", () => {
  it("describes known match methods and ignores unknown ones", () => {
    expect(matchMethod({ match_method: "sha256_exact" })).toMatch(/SHA-256/);
    expect(matchMethod({ match_method: "other" })).toBeNull();
    expect(matchMethod(null)).toBeNull();
  });

  it("returns confidence only when ORB decided the match", () => {
    expect(matchConfidence(null)).toBeNull();
    expect(matchConfidence({})).toBeNull();
    expect(
      matchConfidence({ orb_inliers: 50, orb_inlier_ratio: 0.9, orb_good_matches: 55, phash_distance: 3 }),
    ).toEqual({ inliers: 50, ratio: 0.9, goodMatches: 55, phashDistance: 3 });
  });
});
