import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowRight,
  Building2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { Alert, Badge, Button, Card, Container, EmptyState, ErrorState, LoadingState, TextAreaField, TextField } from '../../components/ui';
import { ProfilePage } from '../AuthPages';
import { useAuth } from '../../lib/auth/useAuth';
import {
  addProjectMember,
  createOrganization,
  createOrganizationInvitation,
  createProject,
  createClientPaymentAttempt,
  getProject,
  cancelPaymentObligation,
  isPlatformStaff,
  listCatalogPillars,
  listCatalogServices,
  listProjectServices,
  listServiceOfferings,
  listOrganizationInvitations,
  listOrganizationMembers,
  listOrganizations,
  listProjectMembers,
  listAgreementVersions,
  listAgreements,
  listProposalItems,
  listProposalVersions,
  listProposals,
  listPaidObligationIds,
  listPaymentObligations,
  listPaymentAttempts,
  listProjectEntitlements,
  listProjects,
  removeProjectMember,
  revokeOrganizationInvitation,
  selectProjectService,
  updateOrganizationMembership,
  updateProjectMembership,
} from '../../lib/organizations/data';
import type {
  Organization,
  OrganizationInvitation,
  OrganizationMembership,
  OrganizationRole,
  CatalogPillar,
  CatalogService,
  ProjectService,
  ServiceOffering,
  Project,
  ProjectMembership,
  ProjectRole,
  Agreement,
  AgreementVersion,
  Proposal,
  ProposalItem,
  ProposalVersion,
  PaymentObligation,
  PaymentAttempt,
  Entitlement,
} from '../../lib/organizations/types';
import { ProposalView } from '../../modules/sales/ProposalView';
import { DeliveryPanel } from '../../modules/delivery/DeliveryPanel';
import { SalesPanel } from '../../modules/sales/SalesPanel';
import { Logo } from '../../modules/site/Logo';
import { paymentService } from '../../lib/payments/service';
import type { RouteState } from '../../routes/routeConfig';

type PlatformAppProps = {
  route: RouteState;
  onNavigate: (target: string) => void;
};

type PlatformData = {
  currentUserId: string;
  isStaff: boolean;
  organizations: Organization[];
  selectedOrganization: Organization | null;
  memberships: OrganizationMembership[];
  invitations: OrganizationInvitation[];
  projects: Project[];
  refresh: () => Promise<void>;
};

let latestPlatformData: PlatformData | null = null;

const fieldClass = 'bw-focus w-full min-h-12 rounded-md border-[1.5px] border-ink bg-sheet px-3.5 py-2.5 text-base';
const selectClass = 'bw-focus min-h-10 rounded-md border-[1.5px] border-ink bg-sheet px-2.5 py-1.5';

function sentence(value: string) {
  return value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' ');
}

function roleTone(role: string) {
  return role === 'OWNER' ? 'success' : role === 'ADMIN' || role === 'PROJECT_MANAGER' ? 'info' : 'default';
}

function statusTone(status: string) {
  return status === 'ACTIVE' ? 'success' : status === 'PENDING' ? 'warning' : 'default';
}

function formatMinorAmount(amountMinor: string, currency: string) {
  const amount = Number(amountMinor) / 100;
  if (!Number.isFinite(amount)) return `${amountMinor} ${currency}`;
  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount);
}

function paymentStateLabel(obligation: PaymentObligation, attempts: PaymentAttempt[], isPaid: boolean) {
  if (isPaid) return 'Payment completed';
  if (obligation.status === 'CANCELLED') return 'Payment cancelled';
  if (obligation.status === 'EXPIRED') return 'Payment expired';
  const latestAttempt = attempts[attempts.length - 1];
  if (latestAttempt?.status === 'FAILED') return 'Payment failed';
  if (latestAttempt?.status === 'CANCELLED') return 'Payment cancelled';
  if (latestAttempt?.status === 'EXPIRED') return 'Payment expired';
  if (latestAttempt?.status === 'PROCESSING') return 'Payment processing';
  if (latestAttempt?.status === 'CREATED') return 'Payment processing';
  return 'Payment required';
}

function PlatformShell({ children, active, onNavigate }: { children: ReactNode; active: string; onNavigate: (target: string) => void }) {
  const { user, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigation = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Organizations', path: '/organizations', icon: Building2 },
    { label: 'Projects', path: '/projects', icon: FolderKanban },
    { label: 'Profile', path: '/profile', icon: UserCircle },
  ];

  const logout = async () => {
    await signOut();
    onNavigate('/');
  };

  const go = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <div className="min-h-screen bg-paper">
      <div className="flex min-h-screen">
        <aside className={`fixed inset-y-0 left-0 z-40 w-72 border-r border-line bg-paper p-5 transition-transform lg:static lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex items-center justify-between">
            <button className="bw-focus rounded-lg text-left" onClick={() => go('/dashboard')}>
              <Logo />
              <p className="mt-1 text-sm text-soft">Client workspace</p>
            </button>
            <button className="bw-focus rounded-lg p-2 text-soft lg:hidden" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={18} /></button>
          </div>
          <div className="mt-10 space-y-1">
            {navigation.map(({ label, path, icon: Icon }) => (
              <button key={path} onClick={() => go(path)} className={`bw-focus flex w-full items-center gap-3 rounded-md px-3 py-3 text-left text-sm transition-colors ${active === path ? 'bg-ink font-semibold text-white' : 'hover:bg-hover'}`}>
                <Icon size={18} />
                {label}
              </button>
            ))}
          </div>
          <div className="mt-auto pt-10">
            <div className="rounded-lg border border-line bg-sheet p-4">
              <p className="truncate text-sm font-medium">{user?.email}</p>
              <p className="mt-1 text-sm text-soft">Signed in</p>
              <button onClick={logout} className="bw-focus mt-4 flex items-center gap-2 rounded-lg text-sm text-soft hover:text-risk"><LogOut size={16} /> Log out</button>
            </div>
          </div>
        </aside>
        {mobileOpen ? <button aria-label="Close navigation overlay" className="fixed inset-0 z-30 bg-sheet lg:hidden" onClick={() => setMobileOpen(false)} /> : null}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-line bg-paper px-5 lg:px-10">
            <button className="bw-focus rounded-lg p-2 lg:hidden" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={20} /></button>
            <p className="hidden font-semibold lg:block">{navigation.find((item) => item.path === active)?.label ?? 'Workspace'}</p>
            <button onClick={() => go('/profile')} className="bw-focus flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm hover:border-ink hover:underline"><UserCircle size={17} /> Profile</button>
          </header>
          <main className="p-5 lg:p-10">{children}</main>
        </div>
      </div>
    </div>
  );
}

function PageHeader({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><h1 className="mt-2 text-3xl font-semibold lg:text-4xl">{title}</h1><p className="mt-3 max-w-2xl text-soft">{description}</p></div>{action}</div>;
}

function OrganizationPicker({ data, onNavigate }: { data: PlatformData; onNavigate: (target: string) => void }) {
  if (!data.organizations.length) return null;
  return <label className="block max-w-sm"><span className="mb-2 block text-sm font-semibold text-soft">Current organization</span><select className={fieldClass} value={data.selectedOrganization?.id ?? ''} onChange={(event) => onNavigate(`/organizations/${event.target.value}`)}>{data.organizations.map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}</select></label>;
}

function CreateOrganization({ onCreated }: { onCreated: () => Promise<void> }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2 || cleanName.length > 160) return setError('Organization name must be between 2 and 160 characters.');
    setError(null); setSaving(true);
    const result = await createOrganization(cleanName);
    setSaving(false);
    if (result.error) return setError(result.error.message);
    setName('');
    await onCreated();
  };
  return <Card className="max-w-xl"><div className="flex items-start gap-4"><div className="rounded-md bg-calm p-3 text-brand"><Building2 size={22} /></div><div><h2 className="text-xl font-semibold">Create an organization</h2><p className="mt-2 text-sm text-soft">Use your company or project name.</p></div></div><form onSubmit={submit} className="mt-6 space-y-4"><TextField label="Organization name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Northstar Labs" error={error ?? undefined} /><Button type="submit" disabled={saving}>{saving ? 'Creating…' : 'Create organization'} <ArrowRight size={16} /></Button></form></Card>;
}

function Dashboard({ data, onNavigate }: { data: PlatformData; onNavigate: (target: string) => void }) {
  if (!data.selectedOrganization) return <><PageHeader title="Your delivery workspace" description="Create an organization first. It holds your team and your projects." /><CreateOrganization onCreated={data.refresh} /></>;
  return <><PageHeader title={data.selectedOrganization.name} description="What each project needs next." action={<OrganizationPicker data={data} onNavigate={onNavigate} />} /><section><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-semibold">My projects</h2><button className="bw-focus text-sm text-brand" onClick={() => onNavigate('/projects')}>Open all</button></div>{data.projects.length ? <div className="grid gap-4 md:grid-cols-2">{data.projects.slice(0, 4).map((project) => <ClientProjectCard key={project.id} project={project} onOpen={() => onNavigate(`/projects/${project.id}`)} />)}</div> : <EmptyState title="Create your first project" message="Start a project to choose services and receive a proposal." />}</section></>;
}

function ProjectCard({ project, onOpen }: { project: Project; onOpen: () => void }) {
  return <Card interactive className="cursor-pointer" onClick={onOpen}><div className="flex items-start justify-between gap-3"><div><p className="text-sm text-brand">{project.slug}</p><h2 className="mt-1 text-xl font-semibold">{project.name}</h2></div><Badge tone={statusTone(project.status)}>{project.status}</Badge></div><p className="mt-4 text-sm text-soft">{project.description || 'No project description yet.'}</p><div className="mt-5 flex items-center justify-between text-sm text-soft"><span>{sentence(project.deliveryStage)}</span><ArrowRight size={15} /></div></Card>;
}

function ClientProjectCard({ project, onOpen }: { project: Project; onOpen: () => void }) {
  const [services, setServices] = useState<ProjectService[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [obligations, setObligations] = useState<PaymentObligation[]>([]);
  const [entitlements, setEntitlements] = useState<Entitlement[]>([]);
  const [paidIds, setPaidIds] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      listProjectServices(project.id),
      listProposals(project.organizationId, project.id),
      listPaymentObligations(project.organizationId, project.id),
      listProjectEntitlements(project.id),
      listPaidObligationIds(project.id),
    ]).then(([serviceResult, proposalResult, obligationResult, entitlementResult, paidResult]) => {
      if (cancelled) return;
      setServices(serviceResult.services);
      setProposals(proposalResult.proposals);
      setObligations(obligationResult.obligations);
      setEntitlements(entitlementResult.entitlements);
      setPaidIds(paidResult.paidIds);
    });
    return () => { cancelled = true; };
  }, [project.id, project.organizationId]);

  const activeEntitlement = entitlements.some((item) => item.status === 'ACTIVE');
  const payableObligation = obligations.find((item) => item.status === 'PENDING' && !paidIds.includes(item.id));
  const acceptedProposal = proposals.find((item) => item.status === 'ACCEPTED');
  const issuedProposal = proposals.find((item) => ['SENT', 'VIEWED'].includes(item.status));
  const nextAction = payableObligation ? 'Pay Now' : activeEntitlement || paidIds.length ? 'View delivery status' : issuedProposal ? 'Review proposal' : acceptedProposal ? 'Payment preparing' : services.length ? 'Proposal pending' : 'Select services';

  return <Card interactive className="cursor-pointer" onClick={onOpen}><div className="flex items-start justify-between gap-3"><div><p className="text-sm text-brand">{project.slug}</p><h2 className="mt-1 text-xl font-semibold">{project.name}</h2></div><Badge tone={statusTone(project.status)}>{project.status}</Badge></div><p className="mt-4 text-sm text-soft">{services.length ? `${services.length} selected service${services.length === 1 ? '' : 's'}` : 'Choose services for this project'}</p><div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm"><span className="text-soft">{sentence(project.deliveryStage)}</span><span className="font-medium text-brand">{nextAction}</span></div></Card>;
}

function OrganizationsPage({ data, onNavigate }: { data: PlatformData; onNavigate: (target: string) => void }) {
  return <><PageHeader title="Your organizations" description="The company spaces that you belong to." />{data.organizations.length ? <div className="grid gap-5 lg:grid-cols-2">{data.organizations.map((organization) => <Card key={organization.id} interactive className="cursor-pointer" onClick={() => onNavigate(`/organizations/${organization.id}`)}><div className="flex items-start justify-between gap-3"><div><h2 className="text-xl font-semibold">{organization.name}</h2></div><Badge tone={statusTone(organization.status)}>{organization.status}</Badge></div><div className="mt-6 flex items-center justify-between text-sm text-brand">Open organization <ArrowRight size={16} /></div></Card>)}</div> : <CreateOrganization onCreated={data.refresh} />}</>;
}

function OrganizationManagement({ data, onNavigate, section }: { data: PlatformData; onNavigate: (target: string) => void; section?: 'members' | 'invitations' }) {
  const organization = data.selectedOrganization;
  const currentMembership = data.memberships.find((item) => item.userId === data.currentUserId);
  const canManage = currentMembership?.role === 'OWNER' || currentMembership?.role === 'ADMIN';
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'ADMIN' | 'MEMBER'>('MEMBER');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  if (!organization) return <ErrorState title="We cannot open this organization" message="It does not exist, or you are not an active member." />;
  const invite = async (event: FormEvent) => {
    event.preventDefault();
    if (!canManage) return;
    if (!inviteEmail.includes('@')) return setError('Enter a valid invitee email.');
    setError(null); setMessage(null); setSaving(true);
    const result = await createOrganizationInvitation({ organizationId: organization.id, email: inviteEmail, role: inviteRole, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() });
    setSaving(false);
    if (result.error) return setError(result.error.message);
    setInviteEmail(''); setMessage('Invitation saved. Contact us and we will help your teammate join.');
    await data.refresh();
  };
  const changeMember = async (membership: OrganizationMembership, role: OrganizationRole, status: OrganizationMembership['status']) => {
    setError(null);
    const result = await updateOrganizationMembership({ membershipId: membership.id, role, status });
    if (result.error) setError(result.error.message); else await data.refresh();
  };
  const revoke = async (invitation: OrganizationInvitation) => {
    setError(null);
    const result = await revokeOrganizationInvitation(invitation.id);
    if (result.error) setError(result.error.message); else await data.refresh();
  };
  return <><PageHeader title={organization.name} description="The people in this organization and what they can do." action={<OrganizationPicker data={data} onNavigate={onNavigate} />} /><div className="mb-6 flex flex-wrap gap-2"><Button size="sm" variant={section !== 'members' && section !== 'invitations' ? 'primary' : 'outline'} onClick={() => onNavigate(`/organizations/${organization.id}`)}>Overview</Button><Button size="sm" variant={section === 'members' ? 'primary' : 'outline'} onClick={() => onNavigate(`/organizations/${organization.id}/members`)}><Users size={15} /> Members</Button><Button size="sm" variant={section === 'invitations' ? 'primary' : 'outline'} onClick={() => onNavigate(`/organizations/${organization.id}/invitations`)}>Invitations</Button></div><div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr] [&>*]:min-w-0"><Card><div className="flex items-center justify-between"><div><h2 className="text-xl font-semibold">Members</h2><p className="mt-1 text-sm text-soft">{data.memberships.length} {data.memberships.length === 1 ? "person" : "people"}</p></div><ShieldCheck className="text-brand" size={23} /></div><div className="mt-5 space-y-3">{data.memberships.length ? data.memberships.map((membership) => <div key={membership.id} className="rounded-md border border-line bg-sheet p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-medium">{membership.userId === organization.ownerId ? 'Organization owner' : membership.userId}</p><div className="mt-2 flex gap-2"><Badge tone={roleTone(membership.role)}>{membership.role}</Badge><Badge tone={statusTone(membership.status)}>{membership.status}</Badge></div></div>{canManage && membership.userId !== organization.ownerId ? <div className="flex flex-wrap gap-2"><select aria-label="Role" className={selectClass} value={membership.role} onChange={(event) => changeMember(membership, event.target.value as OrganizationRole, membership.status)}><option value="ADMIN">Admin</option><option value="MEMBER">Member</option></select><select aria-label="Status" className={selectClass} value={membership.status} onChange={(event) => changeMember(membership, membership.role, event.target.value as OrganizationMembership['status'])}><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option><option value="REMOVED">Removed</option></select></div> : null}</div></div>) : <EmptyState title="No members yet" message="You will appear here as the owner." />}</div></Card><Card><h2 className="text-xl font-semibold">Invitations</h2><p className="mt-1 text-sm text-soft">We do not email invitations yet. Contact us and we will help your teammate join.</p>{canManage ? <form onSubmit={invite} className="mt-5 space-y-4"><TextField label="Invitee email" type="email" value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="teammate@example.com" /><label className="block"><span className="mb-2 block text-sm font-medium">Organization role</span><select className={fieldClass} value={inviteRole} onChange={(event) => setInviteRole(event.target.value as 'ADMIN' | 'MEMBER')}><option value="MEMBER">Member</option><option value="ADMIN">Admin</option></select></label>{error ? <Alert title="Invitation failed" tone="danger">{error}</Alert> : null}{message ? <Alert title="Invitation created" tone="success">{message}</Alert> : null}<Button type="submit" disabled={saving}>{saving ? 'Creating…' : 'Create invitation'} <Plus size={16} /></Button></form> : <p className="mt-5 text-sm text-soft">Only organization owners and admins can create or revoke invitations.</p>}<div className="mt-6 space-y-3">{data.invitations.map((invitation) => <div key={invitation.id} className="rounded-md border border-line p-3"><div className="flex items-center justify-between gap-3"><div><p className="text-sm">{invitation.inviteeEmail}</p><p className="mt-1 text-sm text-soft">{invitation.role} · expires {new Date(invitation.expiresAt).toLocaleDateString()}</p></div><div className="flex items-center gap-2"><Badge tone={statusTone(invitation.status)}>{invitation.status}</Badge>{canManage && invitation.status === 'PENDING' ? <button className="bw-focus rounded px-2 py-1 text-sm text-risk" onClick={() => revoke(invitation)}>Revoke</button> : null}</div></div></div>)}</div></Card></div>{error && !canManage ? <div className="mt-5"><ErrorState title="Request failed" message={error} /></div> : null}</>;
}

function ProjectsPage({ data, onNavigate }: { data: PlatformData; onNavigate: (target: string) => void }) {
  const organization = data.selectedOrganization;
  const membership = data.memberships.find((item) => item.userId === data.currentUserId);
  const canCreate = membership?.role === 'OWNER' || membership?.role === 'ADMIN';
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!organization || !canCreate) return;
    const cleanName = name.trim();
    const cleanSlug = slug.trim().toLowerCase();
    if (cleanName.length < 2 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) return setError('Use a project name and a lowercase slug such as northstar-launch.');
    setSaving(true); setError(null);
    const result = await createProject({ organizationId: organization.id, name: cleanName, slug: cleanSlug, description: description.trim() || null });
    setSaving(false);
    if (result.error) return setError(result.error.message);
    setName(''); setSlug(''); setDescription(''); await data.refresh();
  };
  if (!organization) return <><PageHeader title="Project workspace" description="Create an organization before you add a project." /><CreateOrganization onCreated={data.refresh} /></>;
  return <><PageHeader title="Projects" description="Open a project to request a service or follow the work." action={<OrganizationPicker data={data} onNavigate={onNavigate} />} /><div className="grid gap-6 xl:grid-cols-[1fr_0.8fr]"><section>{data.projects.length ? <div className="grid gap-4 md:grid-cols-2">{data.projects.map((project) => <ProjectCard key={project.id} project={project} onOpen={() => onNavigate(`/projects/${project.id}`)} />)}</div> : <EmptyState title="No projects in this organization" message="Create a project to request a service." />}</section>{canCreate ? <Card><h2 className="text-xl font-semibold">Create project</h2><p className="mt-1 text-sm text-soft">Only people added to the project can work in it.</p><form onSubmit={submit} className="mt-5 space-y-4"><TextField label="Project name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Northstar launch" /><TextField label="Project slug" value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="northstar-launch" /><TextAreaField label="Description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What do you want to build or fix?" />{error ? <Alert title="Project could not be created" tone="danger">{error}</Alert> : null}<Button type="submit" disabled={saving}>{saving ? 'Creating…' : 'Create project'} <Plus size={16} /></Button></form></Card> : <EmptyState title="You cannot create projects" message="Ask an owner or admin of your organization to create one." />}</div></>;
}

function ProjectServicesPanel({ project, canManage, data }: { project: Project; canManage: boolean; data?: PlatformData }) {
  const commercialData = data ?? latestPlatformData;
  const [paymentRefresh, setPaymentRefresh] = useState(0);
  const isOwner = commercialData?.memberships.some((item) => item.userId === commercialData.currentUserId && item.role === 'OWNER' && item.status === 'ACTIVE') ?? false;
  const [pillars, setPillars] = useState<CatalogPillar[]>([]);
  const [services, setServices] = useState<CatalogService[]>([]);
  const [offerings, setOfferings] = useState<ServiceOffering[]>([]);
  const [selectedServices, setSelectedServices] = useState<ProjectService[]>([]);
  const [selectedOfferingId, setSelectedOfferingId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSelecting, setIsSelecting] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    const [pillarResult, serviceResult, offeringResult, selectionResult] = await Promise.all([
      listCatalogPillars(),
      listCatalogServices(),
      listServiceOfferings(),
      listProjectServices(project.id),
    ]);
    const firstError = pillarResult.error ?? serviceResult.error ?? offeringResult.error ?? selectionResult.error;
    if (firstError) setError(firstError.message);
    setPillars(pillarResult.pillars);
    setServices(serviceResult.services);
    setOfferings(offeringResult.offerings);
    setSelectedServices(selectionResult.services);
    setIsLoading(false);
  }, [project.id]);

  useEffect(() => { void load(); }, [load]);

  const selectedOfferingIds = new Set(selectedServices.map((item) => item.offeringId));
  const selectOffering = async () => {
    if (!selectedOfferingId || !canManage) return;
    setError(null);
    setIsSelecting(true);
    const result = await selectProjectService({ projectId: project.id, offeringId: selectedOfferingId });
    setIsSelecting(false);
    if (result.error) setError(result.error.message);
    else await load();
  };

  return <><Card>
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h2 className="mt-2 text-xl font-semibold">Project services</h2>
        <p className="mt-2 max-w-2xl text-sm text-soft">Choose the service you want to discuss. We will prepare a proposal before any payment is requested.</p>
      </div>
    </div>
    {isLoading ? <div className="mt-5"><LoadingState label="Loading available services…" /></div> : <>
      {canManage && offerings.length ? <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block min-w-0 flex-1"><span className="mb-2 block text-sm font-medium">Service</span><select className={fieldClass} value={selectedOfferingId} onChange={(event) => setSelectedOfferingId(event.target.value)}><option value="">Choose a service</option>{offerings.filter((offering) => !selectedOfferingIds.has(offering.id)).map((offering) => { const service = services.find((item) => item.id === offering.serviceId); const pillar = pillars.find((item) => item.id === service?.pillarId); return <option key={offering.id} value={offering.id}>{pillar?.code ?? 'PILLAR'} · {service?.name ?? 'Service'} · {offering.name}</option>; })}</select></label>
        <Button disabled={!selectedOfferingId || isSelecting} onClick={selectOffering}>{isSelecting ? 'Requesting…' : 'Request service'} <Plus size={16} /></Button>
      </div> : null}
      {error ? <div className="mt-4"><Alert title="Could not request the service" tone="danger">{error}</Alert></div> : null}
      {selectedServices.length ? <div className="mt-6 grid gap-3 md:grid-cols-2">{selectedServices.map((selection) => { const offering = offerings.find((item) => item.id === selection.offeringId); const service = services.find((item) => item.id === offering?.serviceId); const pillar = pillars.find((item) => item.id === service?.pillarId); return <div key={selection.id} className="rounded-md border border-line bg-sheet p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-sm text-brand">{pillar?.code ?? 'SERVICE'}</p><h3 className="mt-1 font-semibold">{service?.name ?? 'Selected service'}</h3><p className="mt-1 text-sm text-soft">{offering?.name ?? 'Offering'}</p></div><Badge tone={statusTone(selection.status)}>{selection.status === 'REQUESTED' ? 'Requested' : selection.status}</Badge></div><p className="mt-3 text-sm text-soft">Next step: review the proposal when it is issued.</p></div>; })}</div> : <EmptyState title="Choose a service to begin" message={canManage ? 'Select an available service, then select Request service.' : 'No service has been requested for this project yet.'} />}
    </>}
  </Card>{commercialData ? <><SalesPanel key={selectedServices.length} project={project} isStaff={commercialData.isStaff} isOwner={isOwner} onPaymentCreated={() => setPaymentRefresh((value) => value + 1)} /><PaymentObligationPanel project={project} data={commercialData} refreshKey={paymentRefresh} /><DeliveryPanel projectId={project.id} /></> : null}</>;
}

function PaymentObligationPanel({ project, data, refreshKey }: { project: Project; data: PlatformData; refreshKey: number }) {
  const membership = data.memberships.find((item) => item.userId === data.currentUserId);
  const canPay = membership?.status === 'ACTIVE';
  const [obligations, setObligations] = useState<PaymentObligation[]>([]);
  const [attempts, setAttempts] = useState<PaymentAttempt[]>([]);
  const [paidIds, setPaidIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [startingCheckoutId, setStartingCheckoutId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await listPaymentObligations(project.organizationId, project.id);
    if (result.error) { setError(result.error.message); return; }
    const attemptResults = await Promise.all(result.obligations.map((obligation) => listPaymentAttempts(obligation.id)));
    const attemptError = attemptResults.find((item) => item.error)?.error;
    const paidResult = await listPaidObligationIds(project.id);
    if (attemptError || paidResult.error) setError(attemptError?.message ?? paidResult.error?.message ?? null);
    else { setError(null); setObligations(result.obligations); setAttempts(attemptResults.flatMap((item) => item.attempts)); setPaidIds(paidResult.paidIds); }
  }, [project.id, project.organizationId]);

  useEffect(() => { void load(); }, [load, refreshKey]);

  const cancel = async (obligation: PaymentObligation) => {
    if (!data.isStaff || obligation.status !== 'PENDING') return;
    setCancellingId(obligation.id);
    const result = await cancelPaymentObligation(obligation.id);
    setCancellingId(null);
    if (result.error) setError(result.error.message);
    else await load();
  };

  const startCheckout = async (obligation: PaymentObligation) => {
    if (!canPay || obligation.status !== 'PENDING') return;
    setStartingCheckoutId(obligation.id);
    setError(null);

    const attemptResult = await createClientPaymentAttempt({
      paymentObligationId: obligation.id,
      idempotencyKey: `checkout-${obligation.id}-${Date.now()}`,
      commercialSnapshot: obligation.commercialSnapshot,
    });

    if (attemptResult.error || !attemptResult.attempt) {
      setError(attemptResult.error?.message ?? 'The payment attempt could not be created.');
      setStartingCheckoutId(null);
      return;
    }

    const checkoutResult = await paymentService.createCheckoutSession(
      {
        paymentObligationId: obligation.id,
        paymentAttemptId: attemptResult.attempt.id,
        idempotencyKey: attemptResult.attempt.idempotencyKey,
      },
      obligation,
      attemptResult.attempt,
    );

    setStartingCheckoutId(null);

    if (!checkoutResult.ok) {
      setError(checkoutResult.error.message);
      return;
    }

    if (checkoutResult.checkoutUrl) {
      window.location.assign(checkoutResult.checkoutUrl);
      return;
    }

    setError('Secure checkout is configured but no redirect URL was returned by the provider.');
  };

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="mt-2 text-xl font-semibold">Complete your payment</h2>
          <p className="mt-2 max-w-3xl text-sm text-soft">Pay the amounts from your agreement here. A payment shows as complete when our payment provider confirms it.</p>
        </div>
        <div className="flex gap-2">
          <Badge tone="info">Secure checkout</Badge>
        </div>
      </div>

      {error ? <div className="mt-4"><Alert title="Payment problem" tone="danger">{error}</Alert></div> : null}

      {obligations.length ? (
        <div className="mt-6 space-y-3">
          {obligations.map((obligation) => {
            const obligationAttempts = attempts.filter((attempt) => attempt.paymentObligationId === obligation.id);
            const isPaid = paidIds.includes(obligation.id);
            const paymentLabel = paymentStateLabel(obligation, obligationAttempts, isPaid);
            return (
            <div key={obligation.id} className="rounded-md border border-line bg-sheet p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-brand">{obligation.paymentPurpose === 'ONGOING_SERVICE' ? 'Ongoing service' : 'Implementation'}</p>
                  <p className="mt-1 text-2xl font-semibold">{formatMinorAmount(obligation.amountMinor, obligation.currency)}</p>
                  {obligation.dueAt ? <p className="mt-1 text-sm text-soft">Due {new Date(obligation.dueAt).toLocaleDateString()}</p> : null}
                </div>
                <Badge tone={isPaid ? 'success' : statusTone(obligation.status)}>{paymentLabel}</Badge>
              </div>

              {canPay && obligation.status === 'PENDING' && !isPaid ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button onClick={() => startCheckout(obligation)} disabled={startingCheckoutId === obligation.id}>
                    {startingCheckoutId === obligation.id ? 'Opening checkout…' : 'Pay Now'}
                  </Button>
                  {data.isStaff ? <Button variant="ghost" onClick={() => cancel(obligation)} disabled={cancellingId === obligation.id}>
                    {cancellingId === obligation.id ? 'Cancelling…' : 'Cancel payment'}
                  </Button> : null}
                </div>
              ) : null}

              <div className="mt-4 border-t border-line pt-3">
                <p className="text-sm text-soft">Payment activity</p>
                {obligationAttempts.length ? (
                  <div className="mt-2 space-y-2">
                    {obligationAttempts.map((attempt) => (
                      <div key={attempt.id} className="rounded-lg border border-line bg-sheet p-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm">Payment attempt</p>
                          <Badge tone={statusTone(attempt.status)}>{attempt.status === 'CREATED' || attempt.status === 'PROCESSING' ? 'Processing' : attempt.status === 'FAILED' ? 'Failed' : attempt.status === 'CANCELLED' ? 'Cancelled' : 'Expired'}</Badge>
                        </div>
                        <p className="mt-1 text-sm text-soft">{formatMinorAmount(attempt.amountMinor, attempt.currency)} · {attempt.createdAt ? new Date(attempt.createdAt).toLocaleString() : 'timestamp unknown'}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-soft">No payment has been started yet.</p>
                )}
              </div>
            </div>
            );
          })}
        </div>
      ) : (
        <EmptyState title="Payment not ready yet" message="After you accept the agreement, your payment will appear here." />
      )}
    </Card>
  );
}

function CommercialRecordsPage({ data, onNavigate, kind, resourceId }: { data: PlatformData; onNavigate: (target: string) => void; kind: 'proposal' | 'agreement'; resourceId?: string }) {
  const organization = data.selectedOrganization;
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [proposalVersions, setProposalVersions] = useState<ProposalVersion[]>([]);
  const [proposalItems, setProposalItems] = useState<ProposalItem[]>([]);
  const [agreements, setAgreements] = useState<Agreement[]>([]);
  const [agreementVersions, setAgreementVersions] = useState<AgreementVersion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!organization) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      const [proposalResult, agreementResult] = await Promise.all([
        listProposals(organization.id),
        listAgreements(organization.id),
      ]);
      if (cancelled) return;
      const firstError = proposalResult.error ?? agreementResult.error;
      if (firstError) setError(firstError.message);
      setProposals(proposalResult.proposals);
      setAgreements(agreementResult.agreements);
      if (kind === 'proposal' && resourceId) {
        const versionResult = await listProposalVersions(resourceId);
        const itemResult = versionResult.versions[0] ? await listProposalItems(versionResult.versions[0].id) : { items: [], error: null };
        if (cancelled) return;
        setProposalVersions(versionResult.versions);
        setProposalItems(itemResult.items);
        if (versionResult.error || itemResult.error) setError(versionResult.error?.message ?? itemResult.error?.message ?? null);
      }
      if (kind === 'agreement' && resourceId) {
        const versionResult = await listAgreementVersions(resourceId);
        if (cancelled) return;
        setAgreementVersions(versionResult.versions);
        if (versionResult.error) setError(versionResult.error.message);
      }
      setLoading(false);
    };
    void load();
    return () => { cancelled = true; };
  }, [kind, organization, resourceId]);

  if (!organization) return <ErrorState title="Could not load the records" message="Create or choose an organization first." />;
  if (loading) return <LoadingState label="Loading commercial records…" />;
  if (error) return <ErrorState title="Could not load the records" message={error} />;

  const records = kind === 'proposal' ? proposals : agreements;
  const selectedRecord = records.find((record) => record.id === resourceId);
  const title = kind === 'proposal' ? 'Proposals' : 'Agreements';
  const basePath = kind === 'proposal' ? '/proposals' : '/agreements';
  return <><PageHeader title={resourceId ? `${title} detail` : title} description="Open a record to see its details." action={<OrganizationPicker data={data} onNavigate={onNavigate} />} />{resourceId && !selectedRecord ? <ErrorState title={`${title.slice(0, -1)} not found`} message="It does not exist in this organization, or you do not have access." /> : null}{!resourceId ? <>{records.length ? <div className="grid gap-4 md:grid-cols-2">{records.map((record) => <Card key={record.id} interactive className="cursor-pointer" onClick={() => onNavigate(`${basePath}/${record.id}`)}><div className="flex items-start justify-between gap-3"><div><p className="text-sm text-brand">{record.id.slice(0, 8)}</p><h2 className="mt-2 text-lg font-semibold">{kind === 'proposal' ? 'Proposal' : 'Agreement'}</h2></div><Badge tone={statusTone(record.status)}>{record.status}</Badge></div><p className="mt-4 text-sm text-soft">{record.projectId ? 'Project-scoped commercial record' : 'Organization-scoped commercial record'}</p></Card>)}</div> : <EmptyState title={`No ${title.toLowerCase()} yet`} message="Your proposals and agreements appear here after you request a service." />}</> : null}{resourceId && selectedRecord && kind === 'proposal' ? <Card><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm text-brand">Proposal {selectedRecord.id.slice(0, 8)}</p><h2 className="mt-2 text-2xl font-semibold">Proposal details</h2></div><Badge tone={statusTone(selectedRecord.status)}>{selectedRecord.status}</Badge></div><div className="mt-6">{proposalVersions[0] ? <ProposalView version={proposalVersions[0]} items={proposalItems} /> : null}</div>{selectedRecord.projectId ? <Button className="mt-6" variant="outline" onClick={() => onNavigate(`/projects/${selectedRecord.projectId}`)}>Open the project <ArrowRight size={15} /></Button> : null}</Card> : null}{resourceId && selectedRecord && kind === 'agreement' ? <Card><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm text-brand">Agreement {selectedRecord.id.slice(0, 8)}</p><h2 className="mt-2 text-2xl font-semibold">Agreement history</h2></div><Badge tone={statusTone(selectedRecord.status)}>{selectedRecord.status}</Badge></div><p className="mt-4 text-sm text-soft">Your organization's agreement with BlockWaveLab.</p><div className="mt-6 space-y-3">{agreementVersions.map((version) => <div key={version.id} className="rounded-md border border-line p-4"><div className="flex items-center justify-between"><p className="font-medium">Version {version.versionNumber}</p><Badge>{version.status}</Badge></div><p className="mt-3 whitespace-pre-wrap leading-7 [overflow-wrap:anywhere]">{typeof version.termsSnapshot.text === 'string' ? version.termsSnapshot.text : 'No terms were recorded.'}</p></div>)}</div>{selectedRecord.projectId ? <Button className="mt-6" variant="outline" onClick={() => onNavigate(`/projects/${selectedRecord.projectId}`)}>Open the project <ArrowRight size={15} /></Button> : null}</Card> : null}</>;
}

function ProjectDetail({ project, data, onNavigate }: { project: Project; data: PlatformData; onNavigate: (target: string) => void }) {
  const [memberships, setMemberships] = useState<ProjectMembership[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [memberUser, setMemberUser] = useState('');
  const [memberRole, setMemberRole] = useState<ProjectRole>('CONTRIBUTOR');
  const organizationMembership = data.memberships.find((item) => item.userId === data.currentUserId);
  const canManage = organizationMembership?.role === 'OWNER' || organizationMembership?.role === 'ADMIN' || memberships.some((item) => item.userId === organizationMembership?.userId && item.role === 'PROJECT_MANAGER' && item.status === 'ACTIVE');
  const loadMembers = useCallback(async () => { const result = await listProjectMembers(project.id); if (result.error) setError(result.error.message); else setMemberships(result.memberships); }, [project.id]);
  useEffect(() => { void loadMembers(); }, [loadMembers]);
  const addMember = async (event: FormEvent) => { event.preventDefault(); if (!memberUser) return; const result = await addProjectMember({ projectId: project.id, userId: memberUser, role: memberRole }); if (result.error) setError(result.error.message); else { setMemberUser(''); await loadMembers(); } };
  const changeMember = async (membership: ProjectMembership, role: ProjectRole, status: ProjectMembership['status']) => {
    const result = await updateProjectMembership({ membershipId: membership.id, role, status });
    if (result.error) setError(result.error.message); else await loadMembers();
  };
  return <><PageHeader title={project.name} description={project.description || 'Delivery workspace'} action={<Button variant="outline" onClick={() => onNavigate('/projects')}>Back to projects</Button>} /><div className="grid max-w-5xl gap-6 [&>*]:min-w-0"><ProjectServicesPanel project={project} canManage={canManage} /><Card><div className="flex items-center justify-between"><div><h2 className="text-xl font-semibold">People in this project</h2><p className="mt-1 text-sm text-soft">{memberships.length} {memberships.length === 1 ? 'person' : 'people'}</p></div><button className="bw-focus rounded-lg p-2 text-brand" aria-label="Open project members" onClick={() => onNavigate(`/projects/${project.id}/members`)}><Users size={19} /></button></div>{canManage ? <form onSubmit={addMember} className="mt-5 space-y-3"><label className="block"><span className="mb-2 block text-sm font-medium">Organization member</span><select className={fieldClass} value={memberUser} onChange={(event) => setMemberUser(event.target.value)}><option value="">Choose a member</option>{data.memberships.filter((item) => item.status === 'ACTIVE').map((item) => <option key={item.userId} value={item.userId}>{item.userId === data.selectedOrganization?.ownerId ? 'Organization owner' : item.userId}</option>)}</select></label><label className="block"><span className="mb-2 block text-sm font-medium">Project role</span><select className={fieldClass} value={memberRole} onChange={(event) => setMemberRole(event.target.value as ProjectRole)}><option value="PROJECT_MANAGER">Project manager</option><option value="CONTRIBUTOR">Contributor</option><option value="VIEWER">Viewer</option></select></label><Button type="submit">Add member <Plus size={16} /></Button></form> : null}{error ? <div className="mt-4"><Alert title="Project member request failed" tone="danger">{error}</Alert></div> : null}<div className="mt-5 space-y-2">{memberships.map((membership) => <div key={membership.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line p-3"><div><p className="break-all text-sm">{membership.userId}</p><div className="mt-1 flex gap-2"><Badge tone={roleTone(membership.role)}>{membership.role}</Badge><Badge tone={statusTone(membership.status)}>{membership.status}</Badge></div></div>{canManage ? <div className="flex flex-wrap gap-2"><select aria-label="Role" className={selectClass} value={membership.role} onChange={(event) => changeMember(membership, event.target.value as ProjectRole, membership.status)}><option value="PROJECT_MANAGER">Project manager</option><option value="CONTRIBUTOR">Contributor</option><option value="VIEWER">Viewer</option></select><select aria-label="Status" className={selectClass} value={membership.status} onChange={(event) => changeMember(membership, membership.role, event.target.value as ProjectMembership['status'])}><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option><option value="REMOVED">Removed</option></select>{membership.status !== 'REMOVED' ? <button className="bw-focus rounded px-2 py-1 text-sm text-risk" onClick={async () => { const result = await removeProjectMember(membership.id); if (result.error) setError(result.error.message); else await loadMembers(); }}>Remove</button> : null}</div> : null}</div>)}</div></Card></div></>;
}

function PlatformContent({ route, data, onNavigate }: { route: RouteState; data: PlatformData; onNavigate: (target: string) => void }) {
  if (route.page === 'dashboard') return <Dashboard data={data} onNavigate={onNavigate} />;
  if (route.page === 'organizations') return <OrganizationsPage data={data} onNavigate={onNavigate} />;
  if (route.page === 'organization' || route.page === 'organization-members' || route.page === 'organization-invitations') return <OrganizationManagement data={data} onNavigate={onNavigate} section={route.page === 'organization-members' ? 'members' : route.page === 'organization-invitations' ? 'invitations' : undefined} />;
  if (route.page === 'projects') return <ProjectsPage data={data} onNavigate={onNavigate} />;
  if (route.page === 'proposals' || route.page === 'proposal') return <CommercialRecordsPage data={data} onNavigate={onNavigate} kind="proposal" resourceId={route.resourceId} />;
  if (route.page === 'agreements' || route.page === 'agreement') return <CommercialRecordsPage data={data} onNavigate={onNavigate} kind="agreement" resourceId={route.resourceId} />;
  if (route.page === 'project' || route.page === 'project-members') {
    const project = data.projects.find((item) => item.id === route.resourceId);
    return project ? <ProjectDetail project={project} data={data} onNavigate={onNavigate} /> : <ErrorState title="Project not found" message="It does not exist, or you do not have access." />;
  }
  return <ProfilePage onNavigate={onNavigate} />;
}

export default function PlatformApp({ route, onNavigate }: PlatformAppProps) {
  const { user, isLoading } = useAuth();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [selectedOrganizationId, setSelectedOrganizationId] = useState<string | null>(route.resourceId ?? null);
  const [memberships, setMemberships] = useState<OrganizationMembership[]>([]);
  const [invitations, setInvitations] = useState<OrganizationInvitation[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isStaff, setIsStaff] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true); setLoadError(null);
    const [organizationResult, staff] = await Promise.all([listOrganizations(), isPlatformStaff()]);
    setIsStaff(staff);
    if (organizationResult.error) { setLoadError(organizationResult.error.message); setLoading(false); return; }
    setOrganizations(organizationResult.organizations);
    let requestedOrganizationId: string | null = null;
    const isOrganizationRoute = route.page === 'organization' || route.page === 'organization-members' || route.page === 'organization-invitations';
    const isProjectRoute = route.page === 'project' || route.page === 'project-members';
    const hasRequestedResource = (isOrganizationRoute || isProjectRoute) && Boolean(route.resourceId);
    if (isOrganizationRoute && route.resourceId) requestedOrganizationId = route.resourceId;
    if (isProjectRoute && route.resourceId) {
      const projectResult = await getProject(route.resourceId);
      if (projectResult.project) requestedOrganizationId = projectResult.project.organizationId;
      else setLoadError(projectResult.error?.message ?? 'Project access is unavailable.');
    }
    const nextId = hasRequestedResource
      ? organizationResult.organizations.some((item) => item.id === requestedOrganizationId) ? requestedOrganizationId : null
      : selectedOrganizationId && organizationResult.organizations.some((item) => item.id === selectedOrganizationId)
        ? selectedOrganizationId
        : organizationResult.organizations[0]?.id ?? null;
    setSelectedOrganizationId(nextId);
    if (nextId) {
      const [memberResult, invitationResult, projectResult] = await Promise.all([listOrganizationMembers(nextId), listOrganizationInvitations(nextId), listProjects(nextId)]);
      if (memberResult.error || invitationResult.error || projectResult.error) setLoadError(memberResult.error?.message ?? invitationResult.error?.message ?? projectResult.error?.message ?? 'Could not load organization context.');
      setMemberships(memberResult.memberships); setInvitations(invitationResult.invitations); setProjects(projectResult.projects);
    } else { setMemberships([]); setInvitations([]); setProjects([]); }
    setLoading(false);
  }, [route.page, route.resourceId, selectedOrganizationId]);

  useEffect(() => { if (user) void refresh(); }, [user, refresh]);

  const selectedOrganization = organizations.find((item) => item.id === selectedOrganizationId) ?? null;
  const currentUserId = user?.id ?? '';
  const data = useMemo<PlatformData>(() => ({ currentUserId, isStaff, organizations, selectedOrganization, memberships, invitations, projects, refresh }), [currentUserId, isStaff, organizations, selectedOrganization, memberships, invitations, projects, refresh]);
  latestPlatformData = data;

  useEffect(() => {
    if (!isLoading && !user) onNavigate('/login');
  }, [isLoading, user, onNavigate]);

  if (isLoading || !user) return <div className="min-h-screen bg-paper px-5 py-20 text-center">Loading secure workspace…</div>;
  if (loading) return <PlatformShell active={route.path} onNavigate={onNavigate}><Container><LoadingState label="Loading your workspace…" /></Container></PlatformShell>;
  if (loadError && !organizations.length) return <PlatformShell active={route.path} onNavigate={onNavigate}><Container><ErrorState title="Workspace unavailable" message={loadError} /></Container></PlatformShell>;
  return <PlatformShell active={route.path} onNavigate={onNavigate}><PlatformContent route={route} data={data} onNavigate={onNavigate} /></PlatformShell>;
}
