import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getPlanForUser } from "@/lib/billing";
import { CHOOSE_PLAN_PATH, needsPlanChoice } from "@/lib/billing/choose-plan";

/**
 * NO-FREE-CONSOLE-1 (log §477): the console's screens close for an account
 * without a plan. Called by every consulting route (project screens, domains,
 * notifications); Ajustes and «Elige tu plan» do not call it. Reads the
 * effective plan through `getPlanForUser`, memoized per request, so the
 * layout and the page share one read.
 */
export async function redirectWithoutPlan(): Promise<void> {
  const { supabase, user } = await requireUser();
  const plan = await getPlanForUser(supabase, user.id);
  if (needsPlanChoice({ planId: plan.id })) redirect(CHOOSE_PLAN_PATH);
}
