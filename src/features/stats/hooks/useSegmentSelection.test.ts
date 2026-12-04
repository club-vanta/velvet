import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useSegmentSelection } from "./useSegmentSelection";

describe("useSegmentSelection", () => {
  it("opens a group, switches to another and closes it on a second toggle", () => {
    const { result } = renderHook(() => useSegmentSelection());
    expect(result.current.selected).toBeNull();

    act(() => result.current.toggle("AGE_50_PLUS"));
    expect(result.current.selected).toBe("AGE_50_PLUS");

    act(() => result.current.toggle("AGE_18_24"));
    expect(result.current.selected).toBe("AGE_18_24");

    act(() => result.current.toggle("AGE_18_24"));
    expect(result.current.selected).toBeNull();
  });

  it("closes whatever is open", () => {
    const { result } = renderHook(() => useSegmentSelection());
    act(() => result.current.toggle("FEMALE"));
    act(() => result.current.close());
    expect(result.current.selected).toBeNull();
  });
});
