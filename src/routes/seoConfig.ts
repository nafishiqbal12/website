import { getOgImageAltText, resolveOgImageUrl } from '../assets/og/routes';
import type { Post } from '../lib/blog';
import { resolveDoc } from '../modules/docs/content';
import { SITE_URL, type AuthPage, type RouteState, type StaticPage } from './routeConfig';

export type SeoConfig = {
  title: string;
  description: string;
  path: string;
  ogType?: 'website' | 'article' | 'service';
  noIndex?: boolean;
};

export type SeoResolution = {
  seo: SeoConfig;
  pageUrl: string;
  ogImage: string;
  imageAlt: string;
};

const SEO_BY_PAGE: Record<StaticPage, SeoConfig> = {
  home: {
    title: 'DevOps, Automation and Content for Web3 Teams | ControlKept',
    description: 'We set up releases, automate tasks, run launches and write for Web3 teams. Four services, each one starts with a $150 check. Free contract scanner for Base.',
    path: '/',
  },
  build: {
    title: 'Web3 CI/CD Pipeline and AWS Setup | ControlKept',
    description: 'We set up a tested release pipeline, AWS cloud and access for your Web3 team, so any teammate can release and roll back.',
    path: '/build',
    ogType: 'service',
  },
  automate: {
    title: 'Web3 Workflow Automation With Human Approval | ControlKept',
    description: 'We automate one repeated task for your Web3 team. You decide what it can touch and when a person must approve. It never holds a private key.',
    path: '/automate',
    ogType: 'service',
  },
  operate: {
    title: 'Web3 Release Management and Incident Support | ControlKept',
    description: 'We plan and run Web3 releases and incidents with your team. Every change has a plan, a way back, a record and an owner.',
    path: '/operate',
    ogType: 'service',
  },
  grow: {
    title: 'Web3 Technical Content and Community Support | ControlKept',
    description: 'Technical guides and community answers for Web3 products, tested against the real product. No token promotion and no price talk.',
    path: '/grow',
    ogType: 'service',
  },
  docs: {
    title: 'Docs: How We Work and How to Use the Scanner | ControlKept',
    description: 'How a project with ControlKept runs, what we need from you, how payments and refunds work, and how to read a contract scan.',
    path: '/docs',
  },
  pricing: {
    title: 'Web3 DevOps Pricing: Plans From $150 a Month | ControlKept',
    description: 'Clear Web3 DevOps prices: monthly plans at $150, $500 and $1,100, one-time work from $150, and a 7-day money-back guarantee.',
    path: '/pricing',
  },
  contact: {
    title: 'Contact ControlKept: Discuss Your Web3 Project',
    description: 'Tell us what you are building in a few lines. We reply with questions or a proposal. A request costs nothing.',
    path: '/contact',
  },
  'sample-report': {
    title: 'Who Controls USDC on Base? Sample Report | ControlKept',
    description: 'Five roles control USDC on Base. See each address, what it can do and what we would check next, in a real sample report.',
    path: '/sample-report',
  },
  scan: {
    title: 'Base Smart Contract Scanner: Check Owner and Proxy | ControlKept',
    description: 'Free Base contract scanner. Paste an address to see the owner, the upgrade proxy and the paused state. No wallet and no account.',
    path: '/scan',
  },
};

const SEO_BY_DYNAMIC_PAGE: Record<'cases' | 'blog', SeoConfig> = {
  cases: {
    title: 'Case studies | ControlKept',
    description: 'We publish a case study only when a client agrees and the numbers can be checked.',
    path: '/case-studies',
    // There is no case study yet. Remove this line with the first one.
    noIndex: true,
  },
  blog: {
    title: 'Web3 DevOps and Contract Ownership Guides | ControlKept',
    description:
      'Guides on safe releases, contract ownership, front-end security, workflow automation and community support for Web3 teams.',
    path: '/blog',
  },
};

const SEO_BY_AUTH_PAGE: Record<AuthPage, SeoConfig> = {
  login: { title: 'Log in | ControlKept', description: 'Log in to your ControlKept workspace.', path: '/login', noIndex: true },
  signup: { title: 'Create Account | ControlKept', description: 'Create a ControlKept account.', path: '/signup', noIndex: true },
  'forgot-password': { title: 'Reset Password | ControlKept', description: 'Request a secure ControlKept password reset link.', path: '/forgot-password', noIndex: true },
  'reset-password': { title: 'Set New Password | ControlKept', description: 'Set a new password for your ControlKept profile.', path: '/reset-password', noIndex: true },
  profile: { title: 'Profile | ControlKept', description: 'Manage your ControlKept profile.', path: '/profile', noIndex: true },
};

function buildSeoResolution(seo: SeoConfig, ogInput: { canonical: string; type?: 'website' | 'article' | 'service'; title?: string; tags?: string[] }): SeoResolution {
  const pageUrl = seo.path === '/' ? SITE_URL : `${SITE_URL}${seo.path}`;
  const ogImage = resolveOgImageUrl(ogInput);
  return {
    seo,
    pageUrl,
    ogImage,
    imageAlt: getOgImageAltText(seo.title),
  };
}

import type { CaseStudy } from '../lib/caseStudies';

export function getSeoForRoute(route: RouteState, currentBlogPost?: Post, currentCaseStudy?: CaseStudy): SeoResolution {
  if (route.page === 'docs') {
    const doc = resolveDoc(route.path);
    const seo = {
      title: doc.kind === 'home' ? SEO_BY_PAGE.docs.title : `${doc.title} | ControlKept Docs`,
      description: doc.kind === 'home' ? SEO_BY_PAGE.docs.description : doc.summary,
      path: doc.path,
      noIndex: doc.kind === 'missing',
    };
    return buildSeoResolution(seo, { canonical: `${SITE_URL}${seo.path}`, type: 'website', title: seo.title });
  }

  if (['dashboard', 'organizations', 'organization', 'organization-members', 'organization-invitations', 'projects', 'project', 'project-members', 'proposals', 'proposal', 'agreements', 'agreement'].includes(route.page)) {
    const seo = {
      title: 'Workspace | ControlKept',
      description: 'Your ControlKept workspace.',
      path: route.path,
      noIndex: true,
    };

    return buildSeoResolution(seo, {
      canonical: `${SITE_URL}${route.path}`,
      type: 'website',
      title: seo.title,
    });
  }

  if (route.page === 'blog-post' && currentBlogPost) {
    const seo = {
      title: `${currentBlogPost.seoTitle ?? currentBlogPost.title} | ControlKept`,
      description: currentBlogPost.description ?? currentBlogPost.title,
      path: `/blog/${currentBlogPost.slug}`,
      ogType: 'article' as const,
    };

    return buildSeoResolution(seo, {
      canonical: `${SITE_URL}${seo.path}`,
      type: 'article',
      title: currentBlogPost.title,
      tags: currentBlogPost.tags,
    });
  }

  if (route.page === 'blog-post') {
    const seo = {
      title: 'Article not found | ControlKept',
      description: 'The requested ControlKept editorial article could not be found.',
      path: '/blog',
      noIndex: true,
    };

    return buildSeoResolution(seo, {
      canonical: `${SITE_URL}/blog`,
      title: seo.title,
    });
  }

  if (route.page === 'blog-tag' && route.slug) {
    const seo = {
      title: `Guides about ${route.slug} | ControlKept`,
      description: `Articles and insights about ${route.slug} from ControlKept focused on Web3 delivery, automation, and operations.`,
      path: `/blog/tag/${encodeURIComponent(route.slug)}`,
      // A short list of links. The guides themselves are the pages that people should find.
      noIndex: true,
    };

    return buildSeoResolution(seo, {
      canonical: `${SITE_URL}${seo.path}`,
      title: seo.title,
      tags: [route.slug],
    });
  }

  if (route.page === 'case-study' && route.slug) {
    if (currentCaseStudy) {
      const seo = {
        title: `${currentCaseStudy.client} — ${currentCaseStudy.title} | ControlKept Case Study`,
        description: currentCaseStudy.summary ?? currentCaseStudy.title,
        path: `/case-studies/${currentCaseStudy.slug}`,
        ogType: 'article' as const,
      };

      return buildSeoResolution(seo, {
        canonical: `${SITE_URL}${seo.path}`,
        type: 'article',
        title: seo.title,
        tags: currentCaseStudy.tags,
      });
    }

    const seo = {
      title: `${route.slug} | ControlKept Case Study`,
      description: `Case study details for ${route.slug} from ControlKept.`,
      path: `/case-studies/${route.slug}`,
      ogType: 'article' as const,
    };

    return buildSeoResolution(seo, {
      canonical: `${SITE_URL}${seo.path}`,
      type: 'article',
      title: seo.title,
      tags: [route.slug],
    });
  }

  if (route.page === 'cases' || route.page === 'blog') {
    const seo = SEO_BY_DYNAMIC_PAGE[route.page];
    return buildSeoResolution(seo, {
      canonical: `${SITE_URL}${seo.path}`,
      type: 'website',
      title: seo.title,
    });
  }

  if (route.page === 'not-found' || route.page === 'payment-success' || route.page === 'payment-cancel') {
    const seo = {
      title: route.page === 'not-found' ? 'Page not found | ControlKept' : 'Payment | ControlKept',
      description: route.page === 'not-found' ? 'This page does not exist.' : 'The result of your payment.',
      path: route.path,
      noIndex: true,
    };
    return buildSeoResolution(seo, { canonical: `${SITE_URL}${seo.path}`, type: 'website', title: seo.title });
  }

  if (route.page in SEO_BY_AUTH_PAGE) {
    const seo = SEO_BY_AUTH_PAGE[route.page as AuthPage];
    return buildSeoResolution(seo, {
      canonical: `${SITE_URL}${seo.path}`,
      type: 'website',
      title: seo.title,
    });
  }

  const seo = SEO_BY_PAGE[route.page as StaticPage] ?? SEO_BY_PAGE.home;
  return buildSeoResolution(seo, {
    canonical: `${SITE_URL}${seo.path}`,
    type: seo.ogType ?? 'website',
    title: seo.title,
  });
}

export { SEO_BY_PAGE, SEO_BY_DYNAMIC_PAGE, SEO_BY_AUTH_PAGE };