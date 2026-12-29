-- Jade : e-mail quand on reçoit un like ou un message
-- Envoi par Resend (https://resend.com) depuis noreply@jadedating.app.
-- La clé Resend est rangée dans le coffre-fort de Supabase (Vault) sous le nom « resend_api_key ».
-- Sans cette clé, rien n'est envoyé et rien ne casse.
-- Pour ne pas déranger :
--   * pas d'e-mail si la personne est sur Jade en ce moment (active depuis moins de 5 minutes) ;
--   * au plus 1 e-mail « like » toutes les 6 heures et 1 e-mail « message » par heure ;
--   * jamais entre deux personnes qui se sont bloquées ;
--   * chacun peut couper ces e-mails dans Paramètres.
-- Le contenu des messages et le nom de la personne qui like ne sont jamais écrits dans l'e-mail.
-- À lancer une fois dans Supabase > SQL Editor. Peut être relancé sans risque.

create extension if not exists pg_net;

alter table public.profiles add column if not exists email_notif boolean not null default true;
grant insert (email_notif), update (email_notif) on public.profiles to authenticated;

create table if not exists public.email_notif_log (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  sent_at timestamptz not null default now()
);
create index if not exists email_notif_log_idx on public.email_notif_log (user_id, kind, sent_at desc);
alter table public.email_notif_log enable row level security;
revoke all on public.email_notif_log from anon, authenticated;

-- Envoi d'un e-mail par Resend (réservé à la base, jamais appelé depuis l'appli)
create or replace function public.jade_send_email(to_email text, subject text, html text) returns void
language plpgsql security definer set search_path = public as $$
declare k text;
begin
  select decrypted_secret into k from vault.decrypted_secrets where name = 'resend_api_key' limit 1;
  if k is null or coalesce(to_email, '') = '' then return; end if;
  perform net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || k, 'Content-Type', 'application/json'),
    body := jsonb_build_object('from', 'Jade <noreply@jadedating.app>', 'to', jsonb_build_array(to_email),
                               'subject', subject, 'html', html)
  );
end $$;
revoke all on function public.jade_send_email(text, text, text) from public, anon, authenticated;

create or replace function public.jade_notify_email(target uuid, actor uuid, what text) returns void
language plpgsql security definer set search_path = public as $$
declare
  p public.profiles%rowtype; a public.profiles%rowtype;
  mail text; lg text; who text; subj text; title text; line text; btn text; foot text; html text;
begin
  if target is null or actor is null or target = actor then return; end if;
  select * into p from public.profiles where id = target;
  if not found or not coalesce(p.email_notif, true) or coalesce(p.suspended, false) then return; end if;
  if p.last_seen is not null and p.last_seen > now() - interval '5 minutes' then return; end if;
  if public.is_blocked(target, actor) or public.is_blocked(actor, target) then return; end if;
  if exists (select 1 from public.email_notif_log l where l.user_id = target and l.kind = what
             and l.sent_at > now() - case what when 'like' then interval '6 hours' else interval '1 hour' end) then return; end if;
  select email into mail from auth.users where id = target;
  if mail is null then return; end if;
  select s.lang into lg from public.push_subscriptions s where s.user_id = target order by s.created_at desc limit 1;
  lg := coalesce(lg, 'fr');
  select * into a from public.profiles where id = actor;
  who := replace(replace(replace(coalesce(a.first_name, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;');

  if lg = 'fr' then
    if what = 'like' then
      subj := 'Quelqu''un s''intéresse à vous sur Jade 💜';
      title := 'Vous avez reçu un like';
      line := 'Un membre de Jade vous a ajouté à ses favoris. Connectez-vous pour découvrir qui.';
    else
      if coalesce(a.is_team, false) then who := 'L''équipe Jade'; end if;
      subj := who || ' vous a envoyé un message sur Jade';
      title := 'Nouveau message';
      line := who || ' vous a écrit. Répondez-lui sur Jade.';
    end if;
    btn := 'Ouvrir Jade';
    foot := 'Vous recevez cet e-mail car vous avez un compte Jade. Pour ne plus en recevoir : Paramètres &gt; E-mails de notification.';
  else
    if what = 'like' then
      subj := 'Someone is interested in you on Jade 💜';
      title := 'You received a like';
      line := 'A Jade member added you to their favourites. Log in to find out who.';
    else
      if coalesce(a.is_team, false) then who := 'The Jade team'; end if;
      subj := who || ' sent you a message on Jade';
      title := 'New message';
      line := who || ' wrote to you. Reply on Jade.';
    end if;
    btn := 'Open Jade';
    foot := 'You receive this email because you have a Jade account. To stop: Settings &gt; Notification emails.';
  end if;

  html := '<div style="font-family:Arial,sans-serif;background:#f7f5fb;padding:32px 16px">'
       || '<div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px;text-align:center">'
       || '<div style="font-family:Georgia,serif;font-size:28px;color:#5d5f94;margin-bottom:20px">Jade</div>'
       || '<h1 style="font-size:20px;font-weight:normal;color:#1d1b20;margin:0 0 12px">' || title || '</h1>'
       || '<p style="font-size:15px;line-height:1.5;color:#4a4650;margin:0 0 24px">' || line || '</p>'
       || '<a href="https://jadedating.app" style="display:inline-block;background:#5d5f94;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:999px;font-size:15px">' || btn || '</a>'
       || '<p style="font-size:12px;line-height:1.5;color:#8a8490;margin:28px 0 0">' || foot || '</p>'
       || '</div></div>';

  insert into public.email_notif_log (user_id, kind) values (target, what);
  perform public.jade_send_email(mail, subj, html);
exception when others then
  return; -- un souci d'e-mail ne doit jamais empêcher un like ou un message
end $$;
revoke all on function public.jade_notify_email(uuid, uuid, text) from public, anon, authenticated;

create or replace function public.jade_email_on_message() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.jade_notify_email(new.to_id, new.from_id, 'message');
  return null;
end $$;
drop trigger if exists jade_email_on_message on public.messages;
create trigger jade_email_on_message after insert on public.messages
  for each row execute function public.jade_email_on_message();

create or replace function public.jade_email_on_like() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.liked, false) and (tg_op = 'INSERT' or not coalesce(old.liked, false)) then
    perform public.jade_notify_email(new.to_id, new.from_id, 'like');
  end if;
  return null;
end $$;
drop trigger if exists jade_email_on_like on public.swipes;
create trigger jade_email_on_like after insert or update of liked on public.swipes
  for each row execute function public.jade_email_on_like();
