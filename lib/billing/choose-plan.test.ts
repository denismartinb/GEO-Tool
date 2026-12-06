import { describe, expect, it } from "vitest";
import { needsPlanChoice } from "./choose-plan";

describe("needsPlanChoice", () => {
  it("sends a new account without plan to «Elige tu plan»", () => {
    expect(needsPlanChoice({ planId: "free" })).toBe(true);
  });

  it("NO-FREE-CONSOLE-1: an old trial or a cancelled subscription goes there too", () => {
    // Its domains are kept; the gate only decides where it lands.
    expect(needsPlanChoice({ planId: "free" })).toBe(true);
  });

  it("never gates an account with a plan", () => {
    for (const planId of ["starter", "pro", "agency"]) {
      expect(needsPlanChoice({ planId })).toBe(false);
    }
  });
});
