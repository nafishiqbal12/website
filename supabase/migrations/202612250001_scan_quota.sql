-- Watch module: rate limit for the public contract scanner.
-- Stores a salted hash of the caller's IP address, never the address itself.

create table if not exists private.scan_quota (
  client_key text not null,
  window_start timestamptz not null,
  request_count integer not null default 1,
  primary key (client_key, window_start)
);

create index if not exists scan_quota_window_start_idx on private.scan_quota (window_start);

alter table private.scan_quota enable row level security;
revoke all on table private.scan_quota from public, anon, authenticated;

create or replace function public.consume_scan_quota(
  p_client_key text,
  p_client_limit integer default 10,
  p_global_limit integer default 120
)
returns boolean
language plpgsql
security definer
set search_path = private, public, pg_temp
as $$
declare
  current_window timestamptz := date_trunc('minute', now());
  used integer;
begin
  if p_client_key is null or length(p_client_key) <> 64 then
    raise exception using errcode = '22023', message = 'A hashed client key is required.';
  end if;

  delete from private.scan_quota where window_start < current_window - interval '10 minutes';

  insert into private.scan_quota as quota (client_key, window_start)
  values (p_client_key, current_window)
  on conflict (client_key, window_start) do update set request_count = quota.request_count + 1
  returning request_count into used;
  if used > p_client_limit then
    return false;
  end if;

  -- The global limit protects the RPC bill when many addresses are used at once.
  insert into private.scan_quota as quota (client_key, window_start)
  values ('global', current_window)
  on conflict (client_key, window_start) do update set request_count = quota.request_count + 1
  returning request_count into used;
  return used <= p_global_limit;
end;
$$;

revoke all on function public.consume_scan_quota(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_scan_quota(text, integer, integer) to service_role;

comment on function public.consume_scan_quota(text, integer, integer) is
  'Counts one public scan against a per-client and a global limit. Service role only.';
