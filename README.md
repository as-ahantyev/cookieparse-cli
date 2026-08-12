# cookieparse-cli

Read `Set-Cookie` headers from a text file and print them as a table. It is a
quick way to see exactly what a server asks the browser to store, without
digging through devtools.

## Quick start

Write one header per line into `headers.txt`:

```
session=abc123; Path=/; HttpOnly; Secure; SameSite=Lax
theme=dark; Max-Age=3600; Expires=Wed, 21 Oct 2026 07:28:00 GMT
```

Then run the CLI:

```sh
node --experimental-strip-types src/cli.ts headers.txt
```

The table looks like this:

```
name     value   domain  path  expires                    flags
session  abc123  -       /     -                          secure,httpOnly,sameSite=lax
theme    dark    -       -     2026-10-21T07:28:00.000Z   -
```

Empty lines and lines starting with `#` are skipped, so you can paste a whole
header dump and comment parts out.

## Options

| flag      | effect                                        |
| --------- | --------------------------------------------- |
| `--jsonl` | one JSON object per cookie instead of a table |
| `--help`  | print usage and exit                          |

Exit codes: `0` on success, `1` when the file cannot be read, `2` for bad
arguments.

## JSONL mode

`--jsonl` prints one object per line, which is handy for piping into `jq` or
loading from another script:

```sh
node --experimental-strip-types src/cli.ts headers.txt --jsonl
```

Every object carries `name`, `value`, `domain`, `path`, `expires` (ISO 8601 or
`null`), `maxAge`, `sameSite`, a `flags` object and any `unknown` attributes.

## How it works

`src/parse.ts` splits each header on semicolons while respecting double quotes,
then reads the first pair as the cookie name and value. The remaining
attributes are matched case-insensitively; `Expires` is normalised with
`Date.parse`, and anything unrecognised is kept in `unknown` instead of being
dropped. `src/cli.ts` handles the file, the flags and the two output formats.

## Project layout and tests

```
src/parse.ts        header parsing and table/jsonl rendering
src/cli.ts          argument handling and the entry point
tests/parse.test.ts parser cases
tests/cli.test.ts   command line cases
```

Run the suite with:

```sh
npm test
```

The tests use `node:test`, so there is nothing to install first.

## Known limits

- Only the `Set-Cookie` header format is understood, not `Cookie` request
  headers.
- Values are printed verbatim, including surrounding quotes.
- An unreadable `Expires` date becomes `null` in the table and the JSONL
  output.
