import { act, render } from "@testing-library/react";
import { createContext, useContext } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { useLeaveGuard } from "./useLeaveGuard";

type Guard = ReturnType<typeof useLeaveGuard>;

// `useBlocker` needs a data router, created once per test so a rerender keeps it.
// `dirty` reaches the route element through a context.
const DirtyContext = createContext(false);

function setup(dirty: boolean) {
  const latest: { current: Guard | null } = { current: null };
  function Probe() {
    latest.current = useLeaveGuard(useContext(DirtyContext));
    return null;
  }
  const router = createMemoryRouter(
    [
      { path: "/screen", element: <Probe /> },
      { path: "/x", element: null },
    ],
    { initialEntries: ["/screen"] },
  );
  const tree = (d: boolean) => (
    <DirtyContext.Provider value={d}>
      <RouterProvider router={router} />
    </DirtyContext.Provider>
  );
  const { rerender } = render(tree(dirty));
  return {
    guard: () => latest.current!,
    rerender: (d: boolean) => rerender(tree(d)),
    router,
  };
}

const unloadPrevented = () => {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

describe("useLeaveGuard", () => {
  it("lets a clean screen go", async () => {
    const { router } = setup(false);
    await act(() => router.navigate("/x"));
    expect(router.state.location.pathname).toBe("/x");
  });

  it("blocks a dirty screen from another path", async () => {
    const { guard, router } = setup(true);
    await act(() => router.navigate("/x"));
    expect(router.state.location.pathname).toBe("/screen");
    expect(guard().blocker.state).toBe("blocked");
  });

  it("lets a dirty screen change its search", async () => {
    const { router } = setup(true);
    await act(() => router.navigate("/screen?tab=2"));
    expect(router.state.location.search).toBe("?tab=2");
  });

  it("leave goes through while dirty", () => {
    const { guard, router } = setup(true);
    act(() => guard().leave("/x"));
    expect(router.state.location.pathname).toBe("/x");
  });

  it("asks the browser before unloading only while dirty", () => {
    const { rerender } = setup(true);
    expect(unloadPrevented()).toBe(true);

    rerender(false);

    expect(unloadPrevented()).toBe(false);
  });
});
