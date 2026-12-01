import { describe, expect, it } from "vitest";
import { INKS, divergenceOffset, formatProbability, inkFor } from "./inks";

describe("inkFor", () => {
  it("maps the old neon colours onto the new inks", () => {
    expect(inkFor("#00F5FF")).toBe(INKS.cyan);
    expect(inkFor("#ff2e97")).toBe(INKS.red);
    expect(inkFor("#FFD700")).toBe(INKS.ochre);
  });

  it("keeps colours that are already inks, and falls back to ink when missing", () => {
    expect(inkFor(INKS.red)).toBe(INKS.red);
    expect(inkFor(null)).toBe(INKS.ink);
    expect(inkFor(undefined)).toBe(INKS.ink);
  });
});

describe("divergenceOffset", () => {
  it("is in register at 100% and furthest apart at 0%", () => {
    expect(divergenceOffset(100)).toBe(0);
    expect(divergenceOffset(0)).toBe(12);
    expect(divergenceOffset(50)).toBe(6);
  });

  it("clamps out-of-range probabilities and treats missing as the prime", () => {
    expect(divergenceOffset(150)).toBe(0);
    expect(divergenceOffset(-20)).toBe(12);
    expect(divergenceOffset(null)).toBe(0);
  });
});

describe("formatProbability", () => {
  it("rounds to a whole percentage", () => {
    expect(formatProbability(63.6)).toBe("64%");
    expect(formatProbability(undefined)).toBe("0%");
  });
});
