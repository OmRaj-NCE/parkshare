-- ============================================================
-- ParkShare Migration 0007: expire stale holds safely
-- ============================================================

create or replace function public.expire_stale_holds()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  expired_count integer;
begin
  with expired as (
    update public.bookings
    set status = 'expired',
        hold_expires_at = null
    where status = 'awaiting_payment'
      and hold_expires_at is not null
      and hold_expires_at < now()
    returning id
  )
  select count(*) into expired_count from expired;

  return expired_count;
end;
$$;

-- Only authenticated users can call it (it is safe to call, it only expires)
grant execute on function public.expire_stale_holds() to authenticated;