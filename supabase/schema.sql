-- =====================================================================
--  Haathi Home — CRM schema
--  Run this once in Supabase: SQL Editor -> New query -> paste -> Run
-- =====================================================================

-- ---------------------------------------------------------------
-- Live state of every plot. Geometry stays in data/projects/*.json;
-- only what changes day to day lives here.
-- ---------------------------------------------------------------
create table if not exists public.plot_states (
  project_slug text        not null,
  plot_id      text        not null,
  status       text        not null default 'available'
                           check (status in ('available','reserved','booked','sold')),
  buyer_name   text,
  buyer_phone  text,
  amount       numeric,
  booked_at    date,
  agent        text,
  notes        text,
  updated_at   timestamptz not null default now(),
  primary key (project_slug, plot_id)
);

create index if not exists plot_states_project_idx on public.plot_states (project_slug);
create index if not exists plot_states_status_idx  on public.plot_states (project_slug, status);

-- ---------------------------------------------------------------
-- Enquiries captured by the viewer, with the plot number attached so
-- the sales team knows exactly what the buyer was looking at.
-- ---------------------------------------------------------------
create table if not exists public.leads (
  id           uuid        primary key default gen_random_uuid(),
  received_at  timestamptz not null default now(),
  name         text        not null,
  phone        text        not null,
  budget       text,
  message      text,
  project_slug text,
  plot_id      text,
  status       text        not null default 'new'
                           check (status in ('new','contacted','visit','negotiating','won','lost')),
  notes        text
);

create index if not exists leads_project_idx  on public.leads (project_slug, received_at desc);
create index if not exists leads_status_idx   on public.leads (status);

-- ---------------------------------------------------------------
-- Audit trail: who changed which plot, and when. Useful when a broker
-- insists a plot "was available yesterday".
-- ---------------------------------------------------------------
create table if not exists public.plot_history (
  id           bigserial   primary key,
  project_slug text        not null,
  plot_id      text        not null,
  old_status   text,
  new_status   text,
  changed_at   timestamptz not null default now(),
  changed_by   text
);

create index if not exists plot_history_plot_idx
  on public.plot_history (project_slug, plot_id, changed_at desc);

create or replace function public.log_plot_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and old.status is not distinct from new.status then
    return new;
  end if;
  insert into public.plot_history (project_slug, plot_id, old_status, new_status, changed_by)
  values (new.project_slug, new.plot_id,
          case when tg_op = 'UPDATE' then old.status else null end,
          new.status, new.agent);
  return new;
end;
$$;

drop trigger if exists plot_states_history on public.plot_states;
create trigger plot_states_history
  after insert or update on public.plot_states
  for each row execute function public.log_plot_status_change();

-- ---------------------------------------------------------------
-- Row level security.
--
-- The app talks to these tables with the SERVICE ROLE key from server
-- code only, which bypasses RLS. RLS is enabled with no permissive
-- policy so that the public anon key cannot read buyer names, phone
-- numbers or deal values even if it leaks.
-- ---------------------------------------------------------------
alter table public.plot_states  enable row level security;
alter table public.leads        enable row level security;
alter table public.plot_history enable row level security;
