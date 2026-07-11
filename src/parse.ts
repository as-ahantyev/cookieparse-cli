export type CookieFlags = {
  secure: boolean;
  httpOnly: boolean;
  partitioned: boolean;
};

export type ParsedCookie = {
  name: string;
  value: string;
  domain: string | null;
  path: string | null;
  expires: string | null;
  maxAge: number | null;
  sameSite: string | null;
  flags: CookieFlags;
  unknown: string[];
  raw: string;
};

const KNOWN_ATTRIBUTES: string[] = [
  "domain",
  "path",
  "expires",
  "max-age",
  "samesite",
  "secure",
  "httponly",
  "partitioned",
];

export function splitAttributes(header: string): string[] {
  const parts: string[] = [];
  let current = "";
  let quoted = false;
  for (const char of header) {
    if (char === '"') {
      quoted = !quoted;
      current += char;
      continue;
    }
    if (char === ";" && !quoted) {
      parts.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  parts.push(current);
  return parts.map((part) => part.trim()).filter((part) => part.length > 0);
}

function parseMaxAge(raw: string): number | null {
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) ? value : null;
}

function parseExpiry(raw: string): string | null {
  const stamp = Date.parse(raw);
  if (Number.isNaN(stamp)) return null;
  return new Date(stamp).toISOString();
}

export function parseSetCookie(header: string): ParsedCookie | null {
  const trimmed = header.trim();
  if (trimmed.length === 0) return null;
  const parts = splitAttributes(trimmed);
  if (parts.length === 0) return null;
  const pair = parts[0];
  const splitAt = pair.indexOf("=");
  if (splitAt <= 0) return null;
  const name = pair.slice(0, splitAt).trim();
  const value = pair.slice(splitAt + 1).trim();
  if (name.length === 0) return null;
  const cookie: ParsedCookie = {
    name,
    value,
    domain: null,
    path: null,
    expires: null,
    maxAge: null,
    sameSite: null,
    flags: { secure: false, httpOnly: false, partitioned: false },
    unknown: [],
    raw: trimmed,
  };
  for (const attribute of parts.slice(1)) {
    const eq = attribute.indexOf("=");
    const key = (eq === -1 ? attribute : attribute.slice(0, eq)).trim().toLowerCase();
    const val = eq === -1 ? "" : attribute.slice(eq + 1).trim();
    if (!KNOWN_ATTRIBUTES.includes(key)) {
      cookie.unknown.push(attribute);
      continue;
    }
    if (key === "secure") cookie.flags.secure = true;
    else if (key === "httponly") cookie.flags.httpOnly = true;
    else if (key === "partitioned") cookie.flags.partitioned = true;
    else if (key === "domain") cookie.domain = val.toLowerCase() || null;
    else if (key === "path") cookie.path = val || null;
    else if (key === "expires") cookie.expires = parseExpiry(val);
    else if (key === "max-age") cookie.maxAge = parseMaxAge(val);
    else if (key === "samesite") cookie.sameSite = val.toLowerCase() || null;
  }
  return cookie;
}

export function flagSummary(cookie: ParsedCookie): string {
  const flags: string[] = [];
  if (cookie.flags.secure) flags.push("secure");
  if (cookie.flags.httpOnly) flags.push("httpOnly");
  if (cookie.flags.partitioned) flags.push("partitioned");
  if (cookie.sameSite !== null) flags.push(`sameSite=${cookie.sameSite}`);
  return flags.length === 0 ? "-" : flags.join(",");
}

const COLUMNS: string[] = ["name", "value", "domain", "path", "expires", "flags"];

function cell(cookie: ParsedCookie, column: string): string {
  if (column === "name") return cookie.name;
  if (column === "value") return cookie.value;
  if (column === "domain") return cookie.domain ?? "-";
  if (column === "path") return cookie.path ?? "-";
  if (column === "expires") return cookie.expires ?? "-";
  return flagSummary(cookie);
}

export function formatTable(cookies: ParsedCookie[]): string[] {
  const rows = cookies.map((cookie) => COLUMNS.map((column) => cell(cookie, column)));
  const widths = COLUMNS.map((column, index) => {
    return rows.reduce((max, row) => Math.max(max, row[index].length), column.length);
  });
  const render = (row: string[]): string =>
    row.map((value, index) => value.padEnd(widths[index])).join("  ").trimEnd();
  return [render(COLUMNS), ...rows.map(render)];
}

export function toJsonl(cookies: ParsedCookie[]): string[] {
  return cookies.map((cookie) => JSON.stringify(cookie));
}
