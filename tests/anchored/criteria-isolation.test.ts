// Guard for the anchored criteria registry, not a criterion of any use case.
//
// Every row in docs/context/anchored-criteria.md promises that its command is
// evidence for one criterion. `vitest -t <pattern>` matches a substring of a
// test's full name, which is its suite names joined to its own name. So a suite
// named "UC-1 save availability (AC-1 to AC-7)" makes `-t "AC-1"` match every
// test in the block, and that command's exit code then means "all seven passed"
// rather than "AC-1 passed". Six UC-1 commands carried that defect, and UC-6
// shipped it in two commands before VERIFY caught it (#84).
//
// This test holds the invariant where a run can see it: each AC identifier must
// resolve to exactly one test. Put an AC range in a suite name and this fails.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ANCHORED_DIR = path.join(process.cwd(), "tests", "anchored");

// Files named uc-<n>-*.test.* hold the criteria. This guard is not one of them.
const criteriaFiles = readdirSync(ANCHORED_DIR)
  .filter((name) => /^uc-\d+-.*\.test\.tsx?$/.test(name))
  .sort();

/**
 * The full names vitest matches `-t` against. Suites here are never nested, so
 * each `it` belongs to the nearest `describe` above it. A nested suite would
 * need a real parser; add one when the first nested suite appears.
 */
const fullTestNames = (source: string): string[] => {
  const names: string[] = [];
  let suite = "";
  for (const line of source.split("\n")) {
    // Either quote: a name that contains a double-quoted phrase is single-quoted (#241 VERIFY F4).
    const openSuite = /^\s*describe\(\s*(["'])(.+?)\1/.exec(line);
    if (openSuite?.[2]) {
      suite = openSuite[2];
      continue;
    }
    const test = /^\s*it\(\s*(["'])(.+?)\1/.exec(line);
    if (test?.[2]) {
      names.push(`${suite} > ${test[2]}`);
    }
  }
  return names;
};

const acIdsIn = (names: string[]): string[] => {
  const ids = new Set<string>();
  for (const name of names) {
    const own = /^AC-(\d+)\b/.exec(name.split(" > ")[1] ?? "");
    if (own) ids.add(`AC-${own[1]}`);
  }
  return [...ids].sort((a, b) => Number(a.slice(3)) - Number(b.slice(3)));
};

describe("anchored criteria isolation", () => {
  it("finds the criteria files", () => {
    expect(criteriaFiles.length).toBeGreaterThan(0);
  });

  for (const file of criteriaFiles) {
    const names = fullTestNames(readFileSync(path.join(ANCHORED_DIR, file), "utf8"));

    // A criteria file may also hold supporting unit tests that are not criteria
    // — uc-2 tests `authorizeCronRequest` directly. That is legitimate, so this
    // guard does not require every test to be named after a criterion. It does
    // catch a supporting test whose name contains an AC identifier, because that
    // would make the criterion's own command select two tests.
    it(`${file} resolves each criterion to exactly one test`, () => {
      expect(names.length).toBeGreaterThan(0);
      const ids = acIdsIn(names);
      expect(ids.length).toBeGreaterThan(0);

      // The substring match vitest itself performs, so a pass here means the
      // registry command for that criterion selects one test.
      const collisions = ids
        .map((id) => ({ id, matches: names.filter((n) => n.includes(id)) }))
        .filter(({ matches }) => matches.length !== 1);

      expect(
        collisions.map(({ id, matches }) => `${id} matches ${matches.length}`)
      ).toEqual([]);
    });
  }
});
