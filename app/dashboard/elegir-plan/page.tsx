import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SELLABLE_PLANS, resolveShownPromoPrice } from "@/app/pricing/plans-data";
import { getUsageSummary } from "@/lib/billing";
import { isInApp } from "@/lib/app-mode-server";
import { getFounderOffer } from "@/lib/stripe";
import { consoleMetadata } from "@/lib/seo/console-metadata";
import { needsPlanChoice } from "@/lib/billing/choose-plan";
import { isPendingPlanId } from "@/lib/onboarding/pending-plan";
import { ChoosePlan, type ChoosePlanOffer } from "@/components/billing/choose-plan";
import { signOut } from "../actions";

export const metadata: Metadata = consoleMetadata("Elige tu plan");

/**
 * NO-TRIAL-1 (log §476): la pantalla que ve una cuenta nueva antes de su
 * primer dominio. Sin prueba, para usar la consola hay que contratar.
 *
 * - Sin plan y sin dominios: elegir plan y pagar en Stripe.
 * - Vuelta de Stripe con el plan ya activo: «Ya tienes GenScore …» y al
 *   asistente de nuevo dominio (aquí se registra la compra).
 * - Vuelta de Stripe antes de que llegue el webhook: «Activando tu plan…»,
 *   que se refresca solo.
 * - Con plan, sin `?checkout=`: a la consola. Sin plan pero con dominios: a
 *   Ajustes, donde ya se elige plan desde la consola de solo lectura.
 */
export default async function ChoosePlanPage({
  searchParams
}: {
  searchParams: Promise<{ checkout?: string; plan?: string }>;
}) {
  const params = await searchParams;
  const usage = await getUsageSummary();
  const checkout = params.checkout === "success" || params.checkout === "cancelled" ? params.checkout : null;

  if (usage.planId !== "free") {
    if (checkout === "success") {
      const planName = SELLABLE_PLANS.find((p) => p.id === usage.planId)?.name ?? "GenScore";
      return <ChoosePlan state="paid" planName={planName} offers={[]} signOutAction={signOut} />;
    }
    redirect("/dashboard");
  }

  if (!needsPlanChoice(usage)) redirect("/dashboard/settings#plan");

  if (await isInApp()) {
    return <ChoosePlan state="in-app" offers={[]} signOutAction={signOut} />;
  }

  if (checkout === "success") {
    return <ChoosePlan state="activating" offers={[]} signOutAction={signOut} />;
  }

  const founder = await getFounderOffer();
  const offers: ChoosePlanOffer[] = SELLABLE_PLANS.filter((p) => p.id === "starter" || p.id === "pro").map((p) => ({
    id: p.id as ChoosePlanOffer["id"],
    name: p.name,
    price: p.price,
    promoPrice: resolveShownPromoPrice({ plan: p, promoPlanIds: founder.planIds })?.price ?? null,
    features: p.highlights.slice(0, 2)
  }));

  return (
    <ChoosePlan
      state="choose"
      offers={offers}
      initialPlan={isPendingPlanId(params.plan) ? params.plan : null}
      founderRemaining={founder.planIds.length > 0 ? founder.remaining : null}
      cancelled={checkout === "cancelled"}
      signOutAction={signOut}
    />
  );
}
