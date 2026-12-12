import { describe, expect, it } from "vitest";
import { makeGuest } from "@/tests/factories";
import { mergePreview } from "./mergePreview";

const WEB = makeGuest({
  id: "g-web",
  displayname: "Luna",
  mazmo_handle: null,
  mazmo_user_id: null,
  phone: "+5491155551234",
  instagram_username: null,
  telegram_username: "luna_tg",
});
const MAZMO = makeGuest({
  id: "g-mazmo",
  displayname: "Luna Mazmo",
  mazmo_handle: "luna",
  mazmo_user_id: 1001,
  phone: null,
  instagram_username: "luna.ig",
});

describe("mergePreview", () => {
  it("takes the Mazmo account from one and the phone from the other", () => {
    expect(mergePreview(WEB, MAZMO)).toEqual({
      result: {
        displayname: "Luna",
        mazmo_handle: "luna",
        phone: "+5491155551234",
        instagram_username: "luna.ig",
        telegram_username: "luna_tg",
      },
      conflicts: [],
    });
  });

  it("is a conflict when both have different Mazmo accounts", () => {
    const other = { ...MAZMO, mazmo_handle: "sol", mazmo_user_id: 2002 };
    expect(mergePreview(MAZMO, other).conflicts).toEqual(["mazmo"]);
  });

  it("is no conflict when both have the same phone", () => {
    expect(mergePreview(WEB, { ...MAZMO, phone: WEB.phone }).conflicts).toEqual(
      [],
    );
  });

  it("is a conflict when both have different phones", () => {
    expect(
      mergePreview(WEB, { ...MAZMO, phone: "+5491166667777" }).conflicts,
    ).toEqual(["phone"]);
  });

  it("keeps the Instagram handle of the guest that stays", () => {
    expect(
      mergePreview({ ...WEB, instagram_username: "web.ig" }, MAZMO).result
        .instagram_username,
    ).toBe("web.ig");
  });

  it("keeps the Telegram handle of the guest that stays, or takes the other's", () => {
    expect(
      mergePreview({ ...MAZMO, telegram_username: "mazmo_tg" }, WEB).result
        .telegram_username,
    ).toBe("mazmo_tg");
    expect(mergePreview(MAZMO, WEB).result.telegram_username).toBe("luna_tg");
  });
});
