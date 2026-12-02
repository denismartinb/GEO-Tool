import Link from "next/link";
import { redirect } from "next/navigation";
import "@/app/ins/tokens.css";
import "@/app/ins/components.css";
import "@/app/ins/auth.css";
import { AuthHead, AuthPage } from "@/components/ins/auth/page";
import { EntryForm } from "@/components/ins/auth/entry-form";
import { PendingDomainFromQuery } from "@/components/ins/auth/pending-domain-from-query";
import { PendingPlanFromQuery } from "@/components/ins/auth/pending-plan-from-query";
import { SELLABLE_PLANS, resolveShownPromoPrice } from "@/app/pricing/plans-data";
import { getFounderOffer } from "@/lib/stripe";
import { isPendingPlanId } from "@/lib/onboarding/pending-plan";
import { createClient } from "@/lib/supabase/server";
import { signInWithGoogle } from "@/app/login/actions";
import { signup } from "./actions";
import type { Metadata } from "next";

/**
 * SEO-POS-1 (T10). Pantalla de acceso: contenido fino, sin valor de búsqueda y
 * duplicada en título con el resto del sitio. `robots.ts` solo excluía
 * /dashboard, /api y /auth, así que estas eran rastreables e indexables pese a
 * estar enlazadas desde todos los shells de marketing. `follow: true` porque
 * los enlaces de la página sí deben seguir repartiendo autoridad.
 */
export const metadata: Metadata = {
  title: "Crear cuenta · GenScore",
  robots: { index: false, follow: true }
};


export default async function SignupPage({ searchParams }: { searchParams: Promise<{ error?: string; dominio?: string | string[]; plan?: string | string[] }> }) {
  const params = await searchParams;

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  // NO-TRIAL-1 (log §476): the plan picked on /precios travels with the signup
  // (localStorage, like the domain) and is named here, with the founder price
  // only when Stripe confirms it.
  const planParam = typeof params.plan === "string" && isPendingPlanId(params.plan) ? params.plan : null;
  const chosenPlan = planParam ? SELLABLE_PLANS.find((p) => p.id === planParam) : undefined;
  const chosenPromo = chosenPlan
    ? resolveShownPromoPrice({ plan: chosenPlan, promoPlanIds: (await getFounderOffer()).planIds })
    : null;

  return (
    <AuthPage>
      <PendingDomainFromQuery domain={typeof params.dominio === "string" ? params.dominio : undefined} />
      <PendingPlanFromQuery plan={planParam ?? undefined} />
      <AuthHead title="Crea tu cuenta">Después eliges plan. Pago mensual, sin permanencia.</AuthHead>
      {chosenPlan ? (
        <p className="au-plan">
          Plan elegido: <b>{chosenPlan.name}</b> · {chosenPromo ? chosenPromo.price : chosenPlan.price} €/mes
          {chosenPromo ? " con precio fundador" : ""}
        </p>
      ) : null}
      <EntryForm mode="signup" action={signup} googleAction={signInWithGoogle} error={params.error} />
      <p className="au-alt">
        ¿Ya tienes cuenta? <Link href="/login">Inicia sesión</Link>
      </p>
      {/* EMAIL-UNSUB-1 (log §232): no checkbox, by founder decision
          (2026-09-28). This line INFORMS and says where the way out is. It
          covers both sign-up paths (email and Google) because it sits below
          both. Prototype wording (log §351). */}
      <p className="au-legal">
        Al continuar, aceptas los <Link href="/terminos">Términos</Link> y la{" "}
        <Link href="/privacidad">Política de privacidad</Link>. Te escribiremos sobre tu cuenta y con consejos;
        puedes darte de baja cuando quieras.
      </p>
    </AuthPage>
  );
}
