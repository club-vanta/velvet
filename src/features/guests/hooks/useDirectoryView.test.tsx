import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useDirectoryView } from "./useDirectoryView";

const NO_VANTS: ReadonlySet<string> = new Set();

describe("useDirectoryView", () => {
  it("drops an Instagram sort and filter when the viewer stops seeing contact data", () => {
    const { result, rerender } = renderHook(
      ({ canSeeContact }) => useDirectoryView([], NO_VANTS, canSeeContact),
      { initialProps: { canSeeContact: true } },
    );
    act(() => {
      result.current.setSort({ key: "instagram", dir: "desc" });
      result.current.setFilters({
        ...result.current.filters,
        instagram: "with",
      });
    });
    expect(result.current.sort).toEqual({ key: "instagram", dir: "desc" });
    expect(result.current.filters.instagram).toBe("with");

    rerender({ canSeeContact: false });

    expect(result.current.sort).toEqual({ key: "name", dir: "asc" });
    expect(result.current.filters.instagram).toBe("all");
  });

  it("keeps the other choices when it drops the Instagram ones", () => {
    const { result, rerender } = renderHook(
      ({ canSeeContact }) => useDirectoryView([], NO_VANTS, canSeeContact),
      { initialProps: { canSeeContact: true } },
    );
    act(() => {
      result.current.setFilters({
        ...result.current.filters,
        vantedOnly: true,
        instagram: "without",
      });
    });

    rerender({ canSeeContact: false });

    expect(result.current.filters.vantedOnly).toBe(true);
    expect(result.current.filters.instagram).toBe("all");
  });
});
