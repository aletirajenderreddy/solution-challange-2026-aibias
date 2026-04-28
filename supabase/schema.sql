create extension if not exists "uuid-ossp" with schema extensions;

create table if not exists public.organisations (
  id uuid primary key default extensions.uuid_generate_v4(),
  name text not null,
  plan text default 'free' check (plan in ('free','pro')),
  audit_count integer default 0,
  last_audit_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  org_id uuid references public.organisations(id),
  display_name text,
  role text default 'analyst' check (role in ('admin','analyst','viewer')),
  preferred_language text default 'en' check (preferred_language in ('en','hi')),
  fcm_token text,
  created_at timestamptz default now(),
  last_login_at timestamptz default now()
);

create table if not exists public.audits (
  id uuid primary key default extensions.uuid_generate_v4(),
  org_id uuid references public.organisations(id) on delete cascade,
  user_id uuid references auth.users(id),
  status text default 'pending' check (status in ('pending','processing','completed','failed')),
  use_case text not null,
  dataset_rows integer,
  dataset_cols integer,
  fairness_score integer,
  risk_level text check (risk_level in ('low','medium','high','critical')),
  bias_detected boolean default false,
  pdf_url text,
  dataset_url text,
  full_report jsonb,
  ai_provider text default 'gemini' check (ai_provider in ('gemini','deepseek')),
  progress_steps jsonb default '[]'::jsonb,
  error_message text,
  mitigation_applied boolean default false,
  mitigation_stage text check (mitigation_stage in ('pre','in','post')),
  pre_mitigation_score integer,
  created_at timestamptz default now(),
  completed_at timestamptz
);

create table if not exists public.chatbot_sessions (
  id uuid primary key default extensions.uuid_generate_v4(),
  org_id uuid references public.organisations(id),
  user_id uuid references auth.users(id),
  messages jsonb default '[]'::jsonb,
  started_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.audit_events (
  id uuid primary key default extensions.uuid_generate_v4(),
  audit_id uuid references public.audits(id) on delete cascade,
  org_id uuid references public.organisations(id) on delete cascade,
  user_id uuid references auth.users(id),
  event_type text not null,
  event_payload jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create index if not exists idx_audits_org_id on public.audits(org_id);
create index if not exists idx_audits_status on public.audits(status);
create index if not exists idx_audits_created_at on public.audits(created_at desc);
create index if not exists idx_profiles_org_id on public.profiles(org_id);
create index if not exists idx_audit_events_audit_id on public.audit_events(audit_id);
create index if not exists idx_audit_events_org_id on public.audit_events(org_id);

alter table public.organisations enable row level security;
alter table public.profiles enable row level security;
alter table public.audits enable row level security;
alter table public.chatbot_sessions enable row level security;
alter table public.audit_events enable row level security;

create or replace function public.get_dashboard_stats(p_org_id uuid)
returns jsonb
language sql
security definer
set search_path = public
as $$
  with scoped as (
    select * from public.audits where org_id = p_org_id
  ), scored as (
    select fairness_score from scoped where fairness_score is not null
  )
  select jsonb_build_object(
    'total_audits', (select count(*) from scoped),
    'avg_fairness_score', coalesce((select round(avg(fairness_score)::numeric, 2) from scored), 0),
    'high_risk_audits', (select count(*) from scoped where risk_level in ('high','critical')),
    'datasets_analysed', (select count(*) from scoped),
    'completed_audits', (select count(*) from scoped where status = 'completed'),
    'failed_audits', (select count(*) from scoped where status = 'failed')
  );
$$;

drop policy if exists organisations_member_select on public.organisations;
create policy organisations_member_select on public.organisations
  for select using (
    id = (select p.org_id from public.profiles p where p.id = auth.uid())
  );

drop policy if exists profiles_own_select on public.profiles;
create policy profiles_own_select on public.profiles
  for select using (id = auth.uid());

drop policy if exists profiles_own_update on public.profiles;
create policy profiles_own_update on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists audits_org_select on public.audits;
create policy audits_org_select on public.audits
  for select using (
    org_id = (select p.org_id from public.profiles p where p.id = auth.uid())
    or user_id = auth.uid()
  );

drop policy if exists chatbot_sessions_own_select on public.chatbot_sessions;
create policy chatbot_sessions_own_select on public.chatbot_sessions
  for select using (user_id = auth.uid());

drop policy if exists chatbot_sessions_own_insert on public.chatbot_sessions;
create policy chatbot_sessions_own_insert on public.chatbot_sessions
  for insert with check (user_id = auth.uid());

drop policy if exists chatbot_sessions_own_update on public.chatbot_sessions;
create policy chatbot_sessions_own_update on public.chatbot_sessions
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists audit_events_org_select on public.audit_events;
create policy audit_events_org_select on public.audit_events
  for select using (
    org_id = (select p.org_id from public.profiles p where p.id = auth.uid())
    or user_id = auth.uid()
  );

insert into storage.buckets (id, name, public)
values ('fairsight-files', 'fairsight-files', true)
on conflict (id) do update set public = excluded.public;
