import { describe, expect, it } from "vitest";
import { translations, type TranslationKey } from "@/lib/i18n";
import { makeEventLog } from "@/tests/factories";
import {
  eventActorLabel,
  eventBadgeVariant,
  eventReason,
  eventTypeLabel,
} from "./eventTypes";

const t = (key: TranslationKey) => translations.en[key];
const tEs = (key: TranslationKey) => translations.es[key];

describe("eventTypeLabel", () => {
  it("names a known type in the UI language", () => {
    expect(eventTypeLabel("GUEST_TYPE_CHANGED", t)).toBe("Guest type changed");
    expect(eventTypeLabel("BAN", tEs)).toBe("Vanteo");
  });

  it("shows a type the app does not know yet as the backend wrote it", () => {
    expect(eventTypeLabel("SOMETHING_NEW", t)).toBe("SOMETHING_NEW");
  });

  it("does not treat inherited object keys as event types", () => {
    expect(eventTypeLabel("toString", t)).toBe("toString");
  });

  it("labels the sign-up request types in both languages", () => {
    expect(eventTypeLabel("REGISTRATION_REQUESTED", t)).toBe(
      "Sign-up requested",
    );
    expect(eventTypeLabel("REGISTRATION_REQUESTED", tEs)).toBe(
      "Solicitud recibida",
    );
    expect(eventTypeLabel("REGISTRATION_CONTACTED", t)).toBe("Contacted");
    expect(eventTypeLabel("REGISTRATION_CONTACTED", tEs)).toBe("Contactado");
  });

  it("labels a Telegram change in both languages", () => {
    expect(eventTypeLabel("GUEST_TELEGRAM_CHANGED", t)).toBe(
      "Telegram changed",
    );
    expect(eventTypeLabel("GUEST_TELEGRAM_CHANGED", tEs)).toBe(
      "Telegram cambiado",
    );
  });
});

describe("eventTypeLabel for roles and members", () => {
  it("labels the six role and member types in both languages", () => {
    expect(eventTypeLabel("ORG_ROLE_CREATED", t)).toBe("Role created");
    expect(eventTypeLabel("ORG_ROLE_UPDATED", tEs)).toBe("Rol modificado");
    expect(eventTypeLabel("ORG_ROLE_DELETED", tEs)).toBe("Rol borrado");
    expect(eventTypeLabel("ORG_MEMBER_ADDED", t)).toBe("Member added");
    expect(eventTypeLabel("ORG_MEMBER_ROLE_CHANGED", tEs)).toBe(
      "Rol de miembro cambiado",
    );
    expect(eventTypeLabel("ORG_MEMBER_REMOVED", t)).toBe("Member removed");
  });
});

describe("eventBadgeVariant", () => {
  it("marks bans as destructive and unknown types as outline", () => {
    expect(eventBadgeVariant("BAN")).toBe("destructive");
    expect(eventBadgeVariant("CHECK_IN")).toBe("default");
    expect(eventBadgeVariant("SOMETHING_NEW")).toBe("outline");
    expect(eventBadgeVariant("REGISTRATION_APPROVED")).toBe("default");
  });
});

describe("eventActorLabel", () => {
  it("names the user who acted", () => {
    expect(
      eventActorLabel(
        makeEventLog({
          actor: { id: 3, username: "door" },
          actor_token: null,
        }),
        t,
      ),
    ).toBe("door");
  });

  it("names the API token that acted, marked as a token", () => {
    const event = makeEventLog({
      actor: null,
      actor_token: { id: "tok-1", name: "Sitio club-vanta.com" },
    });
    expect(eventActorLabel(event, t)).toBe("Sitio club-vanta.com (API token)");
    expect(eventActorLabel(event, tEs)).toBe(
      "Sitio club-vanta.com (token de API)",
    );
  });

  it("is null when no actor is recorded", () => {
    expect(
      eventActorLabel(makeEventLog({ actor: null, actor_token: null }), t),
    ).toBeNull();
  });
});

describe("eventReason", () => {
  it("makes a guest type change readable in the UI language", () => {
    const event = makeEventLog({
      event_type: "GUEST_TYPE_CHANGED",
      reason: "Changed guest_type from NORMAL to VENDOR",
    });
    expect(eventReason(event, t)).toBe("Regular → Vendor");
    expect(eventReason(event, tEs)).toBe(
      `${translations.es.guestTypeNormal} → ${translations.es.guestTypeVendor}`,
    );
  });

  it("keeps an unrecognized guest type change reason as is", () => {
    expect(
      eventReason(
        makeEventLog({
          event_type: "GUEST_TYPE_CHANGED",
          reason: "Something else",
        }),
        t,
      ),
    ).toBe("Something else");
    expect(
      eventReason(
        makeEventLog({
          event_type: "GUEST_TYPE_CHANGED",
          reason: "Changed guest_type from NORMAL to ROYALTY",
        }),
        t,
      ),
    ).toBe("Changed guest_type from NORMAL to ROYALTY");
  });

  it("shows other reasons as written, and null when there is none", () => {
    expect(
      eventReason(makeEventLog({ event_type: "BAN", reason: "Fight" }), t),
    ).toBe("Fight");
    expect(eventReason(makeEventLog({ reason: null }), t)).toBeNull();
  });
});
