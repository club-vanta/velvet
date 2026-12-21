import { beforeEach, describe, expect, it } from "vitest";
import {
  dismissPrompt,
  isPromptDismissed,
  isTurnedOff,
  markTurnedOff,
} from "./promptDismissal";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 21);

describe("promptDismissal", () => {
  beforeEach(() => localStorage.clear());

  it("is not dismissed before anything was stored", () => {
    expect(isPromptDismissed(1, NOW)).toBe(false);
  });

  it("stays dismissed for 29 days and ends at 30", () => {
    dismissPrompt(1, NOW);
    expect(isPromptDismissed(1, NOW + 29 * DAY)).toBe(true);
    expect(isPromptDismissed(1, NOW + 30 * DAY)).toBe(false);
  });

  it("is kept per user", () => {
    dismissPrompt(1, NOW);
    expect(isPromptDismissed(2, NOW)).toBe(false);
    expect(localStorage.getItem("push_prompt_dismissed:1")).toBe(String(NOW));
  });

  it("treats a broken value as not dismissed", () => {
    localStorage.setItem("push_prompt_dismissed:1", "yesterday");
    expect(isPromptDismissed(1, NOW)).toBe(false);
  });

  it("remembers a turn off per user until alerts are turned on again", () => {
    expect(isTurnedOff(1)).toBe(false);
    markTurnedOff(1, true);
    expect(isTurnedOff(1)).toBe(true);
    expect(isTurnedOff(2)).toBe(false);
    markTurnedOff(1, false);
    expect(isTurnedOff(1)).toBe(false);
  });
});
