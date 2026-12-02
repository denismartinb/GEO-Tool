/**
 * NO-TRIAL-1 (log §476): desde que no hay prueba, una cuenta nueva nace sin
 * plan (`free`, migración 0050) y sin dominios. Esa cuenta no tiene nada que
 * consultar en la consola, así que su único destino es «Elige tu plan».
 *
 * Una cuenta `free` CON dominios es otra cosa: una prueba antigua que terminó
 * o una suscripción cancelada. Esa sigue entrando a su consola en solo lectura
 * (TRIAL-ONLY-1, log §243) y elige plan desde la franja «Sin plan activo».
 *
 * Dentro de la app de Android tampoco se vende (ANDROID-TWA-1, log §381): la
 * pantalla existe igual, pero sin precios ni botón de pago.
 */
export const CHOOSE_PLAN_PATH = "/dashboard/elegir-plan";

export function needsPlanChoice(input: { planId: string; projectCount: number }): boolean {
  return input.planId === "free" && input.projectCount === 0;
}
