import { redirectWithoutPlan } from "@/lib/billing/require-plan";

/**
 * NO-FREE-CONSOLE-1 (log §477): every screen of a domain closes without a
 * plan. The data stays; «Elige tu plan» lists the domains and paying reopens
 * them as they were.
 */
export default async function ProjectLayout({ children }: { children: React.ReactNode }) {
  await redirectWithoutPlan();
  return <>{children}</>;
}
