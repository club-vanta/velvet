import { describe, expect, it } from "vitest";
import { parseCidr } from "./ipFilter";

describe("parseCidr", () => {
  it.each([
    ["203.0.113.7", "203.0.113.7/32"],
    [" 203.0.113.7 ", "203.0.113.7/32"],
    ["10.0.0.0/8", "10.0.0.0/8"],
    ["0.0.0.0/0", "0.0.0.0/0"],
    ["2001:DB8::1", "2001:db8::1/128"],
    ["2001:db8::/32", "2001:db8::/32"],
    ["2001:0db8:0000:0000:0000:0000:0000:0001", "2001:db8::1/128"],
    ["2001:db8:0:0:1:0:0:1", "2001:db8::1:0:0:1/128"],
    ["::", "::/128"],
    ["::1", "::1/128"],
    ["fe80::/10", "fe80::/10"],
    ["2a06:98c0:3600::103", "2a06:98c0:3600::103/128"],
  ])("accepts %s as %s", (input, value) => {
    expect(parseCidr(input)).toEqual({ ok: true, value });
  });

  it.each([
    ["10.0.0.5/24", "10.0.0.0/24"],
    ["192.168.1.1/16", "192.168.0.0/16"],
    ["2001:db8::1/64", "2001:db8::/64"],
  ])("refuses %s with host bits and suggests %s", (input, suggestion) => {
    expect(parseCidr(input)).toEqual({
      ok: false,
      reason: "hostBits",
      suggestion,
    });
  });

  it.each([
    ["::ffff:1.2.3.4", "1.2.3.4/32"],
    ["::ffff:1.2.3.0/120", "1.2.3.0/24"],
    ["::ffff:0:0/96", "0.0.0.0/0"],
  ])("refuses the IPv4-mapped %s and suggests %s", (input, suggestion) => {
    expect(parseCidr(input)).toEqual({
      ok: false,
      reason: "mapped",
      suggestion,
    });
  });

  it.each([
    "",
    "abc",
    "256.1.1.1",
    "1.2.3",
    "1.2.3.4.5",
    "01.2.3.4",
    "1.2.3.4/33",
    "1.2.3.4/",
    "1.2.3.4/08",
    "2001:db8::/129",
    "1::2::3",
    "12345::",
    "1:2:3:4:5:6:7:8:9",
    "fe80::1%eth0",
  ])("refuses %s as invalid", (input) => {
    expect(parseCidr(input)).toEqual({ ok: false, reason: "invalid" });
  });
});
