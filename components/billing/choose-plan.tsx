"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { Ic } from "@/components/ins/ic";
import { CheckoutSuccessPoller } from "@/components/billing/checkout-success-poller";
import { ConversionOnMount } from "@/components/ads/conversion-on-mount";
import { createCheckoutSession } from "@/app/dashboard/settings/billing/actions";
import {
  takePendingPlan,
  type PendingPlanId,
} from "@/lib/onboarding/pending-plan";

export type ChoosePlanOffer = {
  id: PendingPlanId;
  name: string;
  price: number;
  /** Precio fundador sólo si Stripe lo confirma (`getFounderOffer`). */
  promoPrice: number | null;
  features: string[];
};

type Props = {
  state: "choose" | "activating" | "paid" | "in-app";
  offers: ChoosePlanOffer[];
  initialPlan?: PendingPlanId | null;
  founderRemaining?: number | null;
  cancelled?: boolean;
  planName?: string;
  /**
   * NO-FREE-CONSOLE-1 (log §477): the account's saved domains. Non-empty for
   * an old trial or a cancelled subscription, whose console stays closed
   * until it pays; empty for a brand-new account.
   */
  domains?: string[];
  /** After paying: whether the account goes back to its domains or adds its first one. */
  returning?: boolean;
  signOutAction: () => Promise<void>;
};

/**
 * NO-TRIAL-1 (log §476): «Elige tu plan». Pantalla completa (el marco se
 * aparta por CSS, como el asistente de nuevo dominio) y nada más que hacer
 * aquí: elegir, pagar en Stripe o cerrar sesión.
 */
export function ChoosePlan(props: Props) {
  return (
    <div className="ins">
      <div className="page">
        <div className="sc-chooseplan">
          <header className="wz-top cpl-top">
            <span className="wz-brand">
              <svg aria-hidden="true">
                <use href="#e-gs" />
              </svg>
              GenScore
            </span>
            <Link href="/dashboard/settings" className="cpl-set">
              Ajustes<span className="cpl-set-l"> de la cuenta</span>
            </Link>
            <form action={props.signOutAction} className="cpl-out">
              <button type="submit" className="btn ghost sm">
                Cerrar sesión
              </button>
            </form>
          </header>
          <main className="cpl-body">{body(props)}</main>
        </div>
      </div>
    </div>
  );
}

function body(props: Props) {
  switch (props.state) {
    case "paid":
      return (
        <section className="cpl-center">
          <ConversionOnMount kind="purchase" dedupeKey="purchase" />
          <span className="cpl-ok" aria-hidden="true">
            <Ic n="check" />
          </span>
          <h1>Ya tienes GenScore {props.planName}</h1>
          {props.returning ? (
            <>
              <p>Tu consola vuelve a estar abierta, con tus dominios tal como los dejaste.</p>
              <Link href="/dashboard" className="btn blue lg">
                Ir a mi consola
                <Ic n="arrowr" sm />
              </Link>
            </>
          ) : (
            <>
              <p>Añade tu dominio y lanzamos el primer escaneo.</p>
              <Link href="/dashboard/projects/new" className="btn blue lg">
                Añadir mi dominio
                <Ic n="arrowr" sm />
              </Link>
            </>
          )}
        </section>
      );
    case "activating":
      return (
        <section className="cpl-center" aria-live="polite">
          <CheckoutSuccessPoller pending />
          <span className="cpl-spin" aria-hidden="true" />
          <h1>Activando tu plan…</h1>
          <p>
            Stripe ya nos ha devuelto el pago. En unos segundos pasas al
            siguiente paso.
          </p>
          <p className="cpl-fine">
            Si tarda más de un minuto, recarga la página o escríbenos a
            soporte@genscore.es.
          </p>
        </section>
      );
    case "in-app":
      return (
        <section className="cpl-center">
          {props.domains && props.domains.length > 0 ? (
            <>
              <h1>Esta cuenta no tiene un plan activo</h1>
              <p>Tus dominios siguen guardados. Cuando tenga un plan, aquí volverás a verlos.</p>
              <SavedDomains domains={props.domains} />
            </>
          ) : (
            <>
              <h1>Esta cuenta todavía no tiene un plan activo</h1>
              <p>Cuando tenga un plan, aquí verás tus dominios y sus escaneos.</p>
            </>
          )}
        </section>
      );
    default:
      return <Picker {...props} />;
  }
}

function SavedDomains({ domains }: { domains: string[] }) {
  return (
    <ul className="cpl-doms" aria-label="Tus dominios guardados">
      {domains.map((d) => (
        <li key={d}>{d}</li>
      ))}
    </ul>
  );
}

function Picker({ offers, initialPlan, founderRemaining, cancelled, domains = [] }: Props) {
  const returning = domains.length > 0;
  const [picked, setPicked] = useState<PendingPlanId>(initialPlan ?? "pro");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // El plan elegido en /precios antes del alta, si la URL no trae otro.
  useEffect(() => {
    const stored = takePendingPlan();
    if (!initialPlan && stored) setPicked(stored);
  }, [initialPlan]);

  const offer = offers.find((o) => o.id === picked) ?? offers[0];
  const price = offer ? (offer.promoPrice ?? offer.price) : null;

  function pay() {
    if (!offer) return;
    setError(null);
    startTransition(async () => {
      const result = await createCheckoutSession(offer.id, "onboarding");
      if (result.success) {
        window.location.href = result.url;
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <section className="cpl-pick">
      <div className="cpl-head">
        {returning ? (
          <>
            <h1>Tu plan no está activo</h1>
            <p>
              Tus dominios y escaneos siguen guardados. Elige un plan para
              volver a tu consola y seguir escaneando.
            </p>
            <SavedDomains domains={domains} />
          </>
        ) : (
          <>
            <h1>Elige tu plan para empezar</h1>
            <p>
              Con el plan activo añades tu dominio y lanzamos el primer escaneo
              en minutos.
            </p>
          </>
        )}
      </div>
      {founderRemaining !== null && founderRemaining !== undefined ? (
        <p className="cpl-founder">
          <Ic n="sparkles" sm />
          Precio fundador para siempre: quedan <b>{founderRemaining}</b> cuentas
          con precio especial
        </p>
      ) : null}
      {cancelled ? (
        <p className="cpl-note" role="status">
          El pago no se completó y no se te ha cobrado nada. Puedes intentarlo
          de nuevo.
        </p>
      ) : null}
      <div className="cpl-plans" role="radiogroup" aria-label="Plan">
        {offers.map((o) => (
          <button
            type="button"
            key={o.id}
            role="radio"
            aria-checked={picked === o.id}
            className={`cpl-plan${picked === o.id ? " on" : ""}`}
            onClick={() => setPicked(o.id)}
          >
            <span className="cpl-pn">
              {o.name}
              {o.id === "pro" ? (
                <span className="cpl-rec">Recomendado</span>
              ) : null}
            </span>
            <span className="cpl-price num">
              {o.promoPrice !== null ? <s>{o.price} €</s> : null}
              {o.promoPrice ?? o.price} €<small>/mes</small>
            </span>
            <span className="cpl-feats">
              {o.features.map((f) => (
                <span key={f}>{f}</span>
              ))}
            </span>
          </button>
        ))}
        <div className="cpl-plan cpl-agency">
          <span className="cpl-pn">Agencia</span>
          <span className="cpl-price num">
            <small>desde </small>299 €<small>/mes</small>
          </span>
          <span className="cpl-feats">
            <span>Dominios y prompts a medida</span>
          </span>
          <Link href="/demo?desde=elegir-plan" className="btn line sm">
            Hablar con nosotros
          </Link>
        </div>
      </div>
      <div className="cpl-cta">
        <button
          type="button"
          className="btn blue lg"
          onClick={pay}
          disabled={pending || !offer}
        >
          {pending ? "Abriendo el pago…" : `Pagar ${price} €/mes y ${returning ? "volver a mi consola" : "empezar"}`}
        </button>
        {error ? (
          <p className="feedback error" role="alert">
            {error}
          </p>
        ) : null}
        <p className="cpl-fine">
          IVA incluido · Sin permanencia · Pago seguro con Stripe
        </p>
      </div>
    </section>
  );
}
