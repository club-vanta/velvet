import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, useLocation, useNavigationType } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { useUrlView } from "./useUrlView";

const VIEWS = ["guests", "requests"] as const;

function renderView(url: string, replace?: boolean) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
  );
  return renderHook(
    () => ({
      view: useUrlView("tab", VIEWS, "guests", { replace }),
      search: useLocation().search,
      navigation: useNavigationType(),
    }),
    { wrapper },
  );
}

describe("useUrlView", () => {
  it("reads the view from the URL and falls back on an unknown one", () => {
    expect(renderView("/m?tab=requests").result.current.view[0]).toBe(
      "requests",
    );
    expect(renderView("/m?tab=nope").result.current.view[0]).toBe("guests");
  });

  it("writes the view, leaving the default out", () => {
    const { result } = renderView("/m?x=1");
    act(() => result.current.view[1]("requests"));
    expect(result.current.search).toBe("?x=1&tab=requests");
    act(() => result.current.view[1]("guests"));
    expect(result.current.search).toBe("?x=1");
  });

  it("adds a history entry by default", () => {
    const { result } = renderView("/m");
    act(() => result.current.view[1]("requests"));
    expect(result.current.navigation).toBe("PUSH");
  });

  it("replaces the history entry when asked", () => {
    const { result } = renderView("/m", true);
    act(() => result.current.view[1]("requests"));
    expect(result.current.navigation).toBe("REPLACE");
  });
});
