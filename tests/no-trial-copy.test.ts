import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * NO-TRIAL-1 (log §476). Since 2026-12-02 GenScore has no 7-day Pro trial:
 * a new account picks a plan and pays before using the console. Public copy
 * that still offers the trial would promise something signup no longer gives.
 *
 * The lifecycle emails and account notices of accounts that were already on
 * a trial that day keep talking about their trial until it ends (founder,
 * option A), so `lib/email/lifecycle/` and `lib/notifications/` are left out.
 * Comments are skipped: history may name the old offer.
 */
const ROOTS = ["app", "components", "lib", "docs/chrome-extension/prueba/extension", "docs/wordpress-plugin/genscore/assets"];
const SKIP = [/node_modules/, /\.test\.tsx?$/, /lib\/email\/lifecycle\//, /lib\/notifications\//, /\/vendor\//];
const OFFER =
  /prueba(lo)? (genscore )?pro 7 días|7 días de pro gratis|prueba de pro de 7 días|probar pro gratis|pruébalo 7 días|empezar gratis con pro|7-day pro trial/i;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (SKIP.some((re) => re.test(path))) return [];
    if (statSync(path).isDirectory()) return files(path);
    return /\.(tsx?|mdx|js)$/.test(name) ? [path] : [];
  });
}

function withoutComments(source: string): string {
  return source
    .split("\n")
    .filter((line) => !/^\s*(\*|\/\/|\/\*)/.test(line))
    .join("\n");
}

describe("NO-TRIAL-1 · no public copy offers the old trial", () => {
  it("no page, component, MCP text, extension or plugin offers 7 free days of Pro", () => {
    const offenders = ROOTS.flatMap(files).filter((file) => OFFER.test(withoutComments(readFileSync(file, "utf8"))));
    expect(offenders).toEqual([]);
  });
});
