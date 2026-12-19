-- Dodan shared community database
-- Run this file once in Supabase SQL Editor.

create extension if not exists pgcrypto;

create type public.hazard_status as enum (
  'not_confirmed',
  'confirmed',
  'removed'
);

create type public.hazard_vote_type as enum (
  'exists',
  'gone'
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  reputation integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.hazards (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id),
  hazard_type text not null check (length(trim(hazard_type)) > 0),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  description text not null default '',
  status public.hazard_status not null default 'not_confirmed',
  created_at timestamptz not null default now(),
  removed_at timestamptz
);

create table public.hazard_votes (
  id uuid primary key default gen_random_uuid(),
  hazard_id uuid not null references public.hazards(id) on delete cascade,
  voter_id uuid not null references public.profiles(id) on delete cascade,
  vote public.hazard_vote_type not null,
  created_at timestamptz not null default now(),
  constraint one_vote_per_user_per_hazard unique (hazard_id, voter_id)
);

create index hazards_status_created_at_idx
  on public.hazards(status, created_at desc);

create index hazards_location_idx
  on public.hazards(latitude, longitude);

create index hazard_votes_hazard_vote_idx
  on public.hazard_votes(hazard_id, vote);

-- Create a profile automatically when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', 'Dodan user'));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- A user may not vote on their own report. Confirmations are accepted only
-- while a hazard is not_confirmed; gone votes only after it is confirmed.
create or replace function public.validate_hazard_vote()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  hazard_reporter uuid;
  hazard_current_status public.hazard_status;
begin
  select reporter_id, status
    into hazard_reporter, hazard_current_status
  from public.hazards
  where id = new.hazard_id
  for update;

  if not found then
    raise exception 'Hazard not found';
  end if;

  if new.voter_id = hazard_reporter then
    raise exception 'The reporter cannot vote on their own hazard';
  end if;

  if new.vote = 'exists' and hazard_current_status <> 'not_confirmed' then
    raise exception 'Only unconfirmed hazards can receive confirmations';
  end if;

  if new.vote = 'gone' and hazard_current_status <> 'confirmed' then
    raise exception 'Only confirmed hazards can receive no-longer-existing votes';
  end if;

  return new;
end;
$$;

create trigger validate_hazard_vote_before_insert
  before insert on public.hazard_votes
  for each row execute function public.validate_hazard_vote();

-- Automatically move hazards through the agreed lifecycle:
-- 5 distinct confirmations -> confirmed
-- 2 distinct "gone" votes -> removed
create or replace function public.update_hazard_status_from_votes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  total_votes integer;
begin
  select count(*) into total_votes
  from public.hazard_votes
  where hazard_id = new.hazard_id
    and vote = new.vote;

  if new.vote = 'exists' and total_votes >= 5 then
    update public.hazards
      set status = 'confirmed'
    where id = new.hazard_id
      and status = 'not_confirmed';
  elsif new.vote = 'gone' and total_votes >= 2 then
    update public.hazards
      set status = 'removed',
          removed_at = now()
    where id = new.hazard_id
      and status = 'confirmed';
  end if;

  return new;
end;
$$;

create trigger update_hazard_status_after_vote
  after insert on public.hazard_votes
  for each row execute function public.update_hazard_status_from_votes();

-- Users may remove only their own reports. Keep the row as history.
create or replace function public.remove_own_hazard(hazard_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.hazards
    set status = 'removed',
        removed_at = now()
  where id = hazard_id
    and reporter_id = auth.uid()
    and status <> 'removed';

  if not found then
    raise exception 'Hazard not found or you are not its reporter';
  end if;
end;
$$;

revoke all on function public.remove_own_hazard(uuid) from public;
grant execute on function public.remove_own_hazard(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.hazards enable row level security;
alter table public.hazard_votes enable row level security;

create policy "Profiles are visible to authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Authenticated users can read active hazards"
  on public.hazards for select
  to authenticated
  using (status <> 'removed');

create policy "Users can report hazards"
  on public.hazards for insert
  to authenticated
  with check (
    reporter_id = (select auth.uid())
    and status = 'not_confirmed'
    and removed_at is null
  );

create policy "Users can read votes"
  on public.hazard_votes for select
  to authenticated
  using (true);

create policy "Eligible users can vote once"
  on public.hazard_votes for insert
  to authenticated
  with check (
    voter_id = (select auth.uid())
    and not exists (
      select 1
      from public.hazards h
      where h.id = hazard_id
        and h.reporter_id = (select auth.uid())
    )
    and exists (
      select 1
      from public.hazards h
      where h.id = hazard_id
        and (
          (vote = 'exists' and h.status = 'not_confirmed')
          or
          (vote = 'gone' and h.status = 'confirmed')
        )
    )
  );

-- No direct update/delete permissions are granted on hazards or votes.
-- Status changes happen only through the vote trigger or reporter RPC.
