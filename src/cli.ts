import { readFileSync } from "node:fs";

import { formatTable, parseSetCookie, toJsonl, type ParsedCookie } from "./parse.ts";

const USAGE = [
  "usage: cookieparse <headers.txt> [--jsonl]",
  "",
  "Each line of the file should hold one Set-Cookie header value.",
  "Flags:",
  "  --jsonl   print one JSON object per cookie instead of a table",
  "  --help    show this message",
].join("\n");

export type Options = {
  file: string | null;
  jsonl: boolean;
  help: boolean;
};

export function parseArgs(argv: string[]): Options {
  const options: Options = { file: null, jsonl: false, help: false };
  for (const arg of argv) {
    if (arg === "--jsonl") {
      options.jsonl = true;
    } else if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown flag: ${arg}`);
    } else if (options.file === null) {
      options.file = arg;
    } else {
      throw new Error(`unexpected argument: ${arg}`);
    }
  }
  return options;
}

export function collectHeaders(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
}

export function run(
  argv: string[],
  read: (path: string) => string,
  out: (line: string) => void,
): number {
  let options: Options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    out(String(error instanceof Error ? error.message : error));
    out(USAGE);
    return 2;
  }
  if (options.help) {
    out(USAGE);
    return 0;
  }
  if (options.file === null) {
    out("missing headers file");
    out(USAGE);
    return 2;
  }
  let text: string;
  try {
    text = read(options.file);
  } catch {
    out(`could not read ${options.file}`);
    return 1;
  }
  const cookies: ParsedCookie[] = [];
  for (const header of collectHeaders(text)) {
    const cookie = parseSetCookie(header);
    if (cookie === null) {
      out(`skipped malformed header: ${header}`);
      continue;
    }
    cookies.push(cookie);
  }
  const lines = options.jsonl ? toJsonl(cookies) : formatTable(cookies);
  for (const line of lines) out(line);
  return 0;
}

export function main(argv: string[]): number {
  return run(argv, (path) => readFileSync(path, "utf8"), (line) => console.log(line));
}

const entry = process.argv[1];
if (entry !== undefined && entry.endsWith("cli.ts")) {
  process.exitCode = main(process.argv.slice(2));
}
