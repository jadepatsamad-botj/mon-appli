-- Jade : chacun ne peut lire QUE les profils qu'il cherche (verrou dans la base de données)
-- Un homme qui cherche une femme ne reçoit que les femmes qui cherchent un homme, et inversement.
-- Même un informaticien qui contourne l'appli ne reçoit pas les autres profils.
-- Restent visibles : son propre profil, l'équipe Jade, et les personnes avec qui on a déjà un lien
-- (messages, favoris, visites, rencontre ou sortie Jade en commun), pour que les discussions continuent.
-- À lancer une fois dans Supabase > SQL Editor > New query > Run. Peut être relancé sans risque.

create or replace function public.jade_my_gender() returns text
language sql stable security definer set search_path = public as $$
  select gender from public.profiles where id = auth.uid();
$$;

create or replace function public.jade_my_looking_for() returns text
language sql stable security definer set search_path = public as $$
  select looking_for from public.profiles where id = auth.uid();
$$;

-- Un lien existe déjà entre moi et cette personne ?
create or replace function public.jade_linked(other uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null or other is null then return false; end if;
  if to_regclass('public.messages') is not null then
    if exists (select 1 from public.messages
     where (from_id = me and to_id = other) or (from_id = other and to_id = me)) then return true; end if;
  end if;
  if to_regclass('public.swipes') is not null then
    if exists (select 1 from public.swipes
     where (from_id = me and to_id = other) or (from_id = other and to_id = me)) then return true; end if;
  end if;
  if to_regclass('public.profile_views') is not null then
    if exists (select 1 from public.profile_views
     where (viewer_id = me and viewed_id = other) or (viewer_id = other and viewed_id = me)) then return true; end if;
  end if;
  if to_regclass('public.event_likes') is not null then
    if exists (select 1 from public.event_likes
     where (from_id = me and to_id = other) or (from_id = other and to_id = me)) then return true; end if;
  end if;
  if to_regclass('public.event_signups') is not null then
    if exists (select 1 from public.event_signups a
     join public.event_signups b on b.event_id = a.event_id where a.user_id = me and b.user_id = other) then return true; end if;
  end if;
  return false;
end;
$$;

grant execute on function public.jade_my_gender() to authenticated;
grant execute on function public.jade_my_looking_for() to authenticated;
grant execute on function public.jade_linked(uuid) to authenticated;

-- Règle « restrictive » : elle s'ajoute à toutes les règles existantes et les limite toutes.
alter table public.profiles enable row level security;
drop policy if exists "profils : seulement ceux qu'on cherche" on public.profiles;
create policy "profils : seulement ceux qu'on cherche" on public.profiles
  as restrictive for select to anon, authenticated
  using (
    id = auth.uid()
    or coalesce(is_team, false)
    or public.jade_is_admin()
    or (gender = public.jade_my_looking_for() and looking_for = public.jade_my_gender())
    or public.jade_linked(id)
  );
