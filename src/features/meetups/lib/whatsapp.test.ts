import { describe, expect, it } from "vitest";
import { whatsAppUrl } from "./whatsapp";

describe("whatsAppUrl", () => {
  it("drops the plus and encodes the text", () => {
    expect(whatsAppUrl("+5491155551234", "Hola Nube")).toBe(
      "https://wa.me/5491155551234?text=Hola%20Nube",
    );
  });
});
