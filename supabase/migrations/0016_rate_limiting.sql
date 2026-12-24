-- ============================================================
-- ParkShare Migration 0016: rate limiting
-- ============================================================

create table public.rate_limit_events (
  id uuid primary key default gen_random_uuid(),
  key text not null,
  created_at timestamptz not null default now()
);

create index rate_limit_events_key_created_idx
  on public.rate_limit_events (key, created_at desc);

-- Automatic cleanup: prune events older than 1 day on insert
create or replace function public.rate_limit_cleanup()
returns trigger
language plpgsql
as $$
begin
  delete from public.rate_limit_events
  where created_at < now() - interval '1 day';
  return new;
end;
$$;

create trigger rate_limit_events_cleanup
after insert on public.rate_limit_events
for each statement execute function public.rate_limit_cleanup();

-- Main rate limit check function
create or replace function public.check_rate_limit(
  p_key text,
  p_max_attempts integer,
  p_window_seconds integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
  v_oldest timestamptz;
begin
  -- Count events in the window
  select count(*) into v_count
  from public.rate_limit_events
  where key = p_key
    and created_at > now() - (p_window_seconds || ' seconds')::interval;

  if v_count >= p_max_attempts then
    select min(created_at) into v_oldest
    from public.rate_limit_events
    where key = p_key
      and created_at > now() - (p_window_seconds || ' seconds')::interval;

    return jsonb_build_object(
      'allowed', false,
      'current', v_count,
      'max', p_max_attempts,
      'retry_after_seconds', extract(epoch from (v_oldest + (p_window_seconds || ' seconds')::interval - now()))::integer
    );
  end if;

  insert into public.rate_limit_events (key) values (p_key);

  return jsonb_build_object('allowed', true, 'current', v_count + 1, 'max', p_max_attempts);
end;
$$;

grant execute on function public.check_rate_limit(text, integer, integer) to authenticated, anon;