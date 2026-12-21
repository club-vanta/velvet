import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, useSearchParams } from "react-router-dom";
import type { ReactNode } from "react";
import { useOrgFromUrl } from "./useOrgFromUrl";

type Org = { org_id: string; org_name: string; role: string };
const A: Org = { org_id: "org-a", org_name: "A", role: "ADMIN" };
const B: Org = { org_id: "org-b", org_name: "B", role: "ADMIN" };

const setActiveOrg = vi.fn();
let orgState: {
  orgs: Org[];
  activeOrg: Org | null;
  isLoading: boolean;
};
vi.mock("@/domain/session", () => ({
  useOrg: () => ({ ...orgState, setActiveOrg }),
}));

function setup(search: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[`/meetups/m1${search}`]}>
      {children}
    </MemoryRouter>
  );
  return renderHook(
    () => ({ org: useOrgFromUrl(), params: useSearchParams()[0] }),
    { wrapper },
  );
}

describe("useOrgFromUrl", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    orgState = { orgs: [A, B], activeOrg: A, isLoading: false };
  });

  it("does nothing without the parameter", () => {
    const { result } = setup("?tab=requests");
    expect(result.current.org.switching).toBe(false);
    expect(setActiveOrg).not.toHaveBeenCalled();
    expect(result.current.params.get("tab")).toBe("requests");
  });

  it("only drops the parameter when it names the active org", async () => {
    const { result } = setup("?tab=requests&org=org-a");
    await waitFor(() => expect(result.current.params.has("org")).toBe(false));
    expect(result.current.params.get("tab")).toBe("requests");
    expect(setActiveOrg).not.toHaveBeenCalled();
    expect(result.current.org.switching).toBe(false);
  });

  it("switches to another org of the list", () => {
    setup("?tab=requests&org=org-b");
    expect(setActiveOrg).toHaveBeenCalledWith(B);
  });

  it("drops the parameter once the org is active", async () => {
    const { result, rerender } = setup("?tab=requests&org=org-b");
    orgState = { ...orgState, activeOrg: B };
    rerender();
    await waitFor(() => expect(result.current.params.has("org")).toBe(false));
    expect(result.current.params.get("tab")).toBe("requests");
    expect(result.current.org.switching).toBe(false);
    expect(setActiveOrg).toHaveBeenCalledTimes(1);
  });

  it("ignores an org the user is not in", async () => {
    const { result } = setup("?tab=requests&org=org-x");
    await waitFor(() => expect(result.current.params.has("org")).toBe(false));
    expect(setActiveOrg).not.toHaveBeenCalled();
    expect(result.current.org.switching).toBe(false);
  });

  it("waits for a site admin's orgs to load, then switches", async () => {
    orgState = { orgs: [], activeOrg: null, isLoading: true };
    const { result, rerender } = setup("?tab=requests&org=org-b");
    expect(result.current.org.switching).toBe(true);
    expect(result.current.params.get("org")).toBe("org-b");
    expect(setActiveOrg).not.toHaveBeenCalled();

    orgState = { orgs: [A, B], activeOrg: A, isLoading: false };
    rerender();
    await waitFor(() => expect(setActiveOrg).toHaveBeenCalledWith(B));
  });

  it("gives up when the switch does not take, instead of waiting for good", async () => {
    const { result } = setup("?tab=requests&org=org-b");
    expect(setActiveOrg).toHaveBeenCalledTimes(1);
    // activeOrg stays A: the mock never applies the switch.
    await waitFor(() => expect(result.current.params.has("org")).toBe(false));
    expect(result.current.org.switching).toBe(false);
    expect(setActiveOrg).toHaveBeenCalledTimes(1);
  });

  it("drops the parameter when the user has no orgs and nothing is loading", async () => {
    orgState = { orgs: [], activeOrg: null, isLoading: false };
    const { result } = setup("?org=org-b");
    await waitFor(() => expect(result.current.params.has("org")).toBe(false));
    expect(setActiveOrg).not.toHaveBeenCalled();
  });
});
