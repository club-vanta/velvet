import { describe, expect, it } from "vitest";
import { makeApiToken, makeApiTokenCatalog } from "@/tests/factories";
import {
  EMPTY_TOKEN_FORM,
  applyTemplate,
  createBody,
  formFromTemplate,
  formFromToken,
  formProblems,
  templateWouldOverwrite,
  tokenWarnings,
  updateBody,
  type TokenForm,
} from "./tokenForm";
import {
  expiresAtFromLocal,
  localFromIso,
  notBeforeFromLocal,
} from "./tokenWindow";

const catalog = makeApiTokenCatalog();
const NOW = new Date(2026, 11, 24, 10, 0, 0);
const local = (y: number, mo: number, d: number, h = 0, mi = 0, s = 0) =>
  new Date(y, mo - 1, d, h, mi, s);

const form = (overrides: Partial<TokenForm>): TokenForm => ({
  ...EMPTY_TOKEN_FORM,
  name: "Puerta",
  permissions: ["meetups:read"],
  ...overrides,
});

describe("the window inputs", () => {
  it("a date alone is the start or the end of that local day", () => {
    const day = { date: "2027-03-01", time: "" };
    expect(notBeforeFromLocal(day)).toEqual(local(2027, 3, 1));
    expect(expiresAtFromLocal(day)).toEqual(local(2027, 3, 1, 23, 59, 59));
  });

  it("a time gives that local minute", () => {
    const at = { date: "2027-03-01", time: "18:30" };
    expect(notBeforeFromLocal(at)).toEqual(local(2027, 3, 1, 18, 30));
    expect(expiresAtFromLocal(at)).toEqual(local(2027, 3, 1, 18, 30));
  });

  it("no date is null", () => {
    expect(expiresAtFromLocal({ date: "", time: "10:00" })).toBeNull();
  });

  it("reads a stored edge back as a date without a time", () => {
    const end = local(2027, 3, 1, 23, 59, 59).toISOString();
    const start = local(2027, 3, 1).toISOString();
    expect(localFromIso(end, "end")).toEqual({ date: "2027-03-01", time: "" });
    expect(localFromIso(start, "start")).toEqual({
      date: "2027-03-01",
      time: "",
    });
    expect(localFromIso(start, "end")).toEqual({
      date: "2027-03-01",
      time: "00:00",
    });
  });
});

describe("formFromTemplate", () => {
  it("fills the normalized keys and the suggested expiry", () => {
    const result = formFromTemplate(
      ["guests:read", "guests:edit", "meetups:read"],
      catalog,
      { name: "Puerta", expiresInDays: 90, now: NOW },
    );
    expect(result.permissions).toEqual(["meetups:read", "guests:edit"]);
    expect(result.expires).toEqual({ date: "2027-03-24", time: "" });
    expect(result.name).toBe("Puerta");
  });
});

describe("applyTemplate", () => {
  const door = ["meetups:read", "rsvps:edit"] as const;

  it("applyTemplate keeps a typed name", () => {
    const result = applyTemplate(form({ name: "Mi caja" }), door, catalog, {
      name: "Puerta",
      now: NOW,
    });
    expect(result.name).toBe("Mi caja");
    expect(result.permissions).toEqual(["meetups:read", "rsvps:edit"]);
  });

  it("applyTemplate fills an empty name", () => {
    const result = applyTemplate(form({ name: "  " }), door, catalog, {
      name: "Puerta",
      now: NOW,
    });
    expect(result.name).toBe("Puerta");
  });

  it("applyTemplate keeps the IP filter", () => {
    const notBefore = { date: "2027-01-01", time: "" };
    const result = applyTemplate(
      form({ ipIn: ["1.2.3.4"], ipNotIn: ["5.6.7.8"], notBefore }),
      door,
      catalog,
      { name: "Puerta", now: NOW },
    );
    expect(result.ipIn).toEqual(["1.2.3.4"]);
    expect(result.ipNotIn).toEqual(["5.6.7.8"]);
    expect(result.notBefore).toEqual(notBefore);
  });

  it("applyTemplate sets the expiry from expiresInDays", () => {
    const result = applyTemplate(EMPTY_TOKEN_FORM, door, catalog, {
      name: "Puerta",
      expiresInDays: 30,
      now: NOW,
    });
    expect(result.expires).toEqual({ date: "2027-01-23", time: "" });
  });

  it("applyTemplate clears the expiry when the template has none", () => {
    const result = applyTemplate(
      form({ expires: { date: "2027-05-01", time: "12:00" } }),
      door,
      catalog,
      { name: "Puerta", now: NOW },
    );
    expect(result.expires).toEqual({ date: "", time: "" });
  });
});

describe("templateWouldOverwrite", () => {
  it("is true when the form has permissions", () => {
    expect(templateWouldOverwrite(form({}))).toBe(true);
  });

  it("is true when the form has an expiry", () => {
    const expires = { date: "2027-05-01", time: "" };
    expect(templateWouldOverwrite(form({ permissions: [], expires }))).toBe(
      true,
    );
  });

  it("is false for an empty form with a name", () => {
    expect(templateWouldOverwrite({ ...EMPTY_TOKEN_FORM, name: "Caja" })).toBe(
      false,
    );
  });
});

describe("createBody", () => {
  it("sends every field, the dates in UTC", () => {
    const body = createBody(
      form({
        name: "  Puerta  ",
        ipIn: ["203.0.113.7/32"],
        notBefore: { date: "2027-01-01", time: "" },
        expires: { date: "2027-03-01", time: "" },
      }),
    );
    expect(body).toEqual({
      name: "Puerta",
      permissions: ["meetups:read"],
      not_before: local(2027, 1, 1).toISOString(),
      expires_at: local(2027, 3, 1, 23, 59, 59).toISOString(),
      ip_filter: { in: ["203.0.113.7/32"], not_in: [] },
    });
  });
});

describe("updateBody", () => {
  const token = makeApiToken({
    name: "Puerta",
    permissions: ["meetups:read", "rsvps:edit"],
    expires_at: "2026-01-01T23:59:59Z",
    ip_filter: { in: ["10.0.0.0/8"], not_in: [] },
  });
  const initial = formFromToken(token);

  it("sends nothing when nothing changed", () => {
    expect(updateBody(initial, { ...initial })).toEqual({});
  });

  it("sends only the new name of an expired token", () => {
    expect(updateBody(initial, { ...initial, name: "Puerta 2 " })).toEqual({
      name: "Puerta 2",
    });
  });

  it("sends the whole permission list when it changed, not when reordered", () => {
    expect(
      updateBody(initial, {
        ...initial,
        permissions: ["rsvps:edit", "meetups:read"],
      }),
    ).toEqual({});
    expect(
      updateBody(initial, {
        ...initial,
        permissions: ["meetups:read", "rsvps:edit", "bans:read"],
      }),
    ).toEqual({ permissions: ["meetups:read", "rsvps:edit", "bans:read"] });
  });

  it("sends both IP lists when one changed, and empty lists to remove it", () => {
    expect(
      updateBody(initial, { ...initial, ipNotIn: ["10.1.0.0/16"] }),
    ).toEqual({ ip_filter: { in: ["10.0.0.0/8"], not_in: ["10.1.0.0/16"] } });
    expect(updateBody(initial, { ...initial, ipIn: [] })).toEqual({
      ip_filter: { in: [], not_in: [] },
    });
  });

  it("sends null for a cleared date", () => {
    expect(
      updateBody(initial, { ...initial, expires: { date: "", time: "" } }),
    ).toEqual({ expires_at: null });
  });
});

describe("formProblems", () => {
  const problems = (f: TokenForm, initial?: TokenForm) =>
    formProblems(f, catalog, { now: NOW, initial }).map((p) => p.message);

  it("needs a permission", () => {
    expect(problems(form({ permissions: [] }))).toEqual(["tokenNoPermissions"]);
  });

  it("refuses a new key the caller cannot grant, not a kept one", () => {
    const capped = makeApiTokenCatalog({ notGrantable: ["bans:edit"] });
    const kept = form({ permissions: ["bans:edit"] });
    expect(
      formProblems(form({ permissions: ["bans:edit"] }), capped, {
        now: NOW,
      }).map((p) => p.message),
    ).toEqual(["tokenNotGrantable"]);
    expect(
      formProblems({ ...kept, ipIn: ["10.0.0.0/8"] }, capped, {
        now: NOW,
        initial: kept,
      }),
    ).toEqual([]);
  });

  it("refuses an expiry in the past", () => {
    const expires = { date: "2026-12-24", time: "09:00" };
    expect(problems(form({ expires }))).toEqual(["tokenExpiresPast"]);
  });

  it("accepts today without a time", () => {
    expect(
      problems(form({ expires: { date: "2026-12-24", time: "" } })),
    ).toEqual([]);
  });

  it("asks contact keys to expire within the limit", () => {
    const contact: TokenForm["permissions"] = ["guests:edit", "contact:edit"];
    expect(problems(form({ permissions: contact }))).toEqual([
      "tokenContactExpiry",
    ]);
    // The 365th day ends after now + 365 days; the day before fits.
    expect(
      problems(
        form({
          permissions: contact,
          expires: { date: "2027-12-24", time: "" },
        }),
      ),
    ).toEqual(["tokenContactExpiry"]);
    expect(
      problems(
        form({
          permissions: contact,
          expires: { date: "2027-12-23", time: "" },
        }),
      ),
    ).toEqual([]);
  });

  it("refuses a window that ends before it starts", () => {
    expect(
      problems(
        form({
          notBefore: { date: "2027-02-01", time: "" },
          expires: { date: "2027-01-01", time: "" },
        }),
      ),
    ).toEqual(["tokenWindowReversed"]);
  });

  it("checks nothing but the permissions when an edit only renames", () => {
    const expired = formFromToken(
      makeApiToken({
        permissions: ["contact:read"],
        expires_at: "2026-01-01T00:00:00Z",
      }),
    );
    expect(problems({ ...expired, name: "Nuevo" }, expired)).toEqual([]);
  });

  it("does not refuse an unchanged past expiry in an edit", () => {
    const expired = formFromToken(
      makeApiToken({ expires_at: "2026-01-01T00:00:00Z" }),
    );
    expect(problems({ ...expired, ipIn: ["10.0.0.0/8"] }, expired)).toEqual([]);
  });
});

describe("tokenWarnings", () => {
  const warnings = (f: TokenForm, initial?: TokenForm) =>
    tokenWarnings(f, catalog.permissions, initial);
  const expires = { date: "2027-01-01", time: "" };

  it("warns about contact details, no expiry and Edit without an IP filter", () => {
    expect(
      warnings(form({ permissions: ["guests:edit", "contact:read"] })),
    ).toEqual(["tokenWarnContact", "tokenWarnNoExpiry", "tokenWarnEditNoIp"]);
  });

  it("does not warn about a read-only token that expires", () => {
    expect(warnings(form({ expires }))).toEqual([]);
  });

  it("does not warn about Edit with an IP filter", () => {
    expect(
      warnings(
        form({ permissions: ["rsvps:edit"], expires, ipIn: ["10.0.0.0/8"] }),
      ),
    ).toEqual([]);
  });

  it("warns when an edit removes the website form's permission", () => {
    const site = form({ permissions: ["registrations:create"], expires });
    expect(warnings(form({ expires }), site)).toEqual(["tokenWarnLosesCreate"]);
  });
});
