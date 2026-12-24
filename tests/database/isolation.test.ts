import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

// Runs the real migrations in an in-process Postgres and acts as real signed-in roles.
// Only the parts of Supabase that the migrations rely on are stubbed.
const SUPABASE_STUB = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb, raw_app_meta_data jsonb default '{}'::jsonb, email_confirmed_at timestamptz default now(), created_at timestamptz default now());
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;
const ALICE = '00000000-0000-4000-8000-00000000000a';
const BOB = '00000000-0000-4000-8000-00000000000b';
const CAROL = '00000000-0000-4000-8000-00000000000c';
const STAFF = '00000000-0000-4000-8000-00000000000d';

const db = new PGlite();
let aliceOrg = '';
let aliceProject = '';

async function as<T = Record<string, unknown>>(role: string, user: string | null, sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user ?? '']);
    await tx.exec(`set local role ${role}`);
    return tx.query<T>(sql, params);
  });
}

beforeAll(async () => {
  await db.exec(SUPABASE_STUB);
  for (const file of fs.readdirSync('supabase/migrations').sort()) {
    await db.exec(fs.readFileSync(`supabase/migrations/${file}`, 'utf8')).catch((error) => {
      throw new Error(`${file}: ${error.message}`);
    });
  }
  await db.query(`insert into auth.users (id, email) values ($1, 'alice@example.test'), ($2, 'bob@example.test'), ($3, 'carol@example.test'), ($4, 'staff@example.test')`, [ALICE, BOB, CAROL, STAFF]);
  await db.query(`insert into private.platform_staff (user_id) values ($1)`, [STAFF]);
  aliceOrg = (await as<{ id: string }>('authenticated', ALICE, `select id from public.create_organization('Alice Labs')`)).rows[0].id;
  aliceProject = (await as<{ id: string }>('authenticated', ALICE, `select id from public.create_project($1, 'Vault', 'vault')`, [aliceOrg])).rows[0].id;
  await as('authenticated', BOB, `select id from public.create_organization('Bob Labs')`);
});

describe('tenant isolation', () => {
  it('lets the owner read their own organization and project', async () => {
    expect((await as('authenticated', ALICE, 'select name from public.organizations')).rows).toEqual([{ name: 'Alice Labs' }]);
    expect((await as('authenticated', ALICE, 'select name from public.projects')).rows).toEqual([{ name: 'Vault' }]);
  });

  it('hides another organization, its members, projects and audit history', async () => {
    expect((await as('authenticated', BOB, 'select name from public.organizations')).rows).toEqual([{ name: 'Bob Labs' }]);
    for (const table of ['projects', 'project_members', 'organization_members', 'audit_events']) {
      const column = table === 'project_members' ? 'project_id' : 'organization_id';
      const id = table === 'project_members' ? aliceProject : aliceOrg;
      expect((await as('authenticated', BOB, `select 1 from public.${table} where ${column} = $1`, [id])).rows, table).toEqual([]);
    }
  });

  it('blocks changes to another organization through functions and direct writes', async () => {
    await expect(as('authenticated', BOB, `select public.update_project($1, 'Stolen', null, '{}'::jsonb)`, [aliceProject])).rejects.toThrow(/owner or admin/);
    await expect(as('authenticated', BOB, `select public.create_project($1, 'Intruder', 'intruder')`, [aliceOrg])).rejects.toThrow(/owner or admin/);
    await expect(as('authenticated', BOB, `select public.archive_project($1)`, [aliceProject])).rejects.toThrow(/owner or admin/);
    await expect(as('authenticated', BOB, `insert into public.organization_members (organization_id, user_id, role, status) values ($1, $2, 'ADMIN', 'ACTIVE')`, [aliceOrg, BOB])).rejects.toThrow();
    await as('authenticated', BOB, `update public.projects set name = 'Stolen' where id = $1`, [aliceProject]).catch(() => undefined);
    await as('authenticated', BOB, `delete from public.projects where id = $1`, [aliceProject]).catch(() => undefined);
    expect((await as('authenticated', ALICE, 'select name from public.projects')).rows).toEqual([{ name: 'Vault' }]);
  });

  it('blocks an outsider from inviting themselves or changing project members', async () => {
    await expect(as('authenticated', BOB, `select public.create_organization_invitation($1, 'bob@example.test', 'ADMIN', $2, now() + interval '1 day')`, [aliceOrg, 'f'.repeat(64)])).rejects.toThrow(/owner or admin/i);
    await expect(as('authenticated', BOB, `select public.add_project_member($1, $2, 'VIEWER')`, [aliceProject, ALICE])).rejects.toThrow(/organization admins or project managers/);
  });

  it('never answers a role question with NULL', async () => {
    const { rows } = await as('authenticated', BOB, `select private.has_organization_role($1, 'MEMBER') as org, private.has_project_role($2, 'VIEWER') as project, private.has_project_access($2) as access`, [aliceOrg, aliceProject]);
    expect(rows).toEqual([{ org: false, project: false, access: false }]);
  });

  it('lets an invited member in, but not manage projects', async () => {
    const token = 'e'.repeat(64);
    await as('authenticated', ALICE, `select public.create_organization_invitation($1, 'carol@example.test', 'MEMBER', $2, now() + interval '1 day')`, [aliceOrg, token]);
    await as('authenticated', CAROL, `select public.accept_organization_invitation($1)`, [token]);
    expect((await as('authenticated', CAROL, 'select name from public.organizations')).rows).toEqual([{ name: 'Alice Labs' }]);
    await expect(as('authenticated', CAROL, `select public.update_project($1, 'Changed', null, '{}'::jsonb)`, [aliceProject])).rejects.toThrow(/owner or admin/);
    // A plain member must not give themselves project access.
    await expect(as('authenticated', CAROL, `select public.add_project_member($1, $2, 'CONTRIBUTOR')`, [aliceProject, CAROL])).rejects.toThrow(/organization admins or project managers/);
    await as('authenticated', ALICE, `select public.add_project_member($1, $2, 'CONTRIBUTOR')`, [aliceProject, CAROL]);
    expect((await as('authenticated', CAROL, 'select 1 as ok from public.project_members')).rows).toHaveLength(1);
  });

  it('shows a signed-out visitor nothing', async () => {
    for (const table of ['organizations', 'projects', 'organization_members']) {
      const rows = await as('anon', null, `select 1 from public.${table}`).then((result) => result.rows, () => []);
      expect(rows, table).toEqual([]);
    }
  });

  it('has row-level security on every public table', async () => {
    const { rows } = await db.query(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`);
    expect(rows).toEqual([]);
  });
});

describe('seller actions', () => {
  // Accepting is the customer's own decision. Every other commercial action belongs to staff.
  const CUSTOMER_DECISIONS = ['accept_agreement', 'accept_proposal'];

  it('leaves only acceptance to the customer owner', async () => {
    const { rows } = await db.query<{ name: string }>(`
      select p.proname as name from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.prokind = 'f' and pg_get_functiondef(p.oid) like '%private.commercial_owner(%' order by 1`);
    expect(rows.map((row) => row.name)).toEqual(CUSTOMER_DECISIONS);
  });

  it('has a permission check in every function that a client can call', async () => {
    const { rows } = await db.query<{ name: string }>(`
      select p.proname as name from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.prokind = 'f' and p.prosecdef and p.prorettype <> 'trigger'::regtype
        and has_function_privilege('authenticated', p.oid, 'execute')
        and pg_get_functiondef(p.oid) !~ 'private[.](commercial_owner|commercial_staff|has_organization_role|has_project_access|has_project_role|current_active_organization_role)[(]'
      order by 1`);
    // These three act only on the signed-in user.
    expect(rows.map((row) => row.name)).toEqual(['accept_organization_invitation', 'create_organization', 'is_platform_staff']);
    const anonymous = await db.query(`
      select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.prosecdef and p.prorettype <> 'trigger'::regtype and has_function_privilege('anon', p.oid, 'execute')`);
    expect(anonymous.rows).toEqual([]);
  });

  it('runs a full sale, and the customer can only pay the price they accepted', async () => {
    type Row = { id: string };
    const one = async (user: string, sql: string, params: unknown[] = []) => (await as<Row>('authenticated', user, sql, params)).rows[0];
    const offering = (await db.query<Row>('select id from public.service_offerings limit 1')).rows[0].id;
    const service = (await one(ALICE, `select id from public.select_project_service($1, $2, '{}'::jsonb)`, [aliceProject, offering])).id;

    // Staff prepare the proposal. The customer cannot, and does not see the draft.
    const newProposal = `select id from public.create_proposal($1, $2, now() + interval '9 days')`;
    await expect(one(ALICE, newProposal, [aliceOrg, aliceProject])).rejects.toThrow(/BlockWaveLab staff/);
    const proposal = (await one(STAFF, newProposal, [aliceOrg, aliceProject])).id;
    const addVersion = async (price: unknown, total: unknown) => (await one(STAFF,
      `select id from public.create_proposal_version($1, '{}'::jsonb, $2::jsonb, 'placeholder', $3::jsonb, now() + interval '9 days')`,
      [proposal, JSON.stringify({ currency: 'USD', total_minor: total }), JSON.stringify([{ project_service_id: service, commercial_snapshot: { price_minor: price } }])])).id;
    await addVersion(250_000, 1);
    expect((await as('authenticated', ALICE, 'select 1 from public.proposals')).rows).toEqual([]);
    expect((await as('authenticated', ALICE, 'select 1 from public.proposal_items')).rows).toEqual([]);
    await expect(one(STAFF, 'select public.issue_proposal($1, 1)', [proposal])).rejects.toThrow(/total must equal/);
    await addVersion(null, 250_000);
    await expect(one(STAFF, 'select public.issue_proposal($1, 2)', [proposal])).rejects.toThrow(/needs a price/);
    const version = await addVersion(250_000, 250_000);
    await expect(one(ALICE, 'select public.issue_proposal($1, 3)', [proposal])).rejects.toThrow(/BlockWaveLab staff/);
    await one(STAFF, 'select public.issue_proposal($1, 3)', [proposal]);

    // The customer sees the price and accepts it. Nobody can accept for them.
    expect((await as('authenticated', ALICE, `select (commercial_snapshot ->> 'total_minor')::int as total, length(content_checksum) as checksum from public.proposal_versions`)).rows).toEqual([{ total: 250_000, checksum: 64 }]);
    await expect(one(STAFF, 'select public.accept_proposal($1, 3)', [proposal])).rejects.toThrow(/owner/);
    await one(ALICE, 'select public.accept_proposal($1, 3)', [proposal]);

    const agreement = (await one(STAFF, `select id from public.create_agreement($1, $2, $3, $4, '{}'::jsonb, 'placeholder')`, [aliceOrg, aliceProject, proposal, version])).id;
    const addTerms = `select id from public.create_agreement_version($1, $2::jsonb, 'placeholder')`;
    await expect(one(STAFF, addTerms, [agreement, JSON.stringify({ text: ' ' })])).rejects.toThrow(/Write the agreement terms/);
    const terms = (await one(STAFF, addTerms, [agreement, JSON.stringify({ text: 'Half is due before the work starts, and half at handover.' })])).id;

    const charge = (user: string, amount: number, key: string, withAgreement = true) => one(user,
      `select id from public.create_payment_obligation(p_organization_id => $1, p_proposal_id => $2, p_proposal_version_id => $3, p_amount_minor => $4, p_payment_purpose => 'IMPLEMENTATION', p_schedule_type => 'DEPOSIT', p_idempotency_key => $5, p_project_id => $6, p_agreement_id => $7, p_agreement_version_id => $8)`,
      [aliceOrg, proposal, version, amount, key, aliceProject, withAgreement ? agreement : null, withAgreement ? terms : null]);
    await expect(charge(STAFF, 100_000, 'too-early-key')).rejects.toThrow();
    await one(ALICE, `select id from public.accept_agreement($1, $2, 'accept-key-01')`, [agreement, terms]);
    await expect(charge(ALICE, 1, 'customer-price')).rejects.toThrow(/BlockWaveLab staff/);
    await expect(charge(STAFF, 100_000, 'no-agreement-key', false)).rejects.toThrow(/accept the agreement/);
    const deposit = (await charge(STAFF, 150_000, 'deposit-key-01')).id;
    await expect(charge(STAFF, 100_001, 'too-much-key-1')).rejects.toThrow(/higher than the accepted total/);
    await charge(STAFF, 100_000, 'final-key-0001');

    const attempt = (await one(ALICE, `select id from public.create_client_payment_attempt($1, 'attempt-key-01', '{}'::jsonb)`, [deposit])).id;
    const settle = (amount: number) => as('service_role', null,
      `select id from public.create_payment_settlement($1, $2, $3, $4, 'polar', 'order_0001', 'order.paid', $5)`, [aliceOrg, aliceProject, deposit, attempt, amount]);
    await expect(settle(1)).rejects.toThrow(/does not match/);
    await settle(150_000);
    await expect(one(ALICE, `select id from public.create_client_payment_attempt($1, 'attempt-key-02', '{}'::jsonb)`, [deposit])).rejects.toThrow(/already complete/);
    await expect(one(STAFF, 'select id from public.cancel_payment_obligation($1)', [deposit])).rejects.toThrow(/already complete/);
    expect((await as('authenticated', ALICE, 'select amount_minor::int as amount from public.payment_settlements')).rows).toEqual([{ amount: 150_000 }]);
    expect((await as('authenticated', BOB, 'select 1 from public.payment_obligations union all select 1 from public.proposals union all select 1 from public.agreements')).rows).toEqual([]);
  });

  it('lets staff withdraw a sent proposal, so nobody can accept a wrong price', async () => {
    const service = (await db.query<{ id: string }>('select id from public.project_services limit 1')).rows[0].id;
    const proposal = (await as<{ id: string }>('authenticated', STAFF, `select id from public.create_proposal($1, $2, now() + interval '9 days')`, [aliceOrg, aliceProject])).rows[0].id;
    await as('authenticated', STAFF, `select public.create_proposal_version($1, '{}'::jsonb, '{"total_minor": 500}'::jsonb, 'placeholder', $2::jsonb)`, [proposal, JSON.stringify([{ project_service_id: service, commercial_snapshot: { price_minor: 500 } }])]);
    await as('authenticated', STAFF, 'select public.issue_proposal($1, 1)', [proposal]);
    await expect(as('authenticated', ALICE, 'select public.withdraw_proposal($1)', [proposal])).rejects.toThrow(/BlockWaveLab staff/);
    await as('authenticated', STAFF, 'select public.withdraw_proposal($1)', [proposal]);
    await expect(as('authenticated', ALICE, 'select public.accept_proposal($1, 1)', [proposal])).rejects.toThrow(/current issued proposal/);
  });

  it('hides the staff list and gives staff no admin power', async () => {
    await expect(as('authenticated', ALICE, 'select * from private.platform_staff')).rejects.toThrow(/permission denied/);
    await expect(as('authenticated', ALICE, 'insert into private.platform_staff (user_id) values ($1)', [ALICE])).rejects.toThrow(/permission denied/);
    expect((await as('authenticated', ALICE, 'select public.is_platform_staff() as staff')).rows).toEqual([{ staff: false }]);
    await expect(as('authenticated', STAFF, `select public.update_project($1, 'Changed', null, '{}'::jsonb)`, [aliceProject])).rejects.toThrow(/owner or admin/);
  });
});

describe('scan quota', () => {
  const key = (digit: string) => digit.repeat(64);
  it('is callable by the server only', async () => {
    await expect(as('anon', null, `select public.consume_scan_quota($1)`, [key('1')])).rejects.toThrow(/permission denied/);
    await expect(as('authenticated', ALICE, `select public.consume_scan_quota($1)`, [key('1')])).rejects.toThrow(/permission denied/);
  });
  it('stops one client and then everyone at the limits', async () => {
    // One transaction keeps now() fixed, so the test cannot straddle a minute.
    const results = await db.transaction(async (tx) => {
      const allowed: boolean[] = [];
      for (const client of ['1', '1', '1', '2', '3']) {
        allowed.push((await tx.query<{ ok: boolean }>(`select public.consume_scan_quota($1, 2, 3) as ok`, [key(client)])).rows[0].ok);
      }
      return allowed;
    });
    expect(results).toEqual([true, true, false, true, false]);
  });
});
