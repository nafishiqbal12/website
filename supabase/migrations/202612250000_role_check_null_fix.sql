-- Security fix: an unknown role must mean "no access".
--
-- For a user who is not a member, the role lookups return NULL. In SQL,
-- "NULL not in (...)" and "not NULL" are NULL, so "if ... then raise" never ran.
-- A signed-in outsider could create, edit and archive projects of another
-- organization, or invite themselves to it as an admin.
--
-- The helpers below now always return true or false, and each function that
-- compares a role directly replaces NULL with 'NONE' first. Only the lines with
-- "coalesce" (and the server exception in prevent_membership_mutation) changed.

CREATE OR REPLACE FUNCTION private.has_organization_role(p_organization_id uuid, p_required_role text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'private', 'public', 'pg_temp'
AS $function$
declare
  actor_role text;
begin
  actor_role := coalesce(private.current_active_organization_role(p_organization_id), 'NONE');

  return case p_required_role
    when 'MEMBER' then actor_role in ('MEMBER', 'ADMIN', 'OWNER')
    when 'ADMIN' then actor_role in ('ADMIN', 'OWNER')
    when 'OWNER' then actor_role = 'OWNER'
    else false
  end;
end;
$function$;

CREATE OR REPLACE FUNCTION private.has_project_role(p_project_id uuid, p_required_role text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'private', 'public', 'pg_temp'
AS $function$
declare
  project_role text;
begin
  project_role := coalesce(private.current_active_project_role(p_project_id), 'NONE');

  return case p_required_role
    when 'VIEWER' then project_role in ('VIEWER', 'CONTRIBUTOR', 'PROJECT_MANAGER')
    when 'CONTRIBUTOR' then project_role in ('CONTRIBUTOR', 'PROJECT_MANAGER')
    when 'PROJECT_MANAGER' then project_role = 'PROJECT_MANAGER'
    else false
  end;
end;
$function$;

CREATE OR REPLACE FUNCTION private.prevent_membership_mutation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'private', 'public', 'pg_temp'
AS $function$
declare
  organization_owner_id uuid;
  actor_role text;
begin
  select organization.owner_id
    into organization_owner_id
  from public.organizations as organization
  where organization.id = new.organization_id;

  if tg_op = 'INSERT' then
    if new.role = 'OWNER' then
      if new.status <> 'ACTIVE'
        or new.user_id is distinct from organization_owner_id
        or exists (
          select 1
          from public.organization_members as member
          where member.organization_id = new.organization_id
            and member.role = 'OWNER'
            and member.status = 'ACTIVE'
        ) then
        raise exception using
          errcode = '42501',
          message = 'Organization ownership must remain with the existing owner.';
      end if;
    end if;

    return new;
  end if;

  if old.id is distinct from new.id
    or old.organization_id is distinct from new.organization_id
    or old.user_id is distinct from new.user_id
    or old.created_at is distinct from new.created_at then
    raise exception using
      errcode = '42501',
      message = 'Membership identity and creation fields cannot be changed.';
  end if;

  if old.role = 'OWNER'
    and old.status = 'ACTIVE'
    and (old.role is distinct from new.role or old.status is distinct from new.status) then
    raise exception using
      errcode = '42501',
      message = 'The active organization owner cannot be changed in Phase 13.2.';
  end if;

  if new.role = 'OWNER'
    and (new.user_id is distinct from organization_owner_id or new.status <> 'ACTIVE') then
    raise exception using
      errcode = '42501',
      message = 'Ownership transfer is outside Phase 13.2.';
  end if;

  actor_role := coalesce(private.current_active_organization_role(old.organization_id), 'NONE');
  -- Without a signed-in user this is trusted server work, such as clearing invited_by when an account is deleted.
  if (select auth.uid()) is not null and actor_role not in ('OWNER', 'ADMIN') then
    raise exception using
      errcode = '42501',
      message = 'Only an active organization owner or admin can change membership.';
  end if;

  if actor_role = 'ADMIN' and new.role = 'OWNER' then
    raise exception using
      errcode = '42501',
      message = 'An organization admin cannot grant owner role.';
  end if;

  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION private.prevent_project_membership_mutation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'private', 'public', 'pg_temp'
AS $function$
declare
  project_organization_id uuid;
  actor_organization_role text;
  actor_project_role text;
begin
  select organization_id into project_organization_id from public.projects where id = new.project_id;
  if project_organization_id is null then
    raise exception using errcode = '23503', message = 'Project was not found.';
  end if;

  if tg_op = 'INSERT' then
    if private.current_active_organization_role(project_organization_id) is null then
      raise exception using errcode = '42501', message = 'An active organization membership is required for project access.';
    end if;

    if not exists (
      select 1
      from public.organization_members
      where organization_id = project_organization_id
        and user_id = new.user_id
        and status = 'ACTIVE'
    ) then
      raise exception using errcode = '42501', message = 'Project users must have active organization membership.';
    end if;

    actor_organization_role := coalesce(private.current_active_organization_role(project_organization_id), 'NONE');
    actor_project_role := coalesce(private.current_active_project_role(new.project_id), 'NONE');
    if actor_organization_role not in ('OWNER', 'ADMIN')
      and actor_project_role <> 'PROJECT_MANAGER' then
      raise exception using errcode = '42501', message = 'Only organization admins or project managers can manage project membership.';
    end if;

    if actor_organization_role not in ('OWNER', 'ADMIN') and new.role = 'PROJECT_MANAGER' then
      raise exception using errcode = '42501', message = 'Project managers cannot grant project manager role.';
    end if;

    return new;
  end if;

  if old.id is distinct from new.id
    or old.project_id is distinct from new.project_id
    or old.user_id is distinct from new.user_id
    or old.created_at is distinct from new.created_at then
    raise exception using errcode = '42501', message = 'Project membership identity and creation fields cannot be changed.';
  end if;

  actor_organization_role := coalesce(private.current_active_organization_role(project_organization_id), 'NONE');
  actor_project_role := coalesce(private.current_active_project_role(old.project_id), 'NONE');
  if actor_organization_role not in ('OWNER', 'ADMIN') and actor_project_role <> 'PROJECT_MANAGER' then
    raise exception using errcode = '42501', message = 'Only organization admins or project managers can manage project membership.';
  end if;

  if actor_organization_role not in ('OWNER', 'ADMIN') and (old.role = 'PROJECT_MANAGER' or new.role = 'PROJECT_MANAGER') then
    raise exception using errcode = '42501', message = 'Project managers cannot change project manager assignments.';
  end if;

  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.add_project_member(p_project_id uuid, p_user_id uuid, p_role text)
 RETURNS project_members
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
declare
  project_organization_id uuid;
  added_member public.project_members;
  actor_organization_role text;
  actor_project_role text;
begin
  if p_role not in ('PROJECT_MANAGER', 'CONTRIBUTOR', 'VIEWER') then
    raise exception using errcode = '22023', message = 'Invalid project membership role.';
  end if;

  select organization_id into project_organization_id from public.projects where id = p_project_id;
  if project_organization_id is null then
    raise exception using errcode = 'P0002', message = 'Project was not found.';
  end if;

  actor_organization_role := coalesce(private.current_active_organization_role(project_organization_id), 'NONE');
  actor_project_role := coalesce(private.current_active_project_role(p_project_id), 'NONE');
  if actor_organization_role not in ('OWNER', 'ADMIN') and actor_project_role <> 'PROJECT_MANAGER' then
    raise exception using errcode = '42501', message = 'Only organization admins or project managers can add project members.';
  end if;

  if actor_organization_role not in ('OWNER', 'ADMIN') and p_role = 'PROJECT_MANAGER' then
    raise exception using errcode = '42501', message = 'Project managers cannot grant project manager role.';
  end if;

  if not exists (
    select 1 from public.organization_members
    where organization_id = project_organization_id and user_id = p_user_id and status = 'ACTIVE'
  ) then
    raise exception using errcode = '42501', message = 'The project user must have active organization membership.';
  end if;

  insert into public.project_members (project_id, user_id, role, status)
  values (p_project_id, p_user_id, p_role, 'ACTIVE')
  returning * into added_member;

  return added_member;
end;
$function$;

CREATE OR REPLACE FUNCTION public.update_project_membership(p_membership_id uuid, p_role text, p_status text)
 RETURNS project_members
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
declare
  target_member public.project_members;
  updated_member public.project_members;
  project_organization_id uuid;
  actor_organization_role text;
  actor_project_role text;
begin
  if p_role not in ('PROJECT_MANAGER', 'CONTRIBUTOR', 'VIEWER') then
    raise exception using errcode = '22023', message = 'Invalid project membership role.';
  end if;
  if p_status not in ('PENDING', 'ACTIVE', 'SUSPENDED', 'REMOVED') then
    raise exception using errcode = '22023', message = 'Invalid project membership status.';
  end if;

  select * into target_member from public.project_members where id = p_membership_id for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Project membership was not found.';
  end if;

  select organization_id into project_organization_id from public.projects where id = target_member.project_id;
  actor_organization_role := coalesce(private.current_active_organization_role(project_organization_id), 'NONE');
  actor_project_role := coalesce(private.current_active_project_role(target_member.project_id), 'NONE');
  if actor_organization_role not in ('OWNER', 'ADMIN') and actor_project_role <> 'PROJECT_MANAGER' then
    raise exception using errcode = '42501', message = 'Only organization admins or project managers can update project membership.';
  end if;
  if actor_organization_role not in ('OWNER', 'ADMIN') and (target_member.role = 'PROJECT_MANAGER' or p_role = 'PROJECT_MANAGER') then
    raise exception using errcode = '42501', message = 'Project managers cannot change project manager assignments.';
  end if;

  update public.project_members
  set role = p_role,
      status = p_status
  where id = p_membership_id
  returning * into updated_member;

  return updated_member;
end;
$function$;

CREATE OR REPLACE FUNCTION public.remove_project_member(p_membership_id uuid)
 RETURNS project_members
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
declare
  target_member public.project_members;
  removed_member public.project_members;
  project_organization_id uuid;
  actor_organization_role text;
  actor_project_role text;
begin
  select * into target_member from public.project_members where id = p_membership_id for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Project membership was not found.';
  end if;

  select organization_id into project_organization_id from public.projects where id = target_member.project_id;
  actor_organization_role := coalesce(private.current_active_organization_role(project_organization_id), 'NONE');
  actor_project_role := coalesce(private.current_active_project_role(target_member.project_id), 'NONE');

  if actor_organization_role not in ('OWNER', 'ADMIN') and actor_project_role <> 'PROJECT_MANAGER' then
    raise exception using errcode = '42501', message = 'Only organization admins or project managers can remove project members.';
  end if;

  if actor_organization_role not in ('OWNER', 'ADMIN') and target_member.role = 'PROJECT_MANAGER' then
    raise exception using errcode = '42501', message = 'Project managers cannot remove project manager assignments.';
  end if;

  update public.project_members
  set status = 'REMOVED'
  where id = p_membership_id
  returning * into removed_member;

  return removed_member;
end;
$function$;

CREATE OR REPLACE FUNCTION public.select_project_service(p_project_id uuid, p_offering_id uuid, p_requested_scope jsonb DEFAULT '{}'::jsonb)
 RETURNS project_services
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
declare
  selected_service public.project_services;
  existing_service public.project_services;
  project_organization_id uuid;
  offering_is_active boolean;
  service_is_active boolean;
  pillar_is_active boolean;
  actor_organization_role text;
  actor_project_role text;
begin
  select project.organization_id into project_organization_id
  from public.projects as project
  where project.id = p_project_id
    and project.status = 'ACTIVE';

  if project_organization_id is null then
    raise exception using errcode = 'P0002', message = 'Project was not found or is not active.';
  end if;

  actor_organization_role := coalesce(private.current_active_organization_role(project_organization_id), 'NONE');
  actor_project_role := coalesce(private.current_active_project_role(p_project_id), 'NONE');
  if actor_organization_role not in ('OWNER', 'ADMIN') and actor_project_role <> 'PROJECT_MANAGER' then
    raise exception using errcode = '42501', message = 'Only organization admins or project managers can select project services.';
  end if;

  select offering.is_active,
         service.is_active,
         pillar.is_active
    into offering_is_active, service_is_active, pillar_is_active
  from public.service_offerings as offering
  join public.catalog_services as service on service.id = offering.service_id
  join public.catalog_pillars as pillar on pillar.id = service.pillar_id
  where offering.id = p_offering_id
    and offering.effective_from <= timezone('utc', now())
    and (offering.effective_until is null or offering.effective_until > timezone('utc', now()));

  if not found or not offering_is_active or not service_is_active or not pillar_is_active then
    raise exception using errcode = '22023', message = 'The selected service offering is not active.';
  end if;

  select * into existing_service
  from public.project_services
  where project_id = p_project_id
    and offering_id = p_offering_id;

  if found then
    return existing_service;
  end if;

  insert into public.project_services (
    project_id,
    offering_id,
    status,
    requested_scope,
    scope_snapshot,
    created_by
  )
  values (
    p_project_id,
    p_offering_id,
    'REQUESTED',
    coalesce(p_requested_scope, '{}'::jsonb),
    '{}'::jsonb,
    (select auth.uid())
  )
  returning * into selected_service;

  return selected_service;
end;
$function$;

