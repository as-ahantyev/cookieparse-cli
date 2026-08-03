import test from "node:test";
import assert from "node:assert/strict";

import { collectHeaders, parseArgs, run } from "../src/cli.ts";

test("collects header lines and drops comments", () => {
  const text = "# note\nsession=abc\n\nother=1\n";
  assert.deepEqual(collectHeaders(text), ["session=abc", "other=1"]);
});

test("parses the jsonl flag", () => {
  const options = parseArgs(["headers.txt", "--jsonl"]);
  assert.equal(options.file, "headers.txt");
  assert.equal(options.jsonl, true);
});

test("rejects unknown flags", () => {
  assert.throws(() => parseArgs(["--bogus"]), /unknown flag/);
});

test("prints a table for a small file", () => {
  const lines: string[] = [];
  const code = run(["headers.txt"], () => "session=abc; Secure\n", (line) => lines.push(line));
  assert.equal(code, 0);
  assert.match(lines[0], /^name/);
  assert.match(lines[1], /^session/);
});

test("prints one json object per cookie", () => {
  const lines: string[] = [];
  const code = run(["headers.txt", "--jsonl"], () => "a=1\nb=2\n", (line) => lines.push(line));
  assert.equal(code, 0);
  assert.equal(lines.length, 2);
  assert.equal(JSON.parse(lines[1]).name, "b");
});

test("reports a missing file", () => {
  const lines: string[] = [];
  const code = run(
    ["headers.txt"],
    () => {
      throw new Error("nope");
    },
    (line) => lines.push(line),
  );
  assert.equal(code, 1);
  assert.equal(lines[0], "could not read headers.txt");
});
