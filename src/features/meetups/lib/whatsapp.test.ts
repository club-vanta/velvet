import { describe, expect, it } from "vitest";
import { formatDate } from "@/lib/format";
import { approvalMessage, whatsAppUrl } from "./whatsapp";

describe("whatsAppUrl", () => {
  it("drops the plus and encodes the text", () => {
    expect(whatsAppUrl("+5491155551234", "Hola Nube")).toBe(
      "https://wa.me/5491155551234?text=Hola%20Nube",
    );
  });
});

describe("approvalMessage", () => {
  it("fills in the alias, the meetup and its date", () => {
    const message = approvalMessage({
      alias: "Nube",
      meetupName: "Alter Night",
      date: "2026-10-01T22:00:00Z",
    });
    expect(message).toBe(
      `¡Hola Nube! Te escribimos de Club Vanta: tu pedido para Alter Night del ${formatDate("2026-10-01T22:00:00Z")} quedó aprobado y ya estás en la lista. Antes de venir, leé las reglas: https://club-vanta.com/reglas ¡Te esperamos!`,
    );
  });

  it("keeps dollar signs in an alias as typed", () => {
    const message = approvalMessage({
      alias: "Ana$&$'",
      meetupName: "Alter $1",
      date: "2026-10-01T22:00:00Z",
    });
    expect(message).toContain("Ana$&$'");
    expect(message).toContain("Alter $1");
  });
});
