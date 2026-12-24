import { act, render } from "@testing-library/react";
import { createContext, useContext } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";
import type { components } from "@/api/types";
import { LanguageProvider } from "@/lib/i18n";
import { makeApiToken, makeApiTokenCatalog } from "@/tests/factories";
import { useTokenDraft } from "./useTokenDraft";

type ApiToken = components["schemas"]["ApiToken"];
type Draft = ReturnType<typeof useTokenDraft>;
type Props = Parameters<typeof useTokenDraft>[0];

const catalog = makeApiTokenCatalog();

// `useBlocker` needs a data router.
// The router is created once per test, so a rerender with new props keeps its state:
// the props reach the route element through a context.
const PropsContext = createContext<Props | null>(null);

function setup(initialProps: Props) {
  const latest: { current: Draft | null } = { current: null };
  function Probe() {
    latest.current = useTokenDraft(useContext(PropsContext)!);
    return null;
  }
  const router = createMemoryRouter(
    [
      { path: "/token", element: <Probe /> },
      { path: "/x", element: null },
    ],
    { initialEntries: ["/token"] },
  );
  const tree = (props: Props) => (
    <LanguageProvider>
      <PropsContext.Provider value={props}>
        <RouterProvider router={router} />
      </PropsContext.Provider>
    </LanguageProvider>
  );
  const { rerender } = render(tree(initialProps));
  return {
    draft: () => latest.current!,
    rerender: (props: Props) => rerender(tree(props)),
    router,
  };
}

const edit = (token: ApiToken): Props => ({ mode: "edit", token, catalog });

describe("useTokenDraft", () => {
  it("a new token is dirty only after a change, and asks for permissions", () => {
    const { draft } = setup({ mode: "new", token: undefined, catalog });
    expect(draft().ready).toBe(true);
    expect(draft().dirty).toBe(false);
    expect(draft().saveBlocker?.message).toBe("tokenNameRequired");

    act(() => draft().patch({ name: "x" }));

    expect(draft().dirty).toBe(true);
    expect(draft().saveBlocker?.message).toBe("tokenNoPermissions");
  });

  it("a new token with only a name has the no-permissions problem", () => {
    const { draft } = setup({ mode: "new", token: undefined, catalog });
    act(() => draft().patch({ name: "Caja" }));
    expect(draft().problems.map((p) => p.message)).toContain(
      "tokenNoPermissions",
    );
  });

  it("an edit is not ready until the token arrives", () => {
    const { draft, rerender } = setup({
      mode: "edit",
      token: undefined,
      catalog,
    });
    expect(draft().ready).toBe(false);

    rerender(edit(makeApiToken()));

    expect(draft().ready).toBe(true);
    expect(draft().form.name).toBe("Sitio club-vanta.com");
    expect(draft().dirty).toBe(false);
  });

  it("a refetch of the same token keeps the patched name", () => {
    const { draft, rerender } = setup(edit(makeApiToken()));
    act(() => draft().patch({ name: "Otro" }));

    rerender(edit(makeApiToken({ last_used_at: "2026-12-24T10:00:00Z" })));

    expect(draft().form.name).toBe("Otro");
    expect(draft().dirty).toBe(true);
    expect(draft().updateBody()).toEqual({ name: "Otro" });
  });

  it("another token id starts from that token", () => {
    const { draft, rerender } = setup(edit(makeApiToken()));
    act(() => draft().patch({ name: "Otro" }));

    rerender(edit(makeApiToken({ id: "tok-2", name: "Caja" })));

    expect(draft().form.name).toBe("Caja");
    expect(draft().dirty).toBe(false);
  });

  it("discard returns to the saved token", () => {
    const { draft } = setup(edit(makeApiToken()));
    act(() => draft().patch({ name: "Otro" }));

    act(() => draft().discard());

    expect(draft().form.name).toBe("Sitio club-vanta.com");
    expect(draft().dirty).toBe(false);
  });

  it("saved takes the token the PATCH returned as the new start", () => {
    const { draft } = setup(edit(makeApiToken()));
    act(() => draft().patch({ name: "Otro" }));

    act(() => draft().saved(makeApiToken({ name: "Otro guardado" })));

    expect(draft().form.name).toBe("Otro guardado");
    expect(draft().dirty).toBe(false);
  });

  it("an edit that only renames has no problems", () => {
    const { draft } = setup(
      edit(makeApiToken({ permissions: [] as ApiToken["permissions"] })),
    );
    act(() => draft().patch({ name: "Otro" }));
    expect(draft().problems).toEqual([]);
    expect(draft().saveBlocker).toBeNull();
  });

  it("the save blocker carries the values of its text", () => {
    const { draft } = setup({ mode: "new", token: undefined, catalog });
    act(() => draft().patch({ name: "Bot", permissions: ["contact:read"] }));
    expect(draft().saveBlocker).toEqual({
      field: "expires",
      message: "tokenContactExpiry",
      values: ["365"],
    });
  });

  it("a template keeps the typed name and brings its permissions", () => {
    const { draft } = setup({ mode: "new", token: undefined, catalog });
    act(() => draft().patch({ name: "Mi puerta" }));

    act(() => draft().pickTemplate(catalog.templates[1]));

    expect(draft().form.name).toBe("Mi puerta");
    expect(draft().form.permissions.length).toBeGreaterThan(0);
    expect(draft().templateKey).toBe("door_app");
    expect(draft().template?.label).toBe("tokenTplDoor");
  });

  it("a template names an unnamed token", () => {
    const { draft } = setup({ mode: "new", token: undefined, catalog });
    act(() => draft().pickTemplate(catalog.templates[1]));
    expect(draft().form.name).not.toBe("");
    expect(draft().createBody().name).toBe(draft().form.name);
  });

  it("a dirty draft guards leaving the page", async () => {
    const { draft, router } = setup(edit(makeApiToken()));
    act(() => draft().patch({ name: "Otro" }));

    await act(() => router.navigate("/x"));

    expect(draft().blocker.state).toBe("blocked");
  });
});
