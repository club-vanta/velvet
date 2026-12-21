import { describe, expect, it } from "vitest";
import { deviceSupport, isIos, isStandalone } from "./pushSupport";

const IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Version/17.4 Mobile/15E148 Safari/604.1";
const ANDROID_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36";
const FIREFOX_UA =
  "Mozilla/5.0 (X11; Linux x86_64; rv:125.0) Gecko/20100101 Firefox/125.0";
const noMedia = () => ({ matches: false });

describe("isIos", () => {
  it("detects iPhone, iPad and iPod user agents", () => {
    expect(isIos({ userAgent: IPHONE_UA })).toBe(true);
    expect(isIos({ userAgent: "Mozilla/5.0 (iPad; CPU OS 17_4)" })).toBe(true);
    expect(isIos({ userAgent: "Mozilla/5.0 (iPod touch)" })).toBe(true);
  });

  it("detects an iPad that reports itself as a Mac", () => {
    const mac = { userAgent: "Mozilla/5.0 (Macintosh)", platform: "MacIntel" };
    expect(isIos({ ...mac, maxTouchPoints: 5 })).toBe(true);
    expect(isIos({ ...mac, maxTouchPoints: 0 })).toBe(false);
  });

  it("is false for Android", () => {
    expect(isIos({ userAgent: ANDROID_UA })).toBe(false);
  });
});

describe("isStandalone", () => {
  it("reads display-mode or navigator.standalone", () => {
    const navigator = { userAgent: IPHONE_UA };
    expect(
      isStandalone({ navigator, matchMedia: () => ({ matches: true }) }),
    ).toBe(true);
    expect(
      isStandalone({
        navigator: { ...navigator, standalone: true },
        matchMedia: noMedia,
      }),
    ).toBe(true);
    expect(isStandalone({ navigator, matchMedia: noMedia })).toBe(false);
  });
});

describe("deviceSupport", () => {
  it("is supported on Chrome for Android", () => {
    expect(
      deviceSupport({
        navigator: { userAgent: ANDROID_UA, serviceWorker: {} },
        matchMedia: noMedia,
        PushManager: class {},
        Notification: class {},
      }),
    ).toBe("supported");
  });

  it("needs an install on iPhone in Safari", () => {
    expect(
      deviceSupport({
        navigator: { userAgent: IPHONE_UA, serviceWorker: {} },
        matchMedia: noMedia,
        Notification: class {},
      }),
    ).toBe("needs-install");
  });

  it("is supported on an installed iPhone", () => {
    expect(
      deviceSupport({
        navigator: {
          userAgent: IPHONE_UA,
          serviceWorker: {},
          standalone: true,
        },
        matchMedia: noMedia,
        PushManager: class {},
        Notification: class {},
      }),
    ).toBe("supported");
  });

  it("needs an install on an iPad that says it is a Mac", () => {
    expect(
      deviceSupport({
        navigator: {
          userAgent: "Mozilla/5.0 (Macintosh)",
          platform: "MacIntel",
          maxTouchPoints: 5,
          serviceWorker: {},
        },
        matchMedia: noMedia,
      }),
    ).toBe("needs-install");
  });

  it("is unsupported on Firefox without PushManager", () => {
    expect(
      deviceSupport({
        navigator: { userAgent: FIREFOX_UA, serviceWorker: {} },
        matchMedia: noMedia,
        Notification: class {},
      }),
    ).toBe("unsupported");
  });
});
