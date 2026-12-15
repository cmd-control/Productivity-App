-- ============================================================================
-- Migration: 003_security_hardening.sql
-- Description: Hash app PIN, add server-side brute-force rate limiting,
--              and enforce input length CHECK constraints on user tables.
-- Target: PostgreSQL / Supabase (runs after 002_pin_backend.sql)
-- ============================================================================

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. HASH STORED APP PIN WITH BCRYPT (pgcrypto)
-- ============================================================================
update public.app_config
set value = crypt('2307', gen_salt('bf', 10)),
    updated_at = now()
where key = 'app_pin'
  and value not like '$2%';

-- ============================================================================
-- 2. SERVER-SIDE PIN RATE LIMITING STATE
-- ============================================================================
create table if not exists public.pin_rate_limit (
    id text primary key,
    failed_attempts integer not null default 0,
    locked_until timestamptz,
    updated_at timestamptz not null default now()
);

alter table public.pin_rate_limit enable row level security;

insert into public.pin_rate_limit (id, failed_attempts, locked_until)
values ('global', 0, null)
on conflict (id) do nothing;

create or replace function public.verify_app_pin(pin_input text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
    stored_hash text;
    v_failed integer;
    v_locked_until timestamptz;
    v_is_valid boolean := false;
begin
    if pin_input is null or length(pin_input) <> 4 or pin_input !~ '^[0-9]{4}$' then
        return false;
    end if;

    select failed_attempts, locked_until
    into v_failed, v_locked_until
    from public.pin_rate_limit
    where id = 'global'
    for update;

    if v_locked_until is not null and v_locked_until > now() then
        return false;
    end if;

    select value into stored_hash
    from public.app_config
    where key = 'app_pin';

    if stored_hash is null then
        return false;
    end if;

    if stored_hash like '$2%' then
        v_is_valid := (crypt(pin_input, stored_hash) = stored_hash);
    else
        v_is_valid := (pin_input = stored_hash);
    end if;

    if v_is_valid then
        update public.pin_rate_limit
        set failed_attempts = 0,
            locked_until = null,
            updated_at = now()
        where id = 'global';
        return true;
    else
        v_failed := coalesce(v_failed, 0) + 1;
        update public.pin_rate_limit
        set failed_attempts = v_failed,
            locked_until = case
                when v_failed >= 5 then now() + interval '60 seconds'
                else null
            end,
            updated_at = now()
        where id = 'global';
        return false;
    end if;
end;
$$;

grant execute on function public.verify_app_pin(text) to anon, authenticated;

-- ============================================================================
-- 3. INPUT LENGTH CONSTRAINTS ON USER TABLES
-- ============================================================================
alter table public.tasks
    drop constraint if exists chk_tasks_title_length,
    add constraint chk_tasks_title_length check (char_length(title) <= 200),
    drop constraint if exists chk_tasks_description_length,
    add constraint chk_tasks_description_length check (description is null or char_length(description) <= 2000),
    drop constraint if exists chk_tasks_category_length,
    add constraint chk_tasks_category_length check (char_length(category) <= 60);

alter table public.habits
    drop constraint if exists chk_habits_name_length,
    add constraint chk_habits_name_length check (char_length(name) <= 200),
    drop constraint if exists chk_habits_description_length,
    add constraint chk_habits_description_length check (description is null or char_length(description) <= 2000),
    drop constraint if exists chk_habits_category_length,
    add constraint chk_habits_category_length check (char_length(category) <= 60);

alter table public.notes
    drop constraint if exists chk_notes_title_length,
    add constraint chk_notes_title_length check (char_length(title) <= 300),
    drop constraint if exists chk_notes_content_length,
    add constraint chk_notes_content_length check (char_length(content) <= 50000);
