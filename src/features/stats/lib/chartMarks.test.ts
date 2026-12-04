import { describe, expect, it } from "vitest";
import { dimmed } from "./chartMarks";

describe("dimmed", () => {
  it("keeps every bar full with nothing open, and dims all but the open one", () => {
    expect(dimmed(undefined, 2)).toBe(1);
    expect(dimmed(-1, 2)).toBe(1);
    expect(dimmed(2, 2)).toBe(1);
    expect(dimmed(1, 2)).toBe(0.35);
  });
});
