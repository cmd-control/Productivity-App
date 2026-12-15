-- ============================================================================
-- Migration: 002_pin_backend.sql
-- Description: Backend RPCs, PIN verification, streak sync, and realtime setup
-- Target: PostgreSQL / Supabase (runs after 001_initial_schema.sql)
-- ============================================================================

-- ============================================================================
-- 1. APP CONFIG & PIN VERIFICATION
-- ============================================================================
create table if not exists public.app_config (
    key text primary key,
    value text not null,
    updated_at timestamptz not null default now()
);

alter table public.app_config enable row level security;

-- No direct client SELECT/INSERT/UPDATE/DELETE policies on app_config;
-- PIN verification is exposed only via the SECURITY DEFINER RPC below.

insert into public.app_config (key, value)
values ('app_pin', '2307')
on conflict (key) do update set value = excluded.value, updated_at = now();

create or replace function public.verify_app_pin(pin_input text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
    stored_pin text;
begin
    select value into stored_pin
    from public.app_config
    where key = 'app_pin';

    if stored_pin is null then
        return pin_input = '2307';
    end if;

    return pin_input = stored_pin;
end;
$$;

grant execute on function public.verify_app_pin(text) to anon, authenticated;

-- ============================================================================
-- 2. ATOMIC HABIT COMPLETION TOGGLE RPC
-- ============================================================================
create or replace function public.toggle_habit_completion(
    p_habit_id uuid,
    p_completed_date date default current_date,
    p_is_completed boolean default true,
    p_current_streak integer default null,
    p_best_streak integer default null
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
    v_user_id uuid := auth.uid();
begin
    if v_user_id is null then
        raise exception 'Not authenticated';
    end if;

    if p_is_completed then
        insert into public.habit_logs (habit_id, user_id, completed_date)
        values (p_habit_id, v_user_id, p_completed_date)
        on conflict (habit_id, completed_date) do nothing;
    else
        delete from public.habit_logs
        where habit_id = p_habit_id
          and user_id = v_user_id
          and completed_date = p_completed_date;
    end if;

    if p_current_streak is not null or p_best_streak is not null then
        update public.habits
        set
            current_streak = coalesce(p_current_streak, current_streak),
            best_streak = greatest(best_streak, coalesce(p_best_streak, best_streak))
        where id = p_habit_id
          and user_id = v_user_id;
    end if;
end;
$$;

grant execute on function public.toggle_habit_completion(uuid, date, boolean, integer, integer) to authenticated;

-- ============================================================================
-- 3. WORKSPACE ANALYTICS SUMMARY RPC
-- ============================================================================
create or replace function public.get_workspace_summary()
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
    v_user_id uuid := auth.uid();
    v_tasks_total integer;
    v_tasks_completed integer;
    v_habits_total integer;
    v_habits_completed_today integer;
    v_notes_total integer;
begin
    if v_user_id is null then
        raise exception 'Not authenticated';
    end if;

    select count(*), count(*) filter (where is_completed)
    into v_tasks_total, v_tasks_completed
    from public.tasks
    where user_id = v_user_id;

    select count(*)
    into v_habits_total
    from public.habits
    where user_id = v_user_id;

    select count(distinct habit_id)
    into v_habits_completed_today
    from public.habit_logs
    where user_id = v_user_id
      and completed_date = current_date;

    select count(*)
    into v_notes_total
    from public.notes
    where user_id = v_user_id;

    return jsonb_build_object(
        'tasks_total', v_tasks_total,
        'tasks_completed', v_tasks_completed,
        'habits_total', v_habits_total,
        'habits_completed_today', v_habits_completed_today,
        'notes_total', v_notes_total
    );
end;
$$;

grant execute on function public.get_workspace_summary() to authenticated;

-- ============================================================================
-- 4. ENABLE SUPABASE REALTIME FOR USER TABLES
-- ============================================================================
do $$
begin
    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tasks'
    ) then
        alter publication supabase_realtime add table public.tasks;
    end if;

    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'habits'
    ) then
        alter publication supabase_realtime add table public.habits;
    end if;

    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'habit_logs'
    ) then
        alter publication supabase_realtime add table public.habit_logs;
    end if;

    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notes'
    ) then
        alter publication supabase_realtime add table public.notes;
    end if;
end;
$$;
