-- Jade : suppression du compte en deux temps
-- 1) « Supprimer mon compte » : le compte est désactivé et caché des autres membres tout de suite,
--    mais gardé 30 jours. Se reconnecter pendant ces 30 jours le réactive tel quel.
-- 2) Après 30 jours, il est effacé pour de bon chaque nuit (fonction purge-comptes + pg_cron).

alter table public.profiles add column if not exists deletion_requested_at timestamptz;
alter table public.profiles add column if not exists hidden_before_deletion boolean;

-- Demander la suppression : renvoie la date à laquelle le compte sera effacé
create or replace function public.request_account_deletion()
returns timestamptz language plpgsql security definer set search_path = public as $$
declare d timestamptz := now();
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  update public.profiles
     set hidden_before_deletion = coalesce(hidden_before_deletion, coalesce(hidden, false)),
         hidden = true,
         deletion_requested_at = d
   where id = auth.uid();
  return d + interval '30 days';
end $$;

-- Se reconnecter avant 30 jours : la suppression est annulée, le profil redevient visible comme avant
create or replace function public.cancel_account_deletion()
returns boolean language plpgsql security definer set search_path = public as $$
declare was timestamptz;
begin
  if auth.uid() is null then return false; end if;
  select deletion_requested_at into was from public.profiles where id = auth.uid();
  if was is null then return false; end if;
  update public.profiles
     set deletion_requested_at = null,
         hidden = coalesce(hidden_before_deletion, false),
         hidden_before_deletion = null
   where id = auth.uid();
  return true;
end $$;

revoke all on function public.request_account_deletion() from public, anon;
revoke all on function public.cancel_account_deletion() from public, anon;
grant execute on function public.request_account_deletion() to authenticated;
grant execute on function public.cancel_account_deletion() to authenticated;

-- Pas d'e-mails de notification pour un compte en cours de suppression
do $$
declare d text;
begin
  d := pg_get_functiondef('public.jade_notify_email'::regproc);
  if position('deletion_requested_at' in d) = 0 then
    d := replace(d, 'or coalesce(p.suspended, false) then return;', 'or coalesce(p.suspended, false) or p.deletion_requested_at is not null then return;');
    execute d;
  end if;
exception when undefined_function then null;
end $$;

-- Chaque nuit à 3 h 17 (UTC) : effacement des comptes dont le délai de 30 jours est écoulé
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('jade-purge-comptes', '17 3 * * *',
  $$select net.http_post(url := 'https://yvjmcaknsdpdxilenbku.supabase.co/functions/v1/purge-comptes', body := '{}'::jsonb, headers := '{"Content-Type":"application/json"}'::jsonb)$$);
