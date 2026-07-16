-- DMCA personal operator tables (no auth.users FKs)
-- Access: service role only. Deny-all RLS for anon/authenticated.

create table if not exists public.dmca_creators (
  id uuid primary key default gen_random_uuid(),
  stage_name text not null,
  legal_name text,
  aliases text[] not null default '{}',
  agent_name text not null,
  agent_email text not null,
  agent_address text not null,
  authorization_signed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.dmca_watch_terms (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.dmca_creators (id) on delete cascade,
  term text not null,
  created_at timestamptz not null default now(),
  unique (creator_id, term)
);

create table if not exists public.dmca_detections (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.dmca_creators (id) on delete cascade,
  url text not null,
  host text not null,
  title text,
  source text not null check (source in ('manual', 'cse', 'probe')),
  status text not null default 'new' check (status in ('new', 'queued', 'dismissed')),
  screenshot_path text,
  detected_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (creator_id, url)
);

create table if not exists public.dmca_notices (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.dmca_creators (id) on delete cascade,
  detection_id uuid not null references public.dmca_detections (id) on delete cascade,
  subject text not null,
  body text not null,
  recipient text,
  status text not null default 'draft'
    check (status in ('draft', 'confirmed', 'sent', 'escalated', 'resolved')),
  confirmed_at timestamptz,
  sent_at timestamptz,
  follow_up_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.dmca_events (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  notice_id uuid references public.dmca_notices (id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists dmca_detections_creator_status_idx
  on public.dmca_detections (creator_id, status);

create index if not exists dmca_notices_creator_status_idx
  on public.dmca_notices (creator_id, status);

alter table public.dmca_creators enable row level security;
alter table public.dmca_watch_terms enable row level security;
alter table public.dmca_detections enable row level security;
alter table public.dmca_notices enable row level security;
alter table public.dmca_events enable row level security;

-- Explicit deny-all for client roles; service_role bypasses RLS.
create policy "dmca_creators_deny_all"
  on public.dmca_creators for all
  using (false) with check (false);

create policy "dmca_watch_terms_deny_all"
  on public.dmca_watch_terms for all
  using (false) with check (false);

create policy "dmca_detections_deny_all"
  on public.dmca_detections for all
  using (false) with check (false);

create policy "dmca_notices_deny_all"
  on public.dmca_notices for all
  using (false) with check (false);

create policy "dmca_events_deny_all"
  on public.dmca_events for all
  using (false) with check (false);
