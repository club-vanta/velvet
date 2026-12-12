import { describe, expect, it } from "vitest";
import { telegramUrl } from "./telegram";

describe("telegramUrl", () => {
  it("opens the user's chat with the text encoded", () => {
    expect(
      telegramUrl("nube_tg", "¡Hola Nube! https://club-vanta.com/reglas"),
    ).toBe(
      "https://t.me/nube_tg?text=%C2%A1Hola%20Nube!%20https%3A%2F%2Fclub-vanta.com%2Freglas",
    );
  });
});
