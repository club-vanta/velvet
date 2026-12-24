import { describe, expect, it } from "vitest";
import { translate } from "@/lib/i18n";
import { actorName } from "./actorName";

const t = (key: Parameters<typeof translate>[1]) => translate("en", key);

describe("actorName", () => {
  it("names the user when a user acted", () => {
    expect(actorName("carlos", "Puerta", t)).toBe("carlos");
  });

  it("names the token, marked, when only a token acted", () => {
    expect(actorName(null, "Puerta", t)).toBe("Puerta (API token)");
  });

  it("is null when nobody is recorded", () => {
    expect(actorName(null, undefined, t)).toBeNull();
  });

  it("does not fill placeholders inside the token's name", () => {
    expect(actorName(null, "App {0}", t)).toBe("App {0} (API token)");
  });
});
