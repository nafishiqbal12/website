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
  await db.query(`insert into auth.users (id, email) values ($1, 'alice@example.test'), ($2, 'bob@example.test'), ($3, 'carol@example.test')`, [ALICE, BOB, CAROL]);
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
