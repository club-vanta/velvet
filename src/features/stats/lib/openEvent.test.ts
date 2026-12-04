import { describe, expect, it, vi } from "vitest";
import { openEventBar } from "./openEvent";

describe("openEventBar", () => {
  const rows = [{ meetup_id: "m-march" }, { meetup_id: "m-april" }];

  it("opens the event of the clicked bar", () => {
    const onOpen = vi.fn();
    const props = openEventBar(rows, onOpen);
    props.onClick?.(undefined, 1);
    expect(onOpen).toHaveBeenCalledWith("m-april");
    expect(props.className).toBe("cursor-pointer");
  });

  it("leaves the bars plain without a way to open events", () => {
    expect(openEventBar(rows, undefined)).toEqual({});
  });
});
