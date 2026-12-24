// Client-side check of a token's IP filter entries, with the backend's rules
// (spec 9.1): strict CIDR, a bare address gets /32 or /128, and an IPv4-mapped
// IPv6 range is refused in favour of its IPv4 range. The backend validates
// again; this only gives the error before the form is sent.

export type CidrResult =
  | { ok: true; value: string }
  | { ok: false; reason: "invalid" }
  | { ok: false; reason: "hostBits" | "mapped"; suggestion: string };

interface Address {
  bits: 32 | 128;
  value: bigint;
}

const OCTET = /^(0|[1-9]\d{0,2})$/;
const HEXTET = /^[0-9a-f]{1,4}$/;
const PREFIX = /^(0|[1-9]\d{0,2})$/;
// The top 96 bits of ::ffff:0:0/96, where IPv4-mapped addresses live.
const MAPPED_PREFIX = 0xffffn;

function parseIpv4(text: string): bigint | null {
  const parts = text.split(".");
  if (parts.length !== 4) return null;
  let value = 0n;
  for (const part of parts) {
    if (!OCTET.test(part) || Number(part) > 255) return null;
    value = (value << 8n) | BigInt(part);
  }
  return value;
}

function parseHextets(text: string): bigint[] | null {
  if (text === "") return [];
  const groups = text.split(":");
  const out: bigint[] = [];
  for (const [i, group] of groups.entries()) {
    // A dotted quad may end the address and counts as two groups.
    if (i === groups.length - 1 && group.includes(".")) {
      const v4 = parseIpv4(group);
      if (v4 === null) return null;
      out.push(v4 >> 16n, v4 & 0xffffn);
    } else if (HEXTET.test(group)) {
      out.push(BigInt(parseInt(group, 16)));
    } else {
      return null;
    }
  }
  return out;
}

function parseIpv6(text: string): bigint | null {
  const halves = text.split("::");
  if (halves.length > 2) return null;
  const head = parseHextets(halves[0]);
  const tail = halves.length === 2 ? parseHextets(halves[1]) : [];
  if (!head || !tail) return null;
  const missing = 8 - head.length - tail.length;
  if (halves.length === 2 ? missing < 1 : missing !== 0) return null;
  const groups = [...head, ...Array<bigint>(missing).fill(0n), ...tail];
  return groups.reduce((acc, g) => (acc << 16n) | g, 0n);
}

function parseAddress(text: string): Address | null {
  if (text.includes(":")) {
    const value = parseIpv6(text);
    return value === null ? null : { bits: 128, value };
  }
  const value = parseIpv4(text);
  return value === null ? null : { bits: 32, value };
}

function formatIpv4(value: bigint): string {
  return [24n, 16n, 8n, 0n].map((s) => String((value >> s) & 0xffn)).join(".");
}

/** The compressed form Python's ipaddress prints: the first longest zero run becomes "::". */
function formatIpv6(value: bigint): string {
  const groups = Array.from({ length: 8 }, (_, i) =>
    Number((value >> BigInt((7 - i) * 16)) & 0xffffn),
  );
  let best = { start: -1, length: 0 };
  let run = { start: -1, length: 0 };
  for (const [i, g] of groups.entries()) {
    if (g === 0) {
      run =
        run.start === -1
          ? { start: i, length: 1 }
          : { ...run, length: run.length + 1 };
      if (run.length > best.length) best = run;
    } else {
      run = { start: -1, length: 0 };
    }
  }
  const hex = groups.map((g) => g.toString(16));
  if (best.length < 2) return hex.join(":");
  const head = hex.slice(0, best.start).join(":");
  const tail = hex.slice(best.start + best.length).join(":");
  return `${head}::${tail}`;
}

function format({ bits, value }: Address, prefix: number): string {
  const address = bits === 32 ? formatIpv4(value) : formatIpv6(value);
  return `${address}/${prefix}`;
}

/** Checks one entry as the user typed it and gives the text to send. */
export function parseCidr(raw: string): CidrResult {
  const text = raw.trim().toLowerCase();
  const [addressText, prefixText, ...rest] = text.split("/");
  if (rest.length > 0) return { ok: false, reason: "invalid" };
  const address = parseAddress(addressText);
  if (!address) return { ok: false, reason: "invalid" };
  let prefix: number = address.bits;
  if (prefixText !== undefined) {
    if (!PREFIX.test(prefixText)) return { ok: false, reason: "invalid" };
    prefix = Number(prefixText);
    if (prefix > address.bits) return { ok: false, reason: "invalid" };
  }

  const hostBits = BigInt(address.bits - prefix);
  const network = (address.value >> hostBits) << hostBits;

  if (
    address.bits === 128 &&
    prefix >= 96 &&
    network >> 32n === MAPPED_PREFIX
  ) {
    const v4 = { bits: 32, value: network & 0xffffffffn } as const;
    return { ok: false, reason: "mapped", suggestion: format(v4, prefix - 96) };
  }
  if (network !== address.value) {
    return {
      ok: false,
      reason: "hostBits",
      suggestion: format({ bits: address.bits, value: network }, prefix),
    };
  }
  return { ok: true, value: format(address, prefix) };
}
