/**
 * NO-TRIAL-1 (log §476): el plan que alguien eligió en /precios antes de
 * registrarse, esperando a la pantalla «Elige tu plan».
 *
 * Mismo viaje que el dominio pendiente (`pending-domain.ts`): entre /precios y
 * la consola hay una confirmación por correo, así que va por `localStorage`.
 * Si el correo se abre en otro dispositivo se pierde y la pantalla marca Pro,
 * que es lo que marcaba antes. Sólo se guarda un plan que se contrata online.
 */
export const PENDING_PLAN_KEY = "genscore.pending-plan";

export type PendingPlanId = "starter" | "pro";

export function isPendingPlanId(value: unknown): value is PendingPlanId {
  return value === "starter" || value === "pro";
}

export function rememberPendingPlan(raw: unknown): PendingPlanId | null {
  if (!isPendingPlanId(raw)) return null;
  try {
    window.localStorage.setItem(PENDING_PLAN_KEY, raw);
  } catch {
    /* sin almacenamiento: la pantalla marcará Pro */
  }
  return raw;
}

/** Lee el plan pendiente y lo borra. `null` si no había o no es válido. */
export function takePendingPlan(): PendingPlanId | null {
  try {
    const value = window.localStorage.getItem(PENDING_PLAN_KEY);
    window.localStorage.removeItem(PENDING_PLAN_KEY);
    return isPendingPlanId(value) ? value : null;
  } catch {
    return null;
  }
}
