import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getPlanForUser } from "@/lib/billing";
import { CHOOSE_PLAN_PATH, needsPlanChoice } from "@/lib/billing/choose-plan";

export default async function DashboardPage() {
  const { supabase, user } = await requireUser();
  const { data: project } = await supabase
    .from("projects")
    .select("id")
    .eq("is_archived", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (project) redirect(`/dashboard/projects/${project.id}`);

  // NO-TRIAL-1 (log §476): without a trial a new account has no plan, and its
  // first stop is «Elige tu plan», not the new-domain wizard it cannot use.
  const plan = await getPlanForUser(supabase, user.id);
  redirect(needsPlanChoice({ planId: plan.id, projectCount: 0 }) ? CHOOSE_PLAN_PATH : "/dashboard/projects/new");
}
