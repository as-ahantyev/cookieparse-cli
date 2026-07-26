import test from "node:test";
import assert from "node:assert/strict";

import {
  flagSummary,
  formatTable,
  parseSetCookie,
  splitAttributes,
  toJsonl,
} from "../src/parse.ts";

test("splits attributes outside quotes", () => {
  assert.deepEqual(splitAttributes('a=1; note="x;y"; b=2'), ["a=1", 'note="x;y"', "b=2"]);
});

test("reads name and value", () => {
  const cookie = parseSetCookie("session=abc123");
  assert.ok(cookie);
  assert.equal(cookie.name, "session");
  assert.equal(cookie.value, "abc123");
  assert.equal(cookie.expires, null);
});

test("collects flags", () => {
  const cookie = parseSetCookie("id=1; Secure; HttpOnly; SameSite=Strict; Partitioned");
  assert.ok(cookie);
  assert.equal(cookie.flags.secure, true);
  assert.equal(cookie.flags.httpOnly, true);
  assert.equal(cookie.flags.partitioned, true);
  assert.equal(cookie.sameSite, "strict");
  assert.equal(flagSummary(cookie), "secure,httpOnly,partitioned,sameSite=strict");
});

test("parses domain, path and max-age", () => {
  const cookie = parseSetCookie("id=1; Domain=shop.test; Path=/app; Max-Age=600");
  assert.ok(cookie);
  assert.equal(cookie.domain, "shop.test");
  assert.equal(cookie.path, "/app");
  assert.equal(cookie.maxAge, 600);
});

test("normalises expires to iso", () => {
  const cookie = parseSetCookie("id=1; Expires=Wed, 21 Oct 2026 07:28:00 GMT");
  assert.ok(cookie);
  assert.equal(cookie.expires, "2026-10-21T07:28:00.000Z");
});

test("keeps unknown attributes", () => {
  const cookie = parseSetCookie("id=1; Priority=High");
  assert.ok(cookie);
  assert.deepEqual(cookie.unknown, ["Priority=High"]);
});

test("rejects headers without a pair", () => {
  assert.equal(parseSetCookie("   "), null);
  assert.equal(parseSetCookie("novalue"), null);
});

test("formats a table with a header row", () => {
  const cookie = parseSetCookie("id=1; Secure");
  assert.ok(cookie);
  const lines = formatTable([cookie]);
  assert.match(lines[0], /^name\s+value/);
  assert.match(lines[1], /^id\s+1/);
});

test("serialises to jsonl", () => {
  const cookie = parseSetCookie("id=1");
  assert.ok(cookie);
  const [line] = toJsonl([cookie]);
  assert.equal(JSON.parse(line).name, "id");
});
