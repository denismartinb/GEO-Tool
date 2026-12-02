import type { Metadata } from "next";
import { OnboardingWizard } from "@/components/onboarding-wizard";
import { getUsageSummary, resolvePlan } from "@/lib/billing";
import { resolveScanProvidersForPlan } from "@/lib/scan/providers";
import { consoleMetadata } from "@/lib/seo/console-metadata";
import { isWellFormedDomain } from "@/lib/projects/project-form";
import { redirect } from "next/navigation";
import { CHOOSE_PLAN_PATH, needsPlanChoice } from "@/lib/billing/choose-plan";
import { createProject, generateMorePrompts, suggestProjectSetup } from "../actions";

// COMPETITOR-GROUNDING-1: suggestProjectSetup/createProject now fetch the
// domain's homepage and run a grounded (google_search) Gemini call before
// suggesting competitors — slower than the previous domain-only guess and
// past the Vercel Hobby plan's 10s default (docs/environment-contract.md),
// same reasoning as the scan route's maxDuration (ADR 0003).
export const maxDuration = 60;

// ROOT-METADATA-1: pestaña propia. Ver `lib/seo/console-metadata.ts`.
export const metadata: Metadata = consoleMetadata("Nuevo dominio");

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ error?: string; dominio?: string }> }) {
  const params = await searchParams;
  const errorMessages: Record<string, string> = {
    invalid_project_data: "Revisa los datos del dominio e inténtalo de nuevo.",
    project_creation_failed: "No se pudo crear el dominio. Inténtalo de nuevo.",
    project_restore_failed: "No se pudo reactivar este dominio. Vuelve a intentarlo.",
    project_already_active: "Ya tienes este dominio activo para ese país e idioma.",
    project_limit_reached: "Has alcanzado el límite de dominios de tu plan actual. Sube de plan para añadir más."
  };

  // Checked up front (not just on final submit) so a user already at their
  // plan's project cap never triggers the Gemini competitor/prompt
  // suggestion calls (lib/llm/gemini.ts) for a domain that createProject
  // would reject anyway.
  const usage = await getUsageSummary();
  // NO-TRIAL-1 (log §476): a new account without a plan pays before it adds a domain.
  if (needsPlanChoice(usage)) redirect(CHOOSE_PLAN_PATH);
  // TRIAL-ONLY-1: sin plan (prueba antigua terminada o suscripción cancelada) la cuenta es de solo lectura y
  // no puede añadir dominios, tenga los que tenga.
  const readOnly = usage.planId === "free";
  const atProjectLimit = readOnly || usage.projectCount >= usage.projectCap;
  const limitMessage = readOnly
    ? "Tu cuenta no tiene un plan activo. Elige un plan en Ajustes para añadir dominios y volver a escanear."
    : errorMessages.project_limit_reached;

  // The engines this account's first scan will really run (Perplexity only on
  // Pro and Agencia), so the wizard's "Motores" row and count can't drift
  // from the scan (log §287).
  const engines = resolveScanProvidersForPlan(resolvePlan(usage.planId));

  const errorMessage = params.error
    ? params.error === "project_limit_reached"
      ? limitMessage
      : errorMessages[params.error]
    : atProjectLimit
      ? limitMessage
      : null;

  return (
    <OnboardingWizard
      errorMessage={errorMessage}
      atLimit={atProjectLimit}
      isFirst={usage.projectCount === 0}
      promptCap={usage.promptCap}
      engines={engines}
      initialDomain={prefillDomain(params.dominio)}
      suggestAction={suggestProjectSetup}
      generateMorePromptsAction={generateMorePrompts}
      createAction={createProject}
    />
  );
}

/** `?dominio=` from a GenScore link (the MCP answers, log §418). Only what the wizard itself would accept, else empty. */
function prefillDomain(raw: string | undefined): string {
  const value = (raw ?? "").trim().toLowerCase().slice(0, 253);
  return value && isWellFormedDomain(value) ? value : "";
}
