import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * NO-FREE-CONSOLE-1 (log §477): an account without a plan has no console,
 * not even read-only. Every consulting route closes; Ajustes and «Elige tu
 * plan» stay open.
 */
const read = (p: string) => readFileSync(p, "utf8");

describe("NO-FREE-CONSOLE-1", () => {
  it("closes every screen of a domain and the account-wide consulting screens", () => {
    for (const file of [
      "app/dashboard/projects/[projectId]/layout.tsx",
      "app/dashboard/domains/page.tsx",
      "app/dashboard/notifications/page.tsx"
    ]) {
      expect(read(file), file).toContain("redirectWithoutPlan()");
    }
    expect(read("app/dashboard/page.tsx")).toMatch(/needsPlanChoice\(\{ planId: plan\.id \}\)\) redirect\(CHOOSE_PLAN_PATH\)/);
  });

  it("keeps Ajustes and «Elige tu plan» open", () => {
    for (const file of ["app/dashboard/settings/page.tsx", "app/dashboard/elegir-plan/page.tsx"]) {
      expect(read(file), file).not.toContain("redirectWithoutPlan");
    }
  });

  it("retires the read-only pieces", () => {
    expect(existsSync("components/ins/trial-ended.tsx")).toBe(false);
    expect(read("components/ins/shell.tsx")).not.toMatch(/TrialEnded/);
  });

  it("no longer tells anyone their account is read-only", () => {
    for (const file of [
      "lib/email/transactional.ts",
      "lib/notifications/account-notice.ts",
      "lib/notifications/render.ts",
      "components/billing/plan-billing-section.tsx",
      "components/settings/in-app-plan.tsx",
      "app/pricing/plans-data.ts",
      "lib/mcp/format.ts"
    ]) {
      expect(read(file), file).not.toMatch(/(pasa|pasará|está|ha pasado) a solo lectura|está en solo lectura|"Solo lectura"/);
    }
  });

  it("the extension no longer promises a free account", () => {
    const panel = read("docs/chrome-extension/prueba/extension/panel.js");
    expect(panel).not.toMatch(/Identifícate gratis|gratis con tu cuenta/);
    expect(panel).toContain('r.status === 402 ? "noplan"');
  });
});
