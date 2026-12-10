import { createElement, type ReactNode } from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { allGuestsKey } from "@/api/queryKeys";
import { useAllGuests } from "./useAllGuests";

const mockGet = vi.fn();
vi.mock("@/api/client", () => ({
  api: { GET: (...args: unknown[]) => mockGet(...args) },
}));

let mockOrgId = "org-1";
vi.mock("@/domain/session", () => ({
  useActiveOrgId: () => mockOrgId,
}));

function setup() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  return { queryClient, wrapper };
}

describe("useAllGuests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockOrgId = "org-1";
    mockGet.mockResolvedValue({
      data: { total: 0, guests: [] },
      error: undefined,
    });
  });

  it("loads the active org's guests into the org's own cache entry", async () => {
    const { queryClient, wrapper } = setup();

    const { result } = renderHook(() => useAllGuests(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockGet).toHaveBeenCalledWith("/organizations/{org_id}/guests/", {
      params: { path: { org_id: "org-1" } },
    });
    expect(queryClient.getQueryData(allGuestsKey("org-1"))).toBeDefined();
    expect(queryClient.getQueryData(allGuestsKey("org-2"))).toBeUndefined();
  });

  it("does not request anything without an active org", () => {
    mockOrgId = "";
    const { wrapper } = setup();

    renderHook(() => useAllGuests(), { wrapper });

    expect(mockGet).not.toHaveBeenCalled();
  });
});
