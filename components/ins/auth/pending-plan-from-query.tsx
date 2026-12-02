"use client";

import { useEffect } from "react";
import { rememberPendingPlan } from "@/lib/onboarding/pending-plan";

/**
 * NO-TRIAL-1 (log §476): `/signup?plan=<id>` from a /precios card. The plan
 * waits in `localStorage` for «Elige tu plan», past the email confirmation.
 * Renders nothing.
 */
export function PendingPlanFromQuery({ plan }: { plan?: string }) {
  useEffect(() => {
    if (plan) rememberPendingPlan(plan);
  }, [plan]);
  return null;
}
