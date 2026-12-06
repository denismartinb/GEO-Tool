import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getPlanForUser } from "@/lib/billing";
import { CHOOSE_PLAN_PATH, needsPlanChoice } from "@/lib/billing/choose-plan";

export default async function DashboardPage() {
  const { supabase, user } = await requireUser();
  // NO-TRIAL-1 (log §476) + NO-FREE-CONSOLE-1 (log §477): without a plan the
  // only stop is «Elige tu plan», with or without domains.
  const plan = await getPlanForUser(supabase, user.id);
  if (needsPlanChoice({ planId: plan.id })) redirect(CHOOSE_PLAN_PATH);

  const { data: project } = await supabase
    .from("projects")
    .select("id")
    .eq("is_archived", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (project) redirect(`/dashboard/projects/${project.id}`);

  redirect("/dashboard/projects/new");
}
