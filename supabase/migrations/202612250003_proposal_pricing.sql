-- The customer must see the price that they accept, and can only be charged up to it.

-- Reads a price in cents. Returns NULL for anything that is not a whole number.
create or replace function private.price_minor(p_snapshot jsonb, p_key text)
returns bigint
language sql
immutable
set search_path = pg_catalog, pg_temp
as $$
  select case when jsonb_typeof(p_snapshot -> p_key) = 'number' and (p_snapshot ->> p_key) ~ '^[0-9]{1,8}$'
    then (p_snapshot ->> p_key)::bigint end;
$$;

revoke all on function private.price_minor(jsonb, text) from public, anon, authenticated;

-- 1. A proposal can only be sent when every item has a price and the total is right.
create or replace function private.check_proposal_price()
returns trigger
language plpgsql
security definer
set search_path = private, public, pg_temp
as $$
declare
  total bigint := private.price_minor(new.commercial_snapshot, 'total_minor');
  item_count integer;
  priced_count integer;
  item_total bigint;
  items jsonb;
begin
  select count(*), count(private.price_minor(item.commercial_snapshot, 'price_minor')),
    sum(private.price_minor(item.commercial_snapshot, 'price_minor')),
    jsonb_agg(jsonb_build_object('service', item.service_code, 'offering', item.offering_name, 'price', item.commercial_snapshot -> 'price_minor') order by item.sort_order, item.id)
  into item_count, priced_count, item_total, items
  from public.proposal_items item
  where item.proposal_version_id = new.id;

  if item_count = 0 or priced_count <> item_count then
    raise exception using errcode = '22023', message = 'Every service in the proposal needs a price.';
  end if;
  if total is null or total < 50 or total <> item_total then
    raise exception using errcode = '22023', message = 'The proposal total must equal its item prices and be at least 0.50 USD.';
  end if;

  -- A real fingerprint of what the customer sees. It cannot change after the proposal is sent.
  new.content_checksum := encode(sha256(convert_to(new.commercial_snapshot::text || new.scope_snapshot::text || items::text, 'UTF8')), 'hex');
  return new;
end;
$$;

revoke all on function private.check_proposal_price() from public, anon, authenticated;

create trigger check_proposal_price
before update on public.proposal_versions
for each row
when (new.status = 'SENT' and old.status is distinct from 'SENT')
execute function private.check_proposal_price();

-- 2. An agreement must contain readable terms, and its checksum must match them.
create or replace function private.check_agreement_terms()
returns trigger
language plpgsql
security definer
set search_path = private, public, pg_temp
as $$
declare
  terms text := btrim(coalesce(new.terms_snapshot ->> 'text', ''));
begin
  if length(terms) < 40 or length(terms) > 60000 then
    raise exception using errcode = '22023', message = 'Write the agreement terms before you send them.';
  end if;
  new.content_checksum := encode(sha256(convert_to(new.terms_snapshot ->> 'text', 'UTF8')), 'hex');
  return new;
end;
$$;

revoke all on function private.check_agreement_terms() from public, anon, authenticated;

create trigger check_agreement_terms
before insert on public.agreement_versions
for each row execute function private.check_agreement_terms();

-- 3. Payments need an accepted agreement and can never pass the accepted total.
create or replace function private.check_payment_total()
returns trigger
language plpgsql
security definer
set search_path = private, public, pg_temp
as $$
declare
  accepted_total bigint;
  already_requested bigint;
begin
  -- Two requests at the same time must not both see the old sum.
  perform pg_advisory_xact_lock(hashtextextended(new.proposal_version_id::text, 0));

  select private.price_minor(commercial_snapshot, 'total_minor') into accepted_total
  from public.proposal_versions where id = new.proposal_version_id;
  if accepted_total is null then
    raise exception using errcode = '22023', message = 'The accepted proposal has no price.';
  end if;
  if new.agreement_version_id is null then
    raise exception using errcode = '22023', message = 'The customer must accept the agreement before you request a payment.';
  end if;

  select coalesce(sum(amount_minor), 0) into already_requested
  from public.payment_obligations
  where proposal_version_id = new.proposal_version_id and status = 'PENDING';
  if already_requested + new.amount_minor > accepted_total then
    raise exception using errcode = '22023', message = 'The payments would be higher than the accepted total.';
  end if;
  return new;
end;
$$;

revoke all on function private.check_payment_total() from public, anon, authenticated;

create trigger check_payment_total
before insert on public.payment_obligations
for each row execute function private.check_payment_total();

-- 4. A paid request cannot be paid again or cancelled.
create or replace function private.check_not_paid()
returns trigger
language plpgsql
security definer
set search_path = private, public, pg_temp
as $$
declare
  obligation_id uuid;
begin
  if tg_table_name = 'payment_attempts' then
    obligation_id := new.payment_obligation_id;
  else
    obligation_id := new.id;
  end if;
  if exists (select 1 from public.payment_settlements where payment_obligation_id = obligation_id) then
    raise exception using errcode = '22023', message = 'This payment is already complete.';
  end if;
  return new;
end;
$$;

revoke all on function private.check_not_paid() from public, anon, authenticated;

create trigger check_attempt_not_paid
before insert on public.payment_attempts
for each row execute function private.check_not_paid();

create trigger check_obligation_not_paid
before update on public.payment_obligations
for each row
when (new.status is distinct from old.status)
execute function private.check_not_paid();

-- 5. Staff can withdraw a sent proposal, for example when the price is wrong.
create or replace function public.withdraw_proposal(p_proposal_id uuid)
returns public.proposals
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  target_proposal public.proposals;
begin
  select * into target_proposal from public.proposals where id = p_proposal_id for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Proposal was not found.';
  end if;
  if not private.commercial_staff(target_proposal.organization_id) then
    raise exception using errcode = '42501', message = 'Only BlockWaveLab staff can withdraw proposals.';
  end if;
  if target_proposal.status not in ('SENT', 'VIEWED') then
    raise exception using errcode = '22023', message = 'Only a sent proposal can be withdrawn.';
  end if;

  update public.proposal_versions set status = 'CANCELLED' where id = target_proposal.current_version_id;
  update public.proposals set status = 'CANCELLED' where id = p_proposal_id returning * into target_proposal;
  perform private.record_commercial_audit('proposal_cancelled', target_proposal.organization_id, target_proposal.project_id, p_proposal_id, target_proposal.current_version_id);
  return target_proposal;
end;
$$;

revoke all on function public.withdraw_proposal(uuid) from public, anon;
grant execute on function public.withdraw_proposal(uuid) to authenticated;

-- 6. Customers do not see drafts. Items follow, because their policy reads the version.
drop policy "Accessible members can view proposals" on public.proposals;
create policy "Accessible members can view proposals" on public.proposals for select to authenticated using (
  private.has_organization_role(organization_id, 'MEMBER')
  and (project_id is null or private.has_project_access(project_id))
  and (status not in ('DRAFT', 'INTERNAL_REVIEW') or public.is_platform_staff())
);

drop policy "Accessible members can view proposal versions" on public.proposal_versions;
create policy "Accessible members can view proposal versions" on public.proposal_versions for select to authenticated using (
  (status not in ('DRAFT', 'INTERNAL_REVIEW') or public.is_platform_staff())
  and exists (
    select 1 from public.proposals proposal
    where proposal.id = proposal_id
      and private.has_organization_role(proposal.organization_id, 'MEMBER')
      and (proposal.project_id is null or private.has_project_access(proposal.project_id))
  )
);
