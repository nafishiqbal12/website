-- Security fix: the seller's actions need a seller role.
--
-- Until now, the owner of a customer organization could create a proposal,
-- choose its price, create the payment and mark the delivery as complete.
-- These actions now need a BlockWaveLab staff account. Customers can still
-- request services, accept proposals and agreements, and pay.
--
-- Add the first staff member in the Supabase SQL editor:
--   insert into private.platform_staff (user_id)
--   select id from auth.users where email = 'you@example.com';

create table if not exists private.platform_staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default timezone('utc', now())
);

alter table private.platform_staff enable row level security;
revoke all on table private.platform_staff from public, anon, authenticated;

comment on table private.platform_staff is
  'BlockWaveLab staff. Change it only in the SQL editor. No API role can read or write it.';

create or replace function public.is_platform_staff()
returns boolean
language sql
stable
security definer
set search_path = private, public, pg_temp
as $$
  select exists (select 1 from private.platform_staff where user_id = (select auth.uid()));
$$;

revoke all on function public.is_platform_staff() from public, anon;
grant execute on function public.is_platform_staff() to authenticated;

create or replace function private.commercial_staff(p_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = private, public, pg_temp
as $$
  select public.is_platform_staff()
    and exists (select 1 from public.organizations where id = p_organization_id and status = 'ACTIVE');
$$;

revoke all on function private.commercial_staff(uuid) from public, anon;
grant execute on function private.commercial_staff(uuid) to authenticated;

-- Staff can read customer workspaces. This gives no ADMIN or OWNER power.
create or replace function private.has_organization_role(p_organization_id uuid, p_required_role text)
returns boolean
language plpgsql
stable
security definer
set search_path = private, public, pg_temp
as $$
declare
  actor_role text;
begin
  actor_role := coalesce(private.current_active_organization_role(p_organization_id), 'NONE');

  return case p_required_role
    when 'MEMBER' then actor_role in ('MEMBER', 'ADMIN', 'OWNER') or public.is_platform_staff()
    when 'ADMIN' then actor_role in ('ADMIN', 'OWNER')
    when 'OWNER' then actor_role = 'OWNER'
    else false
  end;
end;
$$;

create or replace function private.has_project_access(p_project_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = private, public, pg_temp
as $$
declare
  project_organization_id uuid;
begin
  select organization_id into project_organization_id from public.projects where id = p_project_id;
  if project_organization_id is null then
    return false;
  end if;
  if public.is_platform_staff() then
    return true;
  end if;
  if coalesce(private.current_active_organization_role(project_organization_id), 'NONE') in ('OWNER', 'ADMIN') then
    return true;
  end if;
  return private.current_active_project_role(p_project_id) is not null;
end;
$$;

-- Replace the owner check with the staff check in every seller function.
-- The rest of each function stays exactly as it was. The migration stops if a
-- function is missing or does not contain the check.
do $migration$
declare
  function_name text;
  definition text;
  updated text;
begin
  foreach function_name in array array[
    'create_proposal', 'create_proposal_version', 'issue_proposal',
    'create_agreement', 'create_agreement_version',
    'create_payment_obligation', 'cancel_payment_obligation', 'expire_payment_obligation',
    'create_payment_attempt', 'transition_payment_attempt',
    'pause_entitlement', 'resume_entitlement', 'cancel_entitlement', 'expire_entitlement',
    'pause_delivery_activation', 'resume_delivery_activation', 'complete_delivery_activation', 'cancel_delivery_activation',
    'pause_implementation_record', 'resume_implementation_record', 'complete_implementation_record', 'cancel_implementation_record',
    'pause_deployment_record', 'resume_deployment_record', 'complete_deployment_record', 'cancel_deployment_record',
    'pause_observation_record', 'resume_observation_record', 'complete_observation_record', 'cancel_observation_record',
    'pause_stabilization_record', 'resume_stabilization_record', 'complete_stabilization_record', 'cancel_stabilization_record',
    'pause_handover_record', 'resume_handover_record', 'complete_handover_record', 'cancel_handover_record',
    'pause_ongoing_service_record', 'resume_ongoing_service_record', 'complete_ongoing_service_record', 'cancel_ongoing_service_record'
  ] loop
    definition := pg_get_functiondef(('public.' || function_name)::regproc);
    updated := replace(definition, 'private.commercial_owner(', 'private.commercial_staff(');
    if updated = definition then
      raise exception 'The owner check was not found in %.', function_name;
    end if;
    updated := regexp_replace(updated, 'Only the (active )?organization owner', 'Only BlockWaveLab staff', 'g');
    execute updated;
  end loop;
end;
$migration$;

alter function public.handle_new_user_profile() set search_path = public, pg_temp;
