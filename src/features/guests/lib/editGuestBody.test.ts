import { describe, expect, it } from "vitest";
import { editGuestBody } from "./editGuestBody";

const GUEST = {
  displayname: "Luna",
  instagram_username: "luna.ig",
  phone: null,
  telegram_username: null,
};

describe("editGuestBody", () => {
  it("sends nothing when nothing changed", () => {
    expect(
      editGuestBody(GUEST, { displayname: " Luna ", instagram: "luna.ig " }),
    ).toEqual({});
  });

  it("sends only a changed name, trimmed", () => {
    expect(
      editGuestBody(GUEST, {
        displayname: " Luna Roja ",
        instagram: "luna.ig",
      }),
    ).toEqual({ displayname: "Luna Roja" });
  });

  it("never sends a blank name", () => {
    expect(
      editGuestBody(GUEST, { displayname: "   ", instagram: "luna.ig" }),
    ).toEqual({});
  });

  it("sends an explicit null when the Instagram handle is cleared", () => {
    expect(
      editGuestBody(GUEST, { displayname: "Luna", instagram: "  " }),
    ).toEqual({ instagram_username: null });
  });

  it("sends a new Instagram handle, trimmed, also when there was none", () => {
    expect(
      editGuestBody(
        {
          displayname: "Luna",
          instagram_username: null,
          phone: null,
          telegram_username: null,
        },
        { displayname: "Luna", instagram: " luna.roja " },
      ),
    ).toEqual({ instagram_username: "luna.roja" });
  });

  it("leaves a missing Instagram handle alone when it stays empty", () => {
    expect(
      editGuestBody(
        {
          displayname: "Luna",
          instagram_username: null,
          phone: null,
          telegram_username: null,
        },
        { displayname: "Luna", instagram: "" },
      ),
    ).toEqual({});
  });

  it("sends a new phone, trimmed", () => {
    expect(
      editGuestBody(GUEST, {
        displayname: "Luna",
        instagram: "luna.ig",
        phone: " 11 5555-1234 ",
      }),
    ).toEqual({ phone: "11 5555-1234" });
  });

  it("sends an explicit null when the phone is cleared", () => {
    expect(
      editGuestBody(
        { ...GUEST, phone: "+5491155551234" },
        { displayname: "Luna", instagram: "luna.ig", phone: "" },
      ),
    ).toEqual({ phone: null });
  });

  it("leaves an unchanged phone out", () => {
    expect(
      editGuestBody(
        { ...GUEST, phone: "+5491155551234" },
        { displayname: "Luna", instagram: "luna.ig", phone: "+5491155551234" },
      ),
    ).toEqual({});
  });

  it("never sends contact fields the form does not have", () => {
    expect(
      editGuestBody(
        {
          displayname: "Luna",
          instagram_username: null,
          phone: null,
          telegram_username: null,
        },
        { displayname: "Luna Roja" },
      ),
    ).toEqual({ displayname: "Luna Roja" });
  });

  it("sends a changed Telegram handle, trimmed", () => {
    expect(
      editGuestBody(GUEST, {
        displayname: "Luna",
        instagram: "luna.ig",
        telegram: " @Luna_TG ",
      }),
    ).toEqual({ telegram_username: "@Luna_TG" });
  });

  it("sends an explicit null when the Telegram handle is cleared", () => {
    expect(
      editGuestBody(
        { ...GUEST, telegram_username: "luna_tg" },
        { displayname: "Luna", instagram: "luna.ig", telegram: "" },
      ),
    ).toEqual({ telegram_username: null });
  });
});
