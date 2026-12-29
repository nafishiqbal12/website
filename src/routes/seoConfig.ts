import { getOgImageAltText, resolveOgImageUrl } from '../assets/og/routes';
import type { Post } from '../lib/blog';
import { resolveDoc } from '../modules/docs/content';
import { SITE_URL, TARGET_KEYWORDS, type AuthPage, type RouteState, type StaticPage } from './routeConfig';

export type SeoConfig = {
  title: string;
  description: string;
  path: string;
  keywords: string;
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
    title: 'ControlKept | Know who can take over your smart contract',
    description: 'Free contract scanner for Base, and a small team that builds, automates, operates and explains Web3 products.',
    path: '/',
    keywords: TARGET_KEYWORDS,
  },
  build: {
    title: 'Build: cloud and release pipelines | ControlKept',
    description: 'We set up your cloud, access and release pipeline, so any teammate can release and roll back.',
    path: '/build',
    keywords: TARGET_KEYWORDS,
    ogType: 'service',
  },
  automate: {
    title: 'Automate: routine work with limits | ControlKept',
    description: 'We automate one repeated task for your Web3 team. You decide what it can touch and when a person must approve.',
    path: '/automate',
    keywords: TARGET_KEYWORDS,
    ogType: 'service',
  },
  operate: {
    title: 'Operate: releases and incidents | ControlKept',
    description: 'We coordinate releases and incidents with your team. Every change has a plan, a record and an owner.',
    path: '/operate',
    keywords: TARGET_KEYWORDS,
    ogType: 'service',
  },
  grow: {
    title: 'Grow: content your product can prove | ControlKept',
    description: 'We connect content and community work to the real state of your product. No token promotion.',
    path: '/grow',
    keywords: TARGET_KEYWORDS,
    ogType: 'service',
  },
  docs: {
    title: 'Documentation | ControlKept',
    description: 'How to work with us and check a smart contract.',
    path: '/docs',
    keywords: TARGET_KEYWORDS,
  },
  pricing: {
    title: 'Pricing | ControlKept',
    description: 'Four services that each start with a $150 check. Monthly plans from $150 with a 7-day money-back guarantee.',
    path: '/pricing',
    keywords: TARGET_KEYWORDS,
  },
  contact: {
    title: 'Contact | ControlKept',
    description: 'Tell us what you are building. We reply with questions or a proposal.',
    path: '/contact',
    keywords: TARGET_KEYWORDS,
  },
  'sample-report': {
    title: 'Sample report: who controls USDC on Base? | ControlKept',
    description: 'A real Contract Control Check of a public contract: who can change it, what each role can do, and what to fix first.',
    path: '/sample-report',
    keywords: TARGET_KEYWORDS,
  },
  scan: {
    title: 'Free Base Contract Scanner | ControlKept',
    description: 'Check who controls a smart contract on Base: owner, upgrade proxy and paused state. Read-only, with no wallet connection.',
    path: '/scan',
    keywords: TARGET_KEYWORDS,
  },
};

const SEO_BY_DYNAMIC_PAGE: Record<'cases' | 'blog', SeoConfig> = {
  cases: {
    title: 'Case studies | ControlKept',
    description: 'We publish a case study only when a client agrees and the numbers can be checked.',
    path: '/case-studies',
    keywords: TARGET_KEYWORDS,
  },
  blog: {
    title: 'Blog: Practical Guides for Web3 Teams | ControlKept',
    description:
      'Guides on safe releases, contract ownership, front-end security, workflow automation and community support for Web3 teams.',
    path: '/blog',
    keywords: TARGET_KEYWORDS,
  },
};

const SEO_BY_AUTH_PAGE: Record<AuthPage, SeoConfig> = {
  login: { title: 'Log in | ControlKept', description: 'Log in to your ControlKept workspace.', path: '/login', keywords: TARGET_KEYWORDS, noIndex: true },
  signup: { title: 'Create Account | ControlKept', description: 'Create a ControlKept account.', path: '/signup', keywords: TARGET_KEYWORDS, noIndex: true },
  'forgot-password': { title: 'Reset Password | ControlKept', description: 'Request a secure ControlKept password reset link.', path: '/forgot-password', keywords: TARGET_KEYWORDS, noIndex: true },
  'reset-password': { title: 'Set New Password | ControlKept', description: 'Set a new password for your ControlKept profile.', path: '/reset-password', keywords: TARGET_KEYWORDS, noIndex: true },
  profile: { title: 'Profile | ControlKept', description: 'Manage your ControlKept profile.', path: '/profile', keywords: TARGET_KEYWORDS, noIndex: true },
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
      title: doc.kind === 'home' ? 'Documentation | ControlKept' : `${doc.title} | ControlKept Docs`,
      description: doc.summary,
      path: doc.path,
      keywords: TARGET_KEYWORDS,
      noIndex: doc.kind === 'missing',
    };
    return buildSeoResolution(seo, { canonical: `${SITE_URL}${seo.path}`, type: 'website', title: seo.title });
  }

  if (['dashboard', 'organizations', 'organization', 'organization-members', 'organization-invitations', 'projects', 'project', 'project-members', 'proposals', 'proposal', 'agreements', 'agreement'].includes(route.page)) {
    const seo = {
      title: 'Workspace | ControlKept',
      description: 'Your ControlKept workspace.',
      path: route.path,
      keywords: TARGET_KEYWORDS,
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
      title: `${currentBlogPost.title} | ControlKept Blog`,
      description: currentBlogPost.description ?? currentBlogPost.title,
      path: `/blog/${currentBlogPost.slug}`,
      keywords: TARGET_KEYWORDS,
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
      keywords: TARGET_KEYWORDS,
      noIndex: true,
    };

    return buildSeoResolution(seo, {
      canonical: `${SITE_URL}/blog`,
      title: seo.title,
    });
  }

  if (route.page === 'blog-tag' && route.slug) {
    const seo = {
      title: `${route.slug} — ControlKept Blog`,
      description: `Articles and insights about ${route.slug} from ControlKept focused on Web3 delivery, automation, and operations.`,
      path: `/blog/tag/${encodeURIComponent(route.slug)}`,
      keywords: TARGET_KEYWORDS,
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
        keywords: TARGET_KEYWORDS,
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
      keywords: TARGET_KEYWORDS,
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
      keywords: TARGET_KEYWORDS,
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