import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { apiTokensKey } from "@/api/queryKeys";
import type { components } from "@/api/types";
import { LanguageProvider } from "@/lib/i18n";
import { makeApiToken, makeApiTokenCreated } from "@/tests/factories";
import { useCreateApiToken } from "./useApiTokens";

type ApiToken = components["schemas"]["ApiToken"];

const mockApiPost = vi.fn();
vi.mock("@/api/client", () => ({
  api: { POST: (...a: unknown[]) => mockApiPost(...a) },
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const ORG = "org-1";
const older = makeApiToken({ id: "tok-old", name: "Viejo" });
const created = makeApiTokenCreated({ id: "tok-new", name: "Nuevo" });

function setup(cached?: ApiToken[]) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  if (cached) client.setQueryData(apiTokensKey(ORG), cached);
  // Keep the seeded list as it is: no refetch in a hook test.
  vi.spyOn(client, "invalidateQueries").mockResolvedValue();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <LanguageProvider>{children}</LanguageProvider>
    </QueryClientProvider>
  );
  const { result } = renderHook(() => useCreateApiToken(ORG), { wrapper });
  return { client, result };
}

async function createToken(result: {
  current: ReturnType<typeof useCreateApiToken>;
}) {
  await act(async () => {
    await result.current.mutateAsync({
      name: "Nuevo",
      permissions: ["meetups:read"],
      not_before: null,
      expires_at: null,
      ip_filter: { in: [], not_in: [] },
    });
  });
}

describe("useCreateApiToken", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("lang", "en");
    mockApiPost.mockResolvedValue({ data: created, error: undefined });
  });

  it("puts the new token first in a cached list, without its secret", async () => {
    const { client, result } = setup([older]);

    await createToken(result);

    const list = client.getQueryData<ApiToken[]>(apiTokensKey(ORG))!;
    expect(list.map((t) => t.id)).toEqual(["tok-new", "tok-old"]);
    expect(list[0]).not.toHaveProperty("secret");
    expect(JSON.stringify(list)).not.toContain(created.secret);
  });

  it("leaves a list that is not cached alone", async () => {
    const { client, result } = setup();

    await createToken(result);

    expect(client.getQueryData(apiTokensKey(ORG))).toBeUndefined();
  });
});
