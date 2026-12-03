-- tiPenso: schema, sicurezza (RLS), trigger per le notifiche e job di reinvio.
-- Prerequisiti (Dashboard > Authentication > Providers): abilitare "Anonymous sign-ins".

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- ---------------------------------------------------------------------------
-- Tabelle
-- ---------------------------------------------------------------------------

create table public.couples (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique,                 -- codice di 6 caratteri per collegarsi
  created_at timestamptz not null default now()
);

create table public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  name       text not null,
  couple_id  uuid references public.couples on delete set null,
  created_at timestamptz not null default now()
);

-- Iscrizioni Web Push: una per ogni browser/telefono in cui l'utente ha attivato le notifiche.
create table public.push_subscriptions (
  endpoint   text primary key,
  user_id    uuid not null references public.profiles on delete cascade,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

create table public.messages (
  id               uuid primary key default gen_random_uuid(),
  couple_id        uuid not null references public.couples on delete cascade,
  sender_id        uuid not null references public.profiles on delete cascade,
  receiver_id      uuid not null references public.profiles on delete cascade,
  body             text not null check (char_length(body) between 1 and 500),
  reaction         text,
  reacted_at       timestamptz,
  notify_count     int not null default 0,         -- quante notifiche sono già partite
  last_notified_at timestamptz,
  created_at       timestamptz not null default now()
);

create index messages_couple_idx  on public.messages (couple_id, created_at desc);
create index messages_pending_idx on public.messages (last_notified_at) where reacted_at is null;

-- ---------------------------------------------------------------------------
-- Funzioni chiamate dall'app (security definer: fanno i controlli da sole)
-- ---------------------------------------------------------------------------

create or replace function public.my_couple_id()
returns uuid language sql stable security definer set search_path = public as $$
  select couple_id from profiles where id = auth.uid();
$$;

-- Crea una coppia e restituisce il codice da condividere con l'altro telefono.
create or replace function public.create_couple()
returns text language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  v_id   uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  loop
    -- 6 caratteri senza quelli ambigui (0/O, 1/I/L)
    select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '')
      into v_code from generate_series(1, 6);
    exit when not exists (select 1 from couples where code = v_code);
  end loop;
  insert into couples (code) values (v_code) returning id into v_id;
  update profiles set couple_id = v_id where id = auth.uid();
  return v_code;
end $$;

-- Entra in una coppia con il codice ricevuto. Massimo due persone per coppia.
create or replace function public.join_couple(p_code text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select id into v_id from couples where code = upper(trim(p_code));
  if v_id is null then raise exception 'Codice non valido'; end if;
  if (select count(*) from profiles where couple_id = v_id and id <> auth.uid()) >= 2 then
    raise exception 'Questa coppia è già al completo';
  end if;
  update profiles set couple_id = v_id where id = auth.uid();
end $$;

-- Invia un messaggio all'altra persona della coppia.
create or replace function public.send_message(p_body text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_couple   uuid := my_couple_id();
  v_receiver uuid;
  v_id       uuid;
begin
  if v_couple is null then raise exception 'Non sei collegato a nessuno'; end if;
  select id into v_receiver from profiles where couple_id = v_couple and id <> auth.uid() limit 1;
  if v_receiver is null then raise exception 'L''altro telefono non si è ancora collegato'; end if;
  insert into messages (couple_id, sender_id, receiver_id, body)
  values (v_couple, auth.uid(), v_receiver, trim(p_body))
  returning id into v_id;
  return v_id;
end $$;

-- Reagisce a un messaggio ricevuto: ferma i reinvii.
create or replace function public.react(p_message_id uuid, p_reaction text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update messages
     set reaction = p_reaction, reacted_at = now()
   where id = p_message_id and receiver_id = auth.uid() and reacted_at is null;
end $$;

-- Salva (o riassegna a me) l'iscrizione Web Push di questo browser.
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_endpoint !~ '^https://' then raise exception 'endpoint non valido'; end if;
  insert into push_subscriptions (endpoint, user_id, p256dh, auth)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
end $$;

-- Rimuove l'iscrizione di questo browser (notifiche disattivate).
create or replace function public.delete_push_subscription(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
$$;

-- Lascia la coppia (per ricollegarsi a qualcun altro).
create or replace function public.leave_couple()
returns void language sql security definer set search_path = public as $$
  update profiles set couple_id = null where id = auth.uid();
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security: ognuno vede solo sé stesso, il partner e i messaggi della coppia
-- ---------------------------------------------------------------------------

alter table public.couples  enable row level security;
alter table public.profiles enable row level security;
alter table public.messages enable row level security;
alter table public.push_subscriptions enable row level security;
-- push_subscriptions: nessuna policy, quindi l'app non la legge né la scrive direttamente.
-- Si passa da save_push_subscription() / delete_push_subscription(); la funzione push usa la service role.

create policy "vedo la mia coppia" on public.couples
  for select using (id = public.my_couple_id());

create policy "vedo me e il partner" on public.profiles
  for select using (id = auth.uid() or couple_id = public.my_couple_id());
create policy "creo il mio profilo" on public.profiles
  for insert with check (id = auth.uid() and couple_id is null);
create policy "modifico il mio profilo" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and couple_id is not distinct from public.my_couple_id());

create policy "vedo i messaggi della coppia" on public.messages
  for select using (couple_id = public.my_couple_id());
-- Niente insert/update diretti: si passa da send_message() e react().

grant execute on function public.create_couple(), public.join_couple(text), public.send_message(text),
  public.react(uuid, text), public.leave_couple(), public.save_push_subscription(text, text, text),
  public.delete_push_subscription(text) to authenticated;

alter publication supabase_realtime add table public.messages, public.profiles;

-- ---------------------------------------------------------------------------
-- Notifiche: il DB chiama la Edge Function "push"
-- Servono due segreti nel Vault (vedi README): project_url e push_secret.
-- ---------------------------------------------------------------------------

create or replace function public.call_push(payload jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(
    url     := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-push-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'push_secret')
    ),
    body    := payload
  );
end $$;

-- Nuovo messaggio -> notifica subito il destinatario.
create or replace function public.on_message_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform call_push(jsonb_build_object('type', 'message', 'message_id', new.id));
  return new;
end $$;

create trigger messages_after_insert after insert on public.messages
  for each row execute function public.on_message_insert();

-- Reazione arrivata -> avvisa chi aveva mandato il messaggio.
create or replace function public.on_message_reacted()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform call_push(jsonb_build_object('type', 'reaction', 'message_id', new.id));
  return new;
end $$;

create trigger messages_after_react after update of reacted_at on public.messages
  for each row when (old.reacted_at is null and new.reacted_at is not null)
  execute function public.on_message_reacted();

-- Ogni minuto: la funzione rimanda le notifiche dei messaggi ancora senza reazione.
select cron.schedule('tipenso-resend', '* * * * *',
  $$ select public.call_push('{"type":"resend"}'::jsonb) $$);

-- Le funzioni interne non devono essere chiamabili dall'app (Supabase dà EXECUTE a tutti di default).
revoke execute on function public.call_push(jsonb), public.on_message_insert(), public.on_message_reacted()
  from public, anon, authenticated;
