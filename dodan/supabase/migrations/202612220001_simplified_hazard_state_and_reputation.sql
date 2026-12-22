-- Simplified Dodan community rules: two hazard types, weighted state, and outcome-based reputation.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

delete from public.hazards
where status = 'removed' or hazard_type not in ('dodan', 'hole');

alter table public.hazards
  add column if not exists state smallint not null default 1,
  add column if not exists severity smallint not null default 2,
  add column if not exists photo_url text;

update public.hazards
set state = case when status = 'confirmed' then 5 else 1 end;

alter table public.hazards drop constraint if exists hazards_hazard_type_check;
alter table public.hazards add constraint hazards_hazard_type_check check (hazard_type in ('dodan', 'hole'));
alter table public.hazards drop constraint if exists hazards_state_check;
alter table public.hazards add constraint hazards_state_check check (state between 1 and 5);
alter table public.hazards drop constraint if exists hazards_severity_check;
alter table public.hazards add constraint hazards_severity_check check (severity between 1 and 3);

drop trigger if exists validate_hazard_vote_before_insert on public.hazard_votes;
drop trigger if exists update_hazard_status_after_vote on public.hazard_votes;
drop trigger if exists validate_dodan_vote_before_write on public.hazard_votes;
drop trigger if exists apply_dodan_vote_after_write on public.hazard_votes;
drop function if exists public.validate_hazard_vote();
drop function if exists public.update_hazard_status_from_votes();
drop function if exists public.remove_own_hazard(uuid);

create table if not exists public.reputation_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  hazard_id uuid not null,
  event_type text not null check (event_type in ('report_confirmed', 'confirmation_help', 'removal_help')),
  points integer not null,
  created_at timestamptz not null default now(),
  constraint one_reputation_event_per_user_hazard unique (user_id, hazard_id, event_type)
);
alter table public.reputation_events enable row level security;
drop policy if exists "Users can read their own reputation events" on public.reputation_events;
create policy "Users can read their own reputation events"
  on public.reputation_events for select to authenticated
  using (user_id = (select auth.uid()));
grant select on public.reputation_events to authenticated;
grant select on public.profiles to authenticated;

create or replace function private.award_reputation(
  target_user_id uuid,
  target_hazard_id uuid,
  target_event_type text,
  target_points integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.reputation_events(user_id, hazard_id, event_type, points)
  values (target_user_id, target_hazard_id, target_event_type, target_points)
  on conflict (user_id, hazard_id, event_type) do nothing;

  if found then
    update public.profiles
    set reputation = reputation + target_points
    where id = target_user_id;
  end if;
end;
$$;
revoke all on function private.award_reputation(uuid, uuid, text, integer) from public, anon, authenticated;

create or replace function public.validate_dodan_vote()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  hazard_reporter uuid;
begin
  if tg_op = 'UPDATE' and (
    new.hazard_id <> old.hazard_id or new.voter_id <> old.voter_id
  ) then
    raise exception 'A vote cannot be moved to another hazard or user';
  end if;

  select reporter_id into hazard_reporter
  from public.hazards
  where id = new.hazard_id
  for update;

  if not found then
    raise exception 'Hazard not found';
  end if;
  if new.voter_id <> auth.uid() then
    raise exception 'You can only vote as your own account';
  end if;
  if new.voter_id = hazard_reporter then
    raise exception 'The reporter cannot vote on their own hazard';
  end if;
  return new;
end;
$$;

create or replace function public.apply_dodan_vote_state()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_state smallint;
  next_state integer;
  hazard_reporter uuid;
  hazard_photo text;
  old_weight integer := 0;
  new_weight integer;
  voter record;
begin
  select state, reporter_id, photo_url
    into current_state, hazard_reporter, hazard_photo
  from public.hazards
  where id = new.hazard_id
  for update;

  if not found then return new; end if;

  new_weight := case when new.vote = 'exists' then 1 else -2 end;
  if tg_op = 'UPDATE' then
    old_weight := case when old.vote = 'exists' then 1 else -2 end;
  end if;
  next_state := current_state + new_weight - old_weight;

  if next_state <= 0 then
    for voter in
      select voter_id from public.hazard_votes
      where hazard_id = new.hazard_id and vote = 'gone'
    loop
      perform private.award_reputation(voter.voter_id, new.hazard_id, 'removal_help', 1);
    end loop;
    delete from public.hazards where id = new.hazard_id;
    return new;
  end if;

  next_state := least(next_state, 5);
  update public.hazards
  set state = next_state,
      status = case when next_state = 5 then 'confirmed'::public.hazard_status
                    else 'not_confirmed'::public.hazard_status end,
      removed_at = null
  where id = new.hazard_id;

  if current_state < 5 and next_state = 5 then
    perform private.award_reputation(
      hazard_reporter, new.hazard_id, 'report_confirmed',
      case when hazard_photo is null then 5 else 7 end
    );
    for voter in
      select voter_id from public.hazard_votes
      where hazard_id = new.hazard_id and vote = 'exists'
    loop
      perform private.award_reputation(voter.voter_id, new.hazard_id, 'confirmation_help', 2);
    end loop;
  end if;
  return new;
end;
$$;

create trigger validate_dodan_vote_before_write
  before insert or update on public.hazard_votes
  for each row execute function public.validate_dodan_vote();
create trigger apply_dodan_vote_after_write
  after insert or update on public.hazard_votes
  for each row execute function public.apply_dodan_vote_state();
revoke all on function public.validate_dodan_vote() from public, anon, authenticated;
revoke all on function public.apply_dodan_vote_state() from public, anon, authenticated;

drop policy if exists "Users can delete their own hazards" on public.hazards;
create policy "Users can delete their own hazards"
  on public.hazards for delete to authenticated
  using (reporter_id = (select auth.uid()));

drop policy if exists "Eligible users can vote once" on public.hazard_votes;
drop policy if exists "Eligible users can vote" on public.hazard_votes;
create policy "Eligible users can vote"
  on public.hazard_votes for insert to authenticated
  with check (
    voter_id = (select auth.uid())
    and exists (
      select 1 from public.hazards h
      where h.id = hazard_id
        and h.reporter_id <> (select auth.uid())
        and h.state between 1 and 5
    )
  );

drop policy if exists "Users can update their own vote" on public.hazard_votes;
create policy "Users can update their own vote"
  on public.hazard_votes for update to authenticated
  using (voter_id = (select auth.uid()))
  with check (voter_id = (select auth.uid()));

grant select, insert, delete on public.hazards to authenticated;
grant select, insert, update on public.hazard_votes to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hazard-photos', 'hazard-photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Dodan hazard photos are public" on storage.objects;
create policy "Dodan hazard photos are public"
  on storage.objects for select using (bucket_id = 'hazard-photos');
drop policy if exists "Users upload their own Dodan hazard photos" on storage.objects;
create policy "Users upload their own Dodan hazard photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'hazard-photos'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.hazards; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.hazard_votes; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.profiles; exception when duplicate_object then null; end;
  end if;
end;
$$;
