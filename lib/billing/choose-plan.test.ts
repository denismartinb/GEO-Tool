import { describe, expect, it } from "vitest";
import { needsPlanChoice } from "./choose-plan";

describe("needsPlanChoice", () => {
  it("sends a new account without plan and without domains to «Elige tu plan»", () => {
    expect(needsPlanChoice({ planId: "free", projectCount: 0 })).toBe(true);
  });

  it("keeps an old trial or a cancelled subscription with data in its read-only console", () => {
    expect(needsPlanChoice({ planId: "free", projectCount: 2 })).toBe(false);
  });

  it("never gates an account with a plan, even before its first domain", () => {
    for (const planId of ["starter", "pro", "agency"]) {
      expect(needsPlanChoice({ planId, projectCount: 0 })).toBe(false);
    }
  });
});
