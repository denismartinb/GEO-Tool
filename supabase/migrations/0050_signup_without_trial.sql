-- 0050_signup_without_trial.sql
--
-- Phase: NO-TRIAL-1 (founder decision 2026-12-02, docs/brand/design-decisions-log.md §476).
--
-- Apply manually in the Supabase SQL editor, the same day the PR merges.
--
-- Purpose: a new account no longer starts on a 7-day Pro trial. It is born
-- without a plan ('free', the read-only state of TRIAL-ONLY-1) and with no
-- trial_ends_at, so the console sends it to «Elige tu plan» and Stripe
-- Checkout before it can add a domain.
--
-- Accounts that are on a trial today keep it until its end date (founder
-- choice, option A): this only replaces the signup trigger, it does not
-- touch any existing profile row.
--
-- Until this file is applied, signups keep receiving the trial from
-- 0017_reverse_trial.sql; the code handles both.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, current_plan, trial_ends_at)
  values (new.id, coalesce(new.email, ''), 'free', null)
  on conflict (id) do update
    set email = excluded.email,
        updated_at = now();

  return new;
end;
$$;

-- The column default stays 'pro' from 0010 on purpose: every insert path into
-- profiles goes through this trigger and names the plan explicitly.
