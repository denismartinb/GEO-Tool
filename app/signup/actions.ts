"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { sendWelcomeEmail } from "@/lib/email/transactional";
import { sendNewSignupOpsAlert } from "@/lib/admin/signup-alert";
import { cleanDomain, isWellFormedDomain } from "@/lib/projects/project-form";
import { captureFunnelEvent } from "@/lib/analytics/funnel-events";
import { AFFILIATE_REF_COOKIE, referralCodeForNewAccount } from "@/lib/affiliates/codes";

const EMAIL_RATE_LIMIT_ERROR =
  "Se han enviado demasiados emails de confirmación en poco tiempo. Espera unos minutos e inténtalo de nuevo.";
const PASSWORD_MISMATCH_ERROR = "Las contraseñas no coinciden.";
const USER_ALREADY_EXISTS_ERROR = "Ya existe una cuenta con ese email. Inicia sesión en su lugar.";
const WEAK_PASSWORD_ERROR = "La contraseña es demasiado débil. Elige una más segura.";
const GENERIC_SIGNUP_ERROR = "No se pudo crear la cuenta. Inténtalo de nuevo.";

const SIGNUP_ERROR_MESSAGES: Record<string, string> = {
  over_email_send_rate_limit: EMAIL_RATE_LIMIT_ERROR,
  user_already_exists: USER_ALREADY_EXISTS_ERROR,
  weak_password: WEAK_PASSWORD_ERROR
};

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  confirmPassword: z.string().min(8)
});

/**
 * AFFILIATES-1 — the affiliate code the visitor arrived with (`gs_ref`, set
 * by `middleware.ts`), if it is still an approved code. Never throws: a
 * missing cookie store or a bad value must not stand between a person and
 * their account.
 */
async function readReferralCode(): Promise<string | null> {
  try {
    const store = await cookies();
    return referralCodeForNewAccount({ cookieCode: store.get(AFFILIATE_REF_COOKIE)?.value ?? null, existing: null });
  } catch {
    return null;
  }
}

export async function signup(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  // OPS-FIRST-SCAN-1 (log §441): only for the operator's signup alert, and
  // only what the new-domain wizard would accept.
  const rawDomain = cleanDomain(String(formData.get("dominio") ?? "").slice(0, 300));
  const signupDomain = isWellFormedDomain(rawDomain) ? rawDomain : null;

  const parsed = signupSchema.safeParse({ email, password, confirmPassword });
  if (!parsed.success) {
    redirect(`/signup?error=${encodeURIComponent("Revisa los datos introducidos.")}`);
  }
  if (parsed.data.password !== parsed.data.confirmPassword) {
    redirect(`/signup?error=${encodeURIComponent(PASSWORD_MISMATCH_ERROR)}`);
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
    ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

  const supabase = await createClient();
  const referralCode = await readReferralCode();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback`,
      // AFFILIATES-1: stored in user_metadata at creation, so it can never
      // overwrite an earlier attribution; checkout copies it to Stripe.
      ...(referralCode ? { data: { referral_code: referralCode } } : {})
    }
  });

  if (error) {
    // Supabase's built-in mailer (no custom SMTP configured) throttles auth
    // emails very aggressively — a handful of signups within the same short
    // window trips this, and the raw message ("email rate limit exceeded")
    // would otherwise leak straight to the UI (docs/environment-contract.md
    // has the custom-SMTP recommendation before enabling "Confirm email").
    const message = SIGNUP_ERROR_MESSAGES[error.code ?? ""] ?? GENERIC_SIGNUP_ERROR;
    redirect(`/signup?error=${encodeURIComponent(message)}`);
  }

  // NO-TRIAL-1 (log §476): every new account starts without a plan
  // (0050_signup_without_trial.sql) and picks one on «Elige tu plan» before
  // its first domain; the plan chosen on /precios waits in localStorage.
  //
  // With Supabase's "Confirm email" setting ON, signUp() returns no session
  // until the user clicks the confirmation link — sending the welcome email
  // or a /dashboard redirect here would be wrong (no account access yet).
  // app/auth/callback/route.ts sends the welcome email itself once the link
  // is clicked and a real first session exists.
  if (data.user) {
    await captureFunnelEvent("signup_submitted", data.user.id, { method: "password" });
  }

  if (!data.session) {
    // SIGNUP-ALERT-PENDING-1 (log §359): the operator hears about the signup
    // now, not only once the confirmation link works. Supabase answers a
    // signUp for an email that already has an account with a user that has
    // no identities and sends no email, so that one is not a new signup.
    if (data.user && (data.user.identities?.length ?? 0) > 0) {
      await sendNewSignupOpsAlert(
        supabase,
        { id: data.user.id, email: parsed.data.email, created_at: data.user.created_at },
        "password",
        "pending",
        signupDomain
      );
    }
    redirect(`/signup/confirm?email=${encodeURIComponent(parsed.data.email)}`);
  }

  await sendWelcomeEmail(parsed.data.email);
  if (data.user) {
    await sendNewSignupOpsAlert(supabase, { id: data.user.id, email: parsed.data.email, created_at: data.user.created_at }, "password", "active", signupDomain);
    await captureFunnelEvent("signup_completed", data.user.id, { method: "password" });
  }

  redirect("/dashboard");
}
