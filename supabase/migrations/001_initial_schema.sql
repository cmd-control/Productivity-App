-- ============================================================================
-- Migration: 001_initial_schema.sql
-- Description: Initial database schema for Productivity App
-- Entities: tasks, habits, habit_logs, notes
-- Security: Row Level Security (RLS) on all user-owned tables
-- Target: PostgreSQL / Supabase
-- Execution status: REVIEW ONLY (Not yet executed)
-- ============================================================================

-- Ensure pgcrypto extension is available for UUID generation
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TASKS TABLE
-- ============================================================================
create table public.tasks (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    title text not null,
    description text,
    priority text not null default 'High',
    category text not null default 'Projects',
    start_date date not null default current_date,
    due_date date,
    is_completed boolean not null default false,
    completed_at timestamptz,
    created_at timestamptz not null default now(),

    -- Constraints
    constraint chk_tasks_title_non_empty check (length(trim(title)) > 0),
    constraint chk_tasks_priority check (priority in ('High', 'Medium', 'Low')),
    constraint chk_tasks_due_date_after_start check (due_date is null or due_date >= start_date),
    constraint chk_tasks_completion_timestamp check (
        (is_completed = false and completed_at is null) or
        (is_completed = true and completed_at is not null)
    )
);

comment on table public.tasks is 'User tasks with real date tracking for start and due dates.';
comment on column public.tasks.due_date is 'Optional task deadline. When null, task is unscheduled or open-ended.';
comment on column public.tasks.completed_at is 'Timestamp when is_completed was marked true.';

-- Validation function for habit frequency configurations:
-- 1. Daily: {"type": "daily"}
-- 2. Specific days: {"type": "specific_days", "days": ["Mon", "Wed", "Fri"]}
-- 3. Weekly target: {"type": "weekly", "targetDaysPerWeek": 4}
create or replace function public.validate_habit_frequency(freq jsonb)
returns boolean as $$
declare
    key_count int;
    f_type text;
    day_count int;
    distinct_day_count int;
    invalid_elem_count int;
    target_days numeric;
begin
    -- 1. Frequency must be a non-null JSON object
    if freq is null or jsonb_typeof(freq) <> 'object' then
        return false;
    end if;

    -- Check that 'type' key exists and is a JSON string
    if not (freq ? 'type') or jsonb_typeof(freq->'type') <> 'string' then
        return false;
    end if;

    -- Count total keys in the JSON object to enforce exact-key rules
    select count(*) into key_count from jsonb_object_keys(freq);
    f_type := freq->>'type';

    -- 2. Daily: exactly 1 key ("type" = "daily")
    if f_type = 'daily' then
        return key_count = 1;

    -- 3. Specific days: exactly 2 keys ("type" = "specific_days", "days" = [...])
    elsif f_type = 'specific_days' then
        if key_count <> 2 or not (freq ? 'days') or jsonb_typeof(freq->'days') <> 'array' then
            return false;
        end if;

        -- Validate array elements: must be non-empty, all strings, valid weekdays, no duplicates
        select 
            count(*),
            count(distinct (elem #>> '{}')),
            count(case 
                when jsonb_typeof(elem) <> 'string' 
                  or (elem #>> '{}') not in ('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun') 
                then 1 
            end)
        into day_count, distinct_day_count, invalid_elem_count
        from jsonb_array_elements(freq->'days') as items(elem);

        return day_count > 0 
           and invalid_elem_count = 0 
           and distinct_day_count = day_count;

    -- 4. Weekly target: exactly 2 keys ("type" = "weekly", "targetDaysPerWeek" = 1..7)
    elsif f_type = 'weekly' then
        if key_count <> 2 or not (freq ? 'targetDaysPerWeek') or jsonb_typeof(freq->'targetDaysPerWeek') <> 'number' then
            return false;
        end if;

        begin
            target_days := (freq->>'targetDaysPerWeek')::numeric;
            return target_days = floor(target_days) and target_days >= 1 and target_days <= 7;
        exception when others then
            return false;
        end;

    -- 5. Unsupported frequency type
    else
        return false;
    end if;
end;
$$ language plpgsql immutable;

-- ============================================================================
-- 2. HABITS TABLE
-- ============================================================================
create table public.habits (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    name text not null,
    description text,
    category text not null default 'Mindfulness',
    frequency jsonb not null default '{"type": "daily"}'::jsonb,
    start_date date not null default current_date,
    current_streak integer not null default 0,
    best_streak integer not null default 0,
    time_of_day text,
    created_at timestamptz not null default now(),

    -- Constraints
    constraint chk_habits_name_non_empty check (length(trim(name)) > 0),
    constraint chk_habits_current_streak_non_negative check (current_streak >= 0),
    constraint chk_habits_best_streak_non_negative check (best_streak >= 0),
    constraint chk_habits_time_of_day check (time_of_day is null or time_of_day in ('Morning', 'Afternoon', 'Evening', 'Anytime')),
    constraint chk_habits_frequency check (public.validate_habit_frequency(frequency)),

    -- Composite unique key required to allow composite foreign key reference from habit_logs
    constraint uq_habits_id_user_id unique (id, user_id)
);

comment on table public.habits is 'Habit definitions, recurrence frequency configurations, and cached streak metrics.';
comment on column public.habits.frequency is 'JSONB frequency config: {"type": "daily"}, {"type": "specific_days", "days": ["Mon", "Wed"]}, or {"type": "weekly", "targetDaysPerWeek": 4}.';
comment on column public.habits.current_streak is 'Cached active consecutive streak count for instant UI display.';

-- ============================================================================
-- 3. HABIT_LOGS TABLE (Daily Completion History)
-- ============================================================================
create table public.habit_logs (
    id uuid primary key default gen_random_uuid(),
    habit_id uuid not null,
    user_id uuid not null references auth.users(id) on delete cascade,
    completed_date date not null default current_date,
    created_at timestamptz not null default now(),

    -- Composite foreign key guarantees habit_logs.user_id matches habits.user_id.
    -- This physically prevents cross-user habit completion logs at the database engine level.
    constraint fk_habit_logs_habit_user foreign key (habit_id, user_id)
        references public.habits(id, user_id) on delete cascade,

    -- Prevent duplicate completions for the same habit on the same calendar day
    constraint uq_habit_logs_habit_date unique (habit_id, completed_date)
);

comment on table public.habit_logs is 'Discrete daily completion records for habits. Source of truth for history.';

-- ============================================================================
-- 4. NOTES TABLE
-- ============================================================================
create table public.notes (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    title text not null default '',
    content text not null default '',
    is_pinned boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

comment on table public.notes is 'User notes with markdown content, pinned state, and auto-updating updated_at.';

-- ============================================================================
-- 5. NOTES UPDATED_AT TRIGGER FUNCTION
-- ============================================================================
create or replace function public.set_notes_updated_at()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language plpgsql;

create trigger tr_notes_set_updated_at
    before update on public.notes
    for each row
    execute function public.set_notes_updated_at();

-- ============================================================================
-- 6. PERFORMANCE INDEXES
-- ============================================================================

-- Tasks: User queries, deadline filtering, and active/completed segment sorting
create index idx_tasks_user_id on public.tasks(user_id);
create index idx_tasks_user_due_date on public.tasks(user_id, due_date);
create index idx_tasks_user_is_completed on public.tasks(user_id, is_completed);

-- Habits: User habit listing
create index idx_habits_user_id on public.habits(user_id);

-- Habit Logs: Fast lookup of today's completions for all user habits
-- (Note: queries filtering by habit_id are already covered by uq_habit_logs_habit_date leading column)
create index idx_habit_logs_user_date on public.habit_logs(user_id, completed_date);

-- Notes: Fast lookup of user notes, pinned status, and chronological sorting
create index idx_notes_user_id on public.notes(user_id);
create index idx_notes_user_pinned on public.notes(user_id, is_pinned);
create index idx_notes_user_updated_at on public.notes(user_id, updated_at desc);

-- ============================================================================
-- 7. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable Row Level Security on all four tables
alter table public.tasks enable row level security;
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.notes enable row level security;

-- ----------------------------------------------------------------------------
-- Tasks RLS Policies
-- ----------------------------------------------------------------------------
create policy "tasks_select_own"
    on public.tasks for select
    to authenticated
    using (auth.uid() = user_id);

create policy "tasks_insert_own"
    on public.tasks for insert
    to authenticated
    with check (auth.uid() = user_id);

create policy "tasks_update_own"
    on public.tasks for update
    to authenticated
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

create policy "tasks_delete_own"
    on public.tasks for delete
    to authenticated
    using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- Habits RLS Policies
-- ----------------------------------------------------------------------------
create policy "habits_select_own"
    on public.habits for select
    to authenticated
    using (auth.uid() = user_id);

create policy "habits_insert_own"
    on public.habits for insert
    to authenticated
    with check (auth.uid() = user_id);

create policy "habits_update_own"
    on public.habits for update
    to authenticated
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

create policy "habits_delete_own"
    on public.habits for delete
    to authenticated
    using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- Habit Logs RLS Policies
-- (Only SELECT, INSERT, DELETE - no UPDATE policy per requirements)
-- ----------------------------------------------------------------------------
create policy "habit_logs_select_own"
    on public.habit_logs for select
    to authenticated
    using (auth.uid() = user_id);

create policy "habit_logs_insert_own"
    on public.habit_logs for insert
    to authenticated
    with check (auth.uid() = user_id);

create policy "habit_logs_delete_own"
    on public.habit_logs for delete
    to authenticated
    using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- Notes RLS Policies
-- ----------------------------------------------------------------------------
create policy "notes_select_own"
    on public.notes for select
    to authenticated
    using (auth.uid() = user_id);

create policy "notes_insert_own"
    on public.notes for insert
    to authenticated
    with check (auth.uid() = user_id);

create policy "notes_update_own"
    on public.notes for update
    to authenticated
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

create policy "notes_delete_own"
    on public.notes for delete
    to authenticated
    using (auth.uid() = user_id);
