/**
 * NO-TRIAL-1 (log §476): desde que no hay prueba, una cuenta nueva nace sin
 * plan (`free`, migración 0050) y sin dominios. Su único destino es «Elige tu
 * plan».
 *
 * NO-FREE-CONSOLE-1 (log §477): una cuenta `free` CON dominios (una prueba
 * antigua que terminó o una suscripción cancelada) tampoco entra ya a su
 * consola en solo lectura, que era la última forma de usar GenScore sin
 * pagar. Va a la misma pantalla, que le enseña sus dominios guardados; al
 * pagar vuelve a su consola tal como la dejó. No se borra nada.
 *
 * Lo que sigue abierto sin plan: Ajustes (cuenta, facturas, borrar la
 * cuenta) y la propia pantalla. El informe (`/informe`), el conector MCP y
 * `/api/ext/project` ya lo niegan cada uno por su lado.
 *
 * Dentro de la app de Android tampoco se vende (ANDROID-TWA-1, log §381): la
 * pantalla existe igual, pero sin precios ni botón de pago.
 */
export const CHOOSE_PLAN_PATH = "/dashboard/elegir-plan";

export function needsPlanChoice(input: { planId: string }): boolean {
  return input.planId === "free";
}
