export { SITE_URL } from '../config/site.js';

export const TARGET_KEYWORDS = [
  'ai automation for web3',
  'devops partner for web3 projects',
  'web3 cloud infrastructure',
  'managed devops and ai operations',
].join(', ');

export type StaticPage = 'home' | 'build' | 'automate' | 'operate' | 'grow' | 'docs' | 'pricing' | 'contact' | 'scan' | 'sample-report';

export type DynamicPage =
  | 'cases'
  | 'blog'
  | 'blog-post'
  | 'blog-tag'
  | 'case-study';

export type AuthPage = 'login' | 'signup' | 'forgot-password' | 'reset-password' | 'profile';

export type PaymentPage = 'payment-success' | 'payment-cancel';

export type AppPage = 'dashboard' | 'organizations' | 'organization' | 'organization-members' | 'organization-invitations' | 'projects' | 'project' | 'project-members' | 'proposals' | 'proposal' | 'agreements' | 'agreement';

export type PageKey = 'not-found' | StaticPage | DynamicPage | AuthPage | PaymentPage | AppPage;

export type RouteState = {
  page: PageKey;
  path: string;
  slug?: string;
  resourceId?: string;
  /** The query string, without the question mark. */
  search?: string;
};

export const PATH_BY_PAGE: Record<StaticPage, string> = {
  home: '/',
  build: '/build',
  automate: '/automate',
  operate: '/operate',
  grow: '/grow',
  docs: '/docs',
  pricing: '/pricing',
  contact: '/contact',
  scan: '/scan',
  'sample-report': '/sample-report',
};

export const TAG_ROUTE_PREFIX = '/blog/tag/';
export const BLOG_ROUTE_PREFIX = '/blog/';
export const CASE_STUDIES_PREFIX = '/case-studies/';

function decodePathPart(value: string) {
  try {
    return decodeURIComponent(value).trim();
  } catch {
    return value.trim();
  }
}

export function normalizePath(pathname: string) {
  if (!pathname || pathname === '/') {
    return '/';
  }

  return pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

export function resolveNavigationTarget(target: string) {
  if (target.startsWith('/')) {
    return normalizePath(target);
  }

  const aliasByTarget: Record<string, string> = {
    cases: '/case-studies',
    blog: '/blog',
  };

  if (aliasByTarget[target]) {
    return aliasByTarget[target];
  }

  return PATH_BY_PAGE[target as StaticPage] ?? '/';
}

export function getRouteFromPath(pathname: string): RouteState {
  const normalized = normalizePath(pathname);

  const organizationMatch = normalized.match(/^\/organizations\/([^/]+)(?:\/(members|invitations))?$/);
  if (organizationMatch) {
    const [, organizationId, section] = organizationMatch;
    return {
      page: section === 'members' ? 'organization-members' : section === 'invitations' ? 'organization-invitations' : 'organization',
      path: normalized,
      resourceId: organizationId,
    };
  }

  const projectMatch = normalized.match(/^\/projects\/([^/]+)(?:\/members)?$/);
  if (projectMatch) {
    const [, projectId] = projectMatch;
    return {
      page: normalized.endsWith('/members') ? 'project-members' : 'project',
      path: normalized,
      resourceId: projectId,
    };
  }

  const proposalMatch = normalized.match(/^\/proposals(?:\/([^/]+))?$/);
  if (proposalMatch) {
    return {
      page: proposalMatch[1] ? 'proposal' : 'proposals',
      path: normalized,
      resourceId: proposalMatch[1],
    };
  }

  const agreementMatch = normalized.match(/^\/agreements(?:\/([^/]+))?$/);
  if (agreementMatch) {
    return {
      page: agreementMatch[1] ? 'agreement' : 'agreements',
      path: normalized,
      resourceId: agreementMatch[1],
    };
  }

  if (normalized.startsWith(TAG_ROUTE_PREFIX)) {
    const tag = decodePathPart(normalized.slice(TAG_ROUTE_PREFIX.length));
    if (tag) {
      return { page: 'blog-tag', path: `${TAG_ROUTE_PREFIX}${encodeURIComponent(tag)}`, slug: tag };
    }
  }

  if (normalized.startsWith(BLOG_ROUTE_PREFIX) && !normalized.startsWith(TAG_ROUTE_PREFIX)) {
    const slug = normalized.slice(BLOG_ROUTE_PREFIX.length).trim();
    if (slug) {
      return { page: 'blog-post', path: `${BLOG_ROUTE_PREFIX}${slug}`, slug };
    }
  }

  if (normalized.startsWith(CASE_STUDIES_PREFIX)) {
    const slug = normalized.slice(CASE_STUDIES_PREFIX.length).trim();
    if (slug) {
      return { page: 'case-study', path: `${CASE_STUDIES_PREFIX}${slug}`, slug };
    }
  }

  if (normalized === '/docs' || normalized.startsWith('/docs/')) {
    return { page: 'docs', path: normalized };
  }

  switch (normalized) {
    case '/':
      return { page: 'home', path: '/' };
    case '/build':
      return { page: 'build', path: '/build' };
    case '/automate':
      return { page: 'automate', path: '/automate' };
    case '/operate':
      return { page: 'operate', path: '/operate' };
    case '/grow':
      return { page: 'grow', path: '/grow' };
    case '/pricing':
      return { page: 'pricing', path: '/pricing' };
    case '/contact':
      return { page: 'contact', path: '/contact' };
    case '/sample-report':
      return { page: 'sample-report', path: '/sample-report' };
    case '/scan':
      return { page: 'scan', path: '/scan' };
    case '/cases':
    case '/case-studies':
      return { page: 'cases', path: '/case-studies' };
    case '/blog':
      return { page: 'blog', path: '/blog' };
    case '/login':
      return { page: 'login', path: '/login' };
    case '/signup':
      return { page: 'signup', path: '/signup' };
    case '/forgot-password':
      return { page: 'forgot-password', path: '/forgot-password' };
    case '/reset-password':
      return { page: 'reset-password', path: '/reset-password' };
    case '/payment/success':
      return { page: 'payment-success', path: '/payment/success' };
    case '/payment/cancel':
      return { page: 'payment-cancel', path: '/payment/cancel' };
    case '/profile':
      return { page: 'profile', path: '/profile' };
    case '/dashboard':
      return { page: 'dashboard', path: '/dashboard' };
    case '/organizations':
      return { page: 'organizations', path: '/organizations' };
    case '/projects':
      return { page: 'projects', path: '/projects' };
    default:
      return { page: 'not-found', path: normalized };
  }
}

export function getNavPage(routePage: PageKey): string {
  switch (routePage) {
    case 'not-found':
      return '';
    case 'blog':
    case 'blog-post':
    case 'blog-tag':
      return 'blog';
    case 'cases':
    case 'case-study':
      return 'operate';
    case 'login':
    case 'signup':
    case 'forgot-password':
    case 'reset-password':
    case 'profile':
      return 'home';
    case 'docs':
    case 'pricing':
      return routePage;
    case 'dashboard':
    case 'organizations':
    case 'organization':
    case 'organization-members':
    case 'organization-invitations':
    case 'projects':
    case 'project':
    case 'project-members':
    case 'proposals':
    case 'proposal':
    case 'agreements':
    case 'agreement':
      return 'home';
    default:
      return routePage as StaticPage;
  }
}