// Guard for the test suites, not a criterion of any use case (like criteria-isolation).
//
// The test database is shared with staging (#239). Until 2026-12-30,
// src/app/api/jobs/expire-offers/route.test.ts emptied `shops` and `user` before every
// test, so each full run wiped every shop and user on staging: the cloned production shops,
// the #230 recorder shop and the TC1–TC3 data all went that way.
//
// This guard fails on any test or test helper that deletes or updates a whole table: a
// `.delete(table)` or `.update(table).set(...)` with no `.where`, or a raw TRUNCATE or
// unconditioned DELETE FROM. Scope every write to rows the test created.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOTS = ["src", "tests"];
const IS_TEST_FILE = /\.(test|spec)\.tsx?$/;

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    if (name === "node_modules" || name.startsWith(".")) return [];
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });

const testFiles = (): string[] =>
  ROOTS.flatMap((root) => walk(path.join(process.cwd(), root)))
    .filter((file) => IS_TEST_FILE.test(file) || /[\\/]src[\\/]test[\\/]/.test(file))
    .filter((file) => !file.endsWith("no-unscoped-test-writes.test.ts"));

/** End index of the call whose opening parenthesis is at `open`. */
const closeOf = (source: string, open: number): number => {
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === "(") depth += 1;
    if (source[i] === ")") {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return source.length;
};

const unscopedWrites = (source: string): string[] => {
  const found: string[] = [];
  const line = (index: number) => source.slice(0, index).split("\n").length;

  for (const m of source.matchAll(/\b(?:db|tx|client)\s*\.\s*delete\(\s*([A-Za-z_.]+)\s*\)(?!\s*\.\s*where)/g)) {
    found.push(`line ${line(m.index ?? 0)}: delete(${m[1]}) with no where`);
  }
  for (const m of source.matchAll(/\b(?:db|tx)\s*\.\s*update\(\s*([A-Za-z_.]+)\s*\)\s*\.\s*set\(/g)) {
    const setOpen = (m.index ?? 0) + m[0].length - 1;
    const after = source.slice(closeOf(source, setOpen), closeOf(source, setOpen) + 40);
    if (!/^\s*\.\s*where/.test(after)) {
      found.push(`line ${line(m.index ?? 0)}: update(${m[1]}).set(...) with no where`);
    }
  }
  for (const m of source.matchAll(/\btruncate\s+(?:table\s+)?["`]?[a-z_]+/gi)) {
    found.push(`line ${line(m.index ?? 0)}: ${m[0]}`);
  }
  for (const m of source.matchAll(/\bdelete\s+from\s+"?[a-z_]+"?\s*(?:;|`|\))/gi)) {
    found.push(`line ${line(m.index ?? 0)}: ${m[0].trim()} with no where`);
  }
  return found;
};

describe("test suites never write to a whole table (#239)", () => {
  it("finds the test files it guards", () => {
    expect(testFiles().length).toBeGreaterThan(50);
  });

  it("no test or test helper deletes or updates a whole table", () => {
    const offences = testFiles().flatMap((file) =>
      unscopedWrites(readFileSync(file, "utf-8")).map(
        (hit) => `${path.relative(process.cwd(), file)} ${hit}`
      )
    );
    expect(offences).toEqual([]);
  });

  it("catches the shape that wiped staging", () => {
    expect(unscopedWrites("await db.delete(shops);\nawait db.delete(user);")).toHaveLength(2);
    expect(unscopedWrites("await db.delete(shops).where(eq(shops.ownerUserId, id));")).toEqual([]);
    expect(unscopedWrites("await db.update(shops).set({ name: 'x' });")).toHaveLength(1);
    expect(unscopedWrites("await db.update(shops).set({ name: 'x' }).where(eq(shops.id, id));")).toEqual([]);
  });
});
