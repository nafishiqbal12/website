import { lazy, Suspense, useEffect, useMemo, useState, type ComponentType } from 'react';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';
import Home from '../modules/home/HomePage';
import PricingPage from '../pages/PricingPage';
import InquiryPage from '../pages/InquiryPage';
import { ACCOUNTS_OPEN } from '../config/site.js';
import { getPostBySlug, type Post } from '../lib/blog';
import BlogPostNotFound from '../pages/BlogPostNotFound';
import { getSeoForRoute } from './seoConfig';
import {
  SITE_URL,
  type PageKey,
  type RouteState,
  resolveNavigationTarget,
  getRouteFromPath,
  getNavPage,
} from './routeConfig';
const LoginPage = lazy(() => import('../pages/AuthPages').then((page) => ({ default: page.LoginPage })));
const SignupPage = lazy(() => import('../pages/AuthPages').then((page) => ({ default: page.SignupPage })));
const ForgotPasswordPage = lazy(() => import('../pages/AuthPages').then((page) => ({ default: page.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('../pages/AuthPages').then((page) => ({ default: page.ResetPasswordPage })));
const PaymentResult = lazy(() => import('../pages/PaymentResult'));
const PlatformApp = lazy(() => import('../pages/platform/PlatformApp'));
const AccountsClosed = lazy(() => import('../pages/AccountsClosed'));
const ServicePage = lazy(() => import('../modules/services/ServicePage'));
const DocsPage = lazy(() => import('../modules/docs/DocsPage'));
const NotFound = lazy(() => import('../pages/NotFound'));
const SampleReport = lazy(() => import('../modules/offers/SampleReport'));
const ScanPage = lazy(() => import('../modules/watch/ScanPage'));
const Blog = lazy(() => import('../pages/Blog') as Promise<{ default: ComponentType<{ onNavigate: (target: string) => void }> }>);
const BlogPostPage = lazy(() => import('../pages/BlogPost') as Promise<{ default: ComponentType<{ post: Post; onNavigate: (target: string) => void }> }>);
const BlogTag = lazy(() => import('../pages/BlogTag') as Promise<{ default: ComponentType<{ tag: string; onNavigate: (target: string) => void }> }>);
const CaseStudies = lazy(() => import('../pages/CaseStudies') as Promise<{ default: ComponentType<{ onNavigate: (target: string) => void }> }>);
const CaseStudyPage = lazy(() => import('../pages/CaseStudyPage') as Promise<{ default: ComponentType<{ caseStudy: any; onNavigate: (target: string) => void }> }>);

const APP_PAGES = new Set<PageKey>([
  'profile', 'dashboard', 'organizations', 'organization', 'organization-members', 'organization-invitations',
  'projects', 'project', 'project-members', 'proposals', 'proposal', 'agreements', 'agreement',
]);

const ACCOUNT_PAGES = new Set<PageKey>([...APP_PAGES, 'login', 'signup', 'forgot-password', 'reset-password', 'payment-success', 'payment-cancel']);

function upsertMeta(selector: string, attribute: 'name' | 'property', key: string, content: string) {
  let meta = document.head.querySelector<HTMLMetaElement>(selector);
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(attribute, key);
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', content);
}

function removeMeta(selector: string) {
  const node = document.head.querySelector(selector);
  if (node) {
    node.remove();
  }
}

function upsertCanonical(url: string) {
  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', url);
}

function upsertJsonLd(id: string, data: object) {
  let script = document.head.querySelector<HTMLScriptElement>(`script[data-schema="${id}"]`);
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-schema', id);
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

function removeJsonLd(id: string) {
  const script = document.head.querySelector(`script[data-schema="${id}"]`);
  if (script) {
    script.remove();
  }
}

export default function AppRouter() {
  const [route, setRoute] = useState<RouteState>(() => getRouteFromPath(window.location.pathname));

  const currentBlogPost: Post | undefined = useMemo(() => {
    if (route.page !== 'blog-post' || !route.slug) {
      return undefined;
    }

    return getPostBySlug(route.slug);
  }, [route.page, route.slug]);

  const currentCaseStudy = useMemo(() => {
    if (route.page !== 'case-study' || !route.slug) return undefined;
    try {
      // dynamic require to avoid circular static import in browser bundle
      const { getCaseStudyBySlug } = require('../lib/caseStudies') as typeof import('../lib/caseStudies');
      return getCaseStudyBySlug(route.slug as string);
    } catch (e) {
      return undefined;
    }
  }, [route.page, route.slug]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(getRouteFromPath(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (target: string) => {
    const [path, search = ''] = target.split('?');
    const nextRoute = { ...getRouteFromPath(resolveNavigationTarget(path)), search };

    setRoute(nextRoute);
    window.history.pushState({}, '', search ? `${nextRoute.path}?${search}` : nextRoute.path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const { seo, pageUrl, ogImage } = getSeoForRoute(route, currentBlogPost, currentCaseStudy as any);

    document.title = seo.title;
    upsertMeta('meta[name="description"]', 'name', 'description', seo.description);
    upsertMeta('meta[name="keywords"]', 'name', 'keywords', seo.keywords);
    upsertMeta('meta[name="robots"]', 'name', 'robots', seo.noIndex ? 'noindex, nofollow' : 'index, follow');

    upsertMeta('meta[property="og:title"]', 'property', 'og:title', seo.title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', seo.description);
    upsertMeta('meta[property="og:type"]', 'property', 'og:type', seo.ogType ?? 'website');
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', pageUrl);
    upsertMeta('meta[property="og:image"]', 'property', 'og:image', ogImage);
    upsertMeta('meta[property="og:image:secure_url"]', 'property', 'og:image:secure_url', ogImage);
    upsertMeta('meta[property="og:image:type"]', 'property', 'og:image:type', 'image/png');
    upsertMeta('meta[property="og:image:width"]', 'property', 'og:image:width', '1200');
    upsertMeta('meta[property="og:image:height"]', 'property', 'og:image:height', '630');

    upsertMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    upsertMeta('meta[name="twitter:site"]', 'name', 'twitter:site', '@controlkept');
    upsertMeta('meta[name="twitter:creator"]', 'name', 'twitter:creator', '@controlkept');
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', seo.title);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', seo.description);
    upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', ogImage);
    upsertMeta('meta[name="twitter:image:alt"]', 'name', 'twitter:image:alt', seo.title);

    upsertCanonical(pageUrl);

    if (route.page === 'blog-post' && currentBlogPost) {
      upsertMeta('meta[property="article:published_time"]', 'property', 'article:published_time', currentBlogPost.publishedAt);
      upsertMeta('meta[property="article:author"]', 'property', 'article:author', currentBlogPost.author ?? 'ControlKept');
    } else {
      removeMeta('meta[property="article:published_time"]');
      removeMeta('meta[property="article:author"]');
    }

    if (route.page === 'blog') {
      upsertJsonLd('blog', {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: 'ControlKept Blog',
        url: `${SITE_URL}/blog`,
        description: seo.description,
        publisher: {
          '@type': 'Organization',
          name: 'ControlKept',
          url: SITE_URL,
        },
      });
      removeJsonLd('article');
    } else if (route.page === 'blog-post' && currentBlogPost) {
      upsertJsonLd('article', {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: currentBlogPost.title,
        description: currentBlogPost.description,
        datePublished: currentBlogPost.publishedAt,
        dateModified: currentBlogPost.updatedAt ?? currentBlogPost.publishedAt,
        author: {
          '@type': 'Organization',
          name: currentBlogPost.author,
        },
        publisher: {
          '@type': 'Organization',
          name: 'ControlKept',
          url: SITE_URL,
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': `${SITE_URL}/blog/${currentBlogPost.slug}`,
        },
      });
      removeJsonLd('blog');
    } else if (route.page === 'case-study' && route.slug) {
      upsertJsonLd('case-study', {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: seo.title,
        description: seo.description,
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': pageUrl,
        },
      });
    } else {
      removeJsonLd('blog');
      removeJsonLd('article');
      removeJsonLd('case-study');
    }

    upsertJsonLd('organization', {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'ControlKept',
      url: SITE_URL,
      logo: `${SITE_URL}/favicon.svg`,
      sameAs: ['https://x.com/controlkept', 'https://www.linkedin.com/company/controlkept/', 'https://t.me/Alex_TNH'],
      description:
        'Free contract scanner for Base, and a small engineering team that sets up safe releases, automation and operations for Web3 projects.',
    });

    upsertJsonLd('website', {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'ControlKept',
      url: SITE_URL,
      description: 'DevOps for Web3 teams: safe releases, cloud setup on AWS, and contract control checks.',
    });

    if (route.page === 'home') {
      upsertJsonLd('home-page', {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'ControlKept Homepage',
        url: SITE_URL,
        description: seo.description,
        about: [
          'DevOps and cloud infrastructure',
          'AI agents and workflow automation',
          'Managed DevOps and AI operations',
          'Growth, content and community',
        ],
      });
    } else {
      removeJsonLd('home-page');
    }

    if (seo.ogType === 'service' || route.page === 'build' || route.page === 'automate' || route.page === 'operate' || route.page === 'grow') {
      const serviceTypeByPage: Record<string, string[]> = {
        build: [
          'DevOps and cloud infrastructure',
          'CI/CD pipeline design and hardening',
          'Containerization and deployment workflows',
          'Infrastructure reliability baselines',
          'Security and access baseline setup',
        ],
        automate: [
          'AI-assisted workflow design for delivery and operations',
          'Internal agent task orchestration',
          'Automation for reporting, triage, and routine operational flows',
          'Human-in-the-loop checkpoints for high-impact actions',
          'Prompt and policy versioning for controlled automation',
        ],
        operate: [
          'Managed deployment and release operations',
          'Incident response coordination and runbook execution',
          'Performance and reliability operations',
          'Change-management and operational governance',
          'Ongoing AI operations support for deployed automations',
        ],
        grow: [
          'Technical growth systems tied to product and operations readiness',
          'Content operations for authority and trust',
          'Community operations and enablement workflows',
          'Demand support integrated with delivery lifecycle',
          'Cross-functional feedback loops between growth and operations',
        ],
      };

      const activeServiceTypes = serviceTypeByPage[route.page] ?? [
        'DevOps and cloud infrastructure',
        'AI agents and workflow automation',
        'Managed DevOps and AI operations',
        'Growth, content and community',
      ];

      upsertJsonLd('service', {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: seo.title,
        provider: {
          '@type': 'Organization',
          name: 'ControlKept',
          url: SITE_URL,
        },
        serviceType: activeServiceTypes,
        areaServed: 'Global',
        url: `${SITE_URL}${seo.path}`,
        description: seo.description,
      });
    } else {
      removeJsonLd('service');
    }
  }, [route, currentBlogPost, currentCaseStudy]);

  const renderPage = () => {
    if (!ACCOUNTS_OPEN && ACCOUNT_PAGES.has(route.page)) return <AccountsClosed onNavigate={navigate} />;
    switch (route.page) {
      case 'home':
        return <Home onNavigate={navigate} />;
      case 'build':
      case 'automate':
      case 'operate':
      case 'grow':
        return <ServicePage service={route.page} onNavigate={navigate} />;
      case 'docs':
        return <DocsPage path={route.path} onNavigate={navigate} />;
      case 'pricing':
        return <PricingPage onNavigate={navigate} />;
      case 'contact':
        return <InquiryPage key={route.search} search={route.search ?? window.location.search} onNavigate={navigate} />;
      case 'not-found':
        return <NotFound onNavigate={navigate} />;
      case 'sample-report':
        return <SampleReport onNavigate={navigate} />;
      case 'scan':
        return <ScanPage search={route.search ?? window.location.search} onNavigate={navigate} />;
      case 'login':
        return <LoginPage onNavigate={navigate} />;
      case 'signup':
        return <SignupPage onNavigate={navigate} />;
      case 'forgot-password':
        return <ForgotPasswordPage onNavigate={navigate} />;
      case 'reset-password':
        return <ResetPasswordPage onNavigate={navigate} />;
      case 'payment-success':
        return <PaymentResult kind="success" />;
      case 'payment-cancel':
        return <PaymentResult kind="cancel" />;
      case 'cases':
        return <CaseStudies onNavigate={navigate} />;
      case 'case-study':
        return currentCaseStudy ? (
          <CaseStudyPage caseStudy={currentCaseStudy} onNavigate={navigate} />
        ) : (
          <CaseStudies onNavigate={navigate} />
        );
      case 'blog':
        return <Blog onNavigate={navigate} />;
      case 'blog-post':
        if (currentBlogPost) {
          return <BlogPostPage post={currentBlogPost} onNavigate={navigate} />;
        }
        return <BlogPostNotFound onNavigate={navigate} />;
      case 'blog-tag':
        return route.slug ? <BlogTag tag={route.slug} onNavigate={navigate} /> : <Blog onNavigate={navigate} />;
      default:
        return <Home onNavigate={navigate} />;
    }
  };

  // The client workspace has its own header and menu.
  if (ACCOUNTS_OPEN && APP_PAGES.has(route.page)) {
    return <Suspense fallback={<div className="min-h-screen" role="status"><span className="sr-only">Loading</span></div>}><PlatformApp route={route} onNavigate={navigate} /></Suspense>;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navigation currentPage={getNavPage(route.page)} onNavigate={navigate} />
      <main className="flex-1">
        <Suspense fallback={<div className="min-h-[70vh]" role="status"><span className="sr-only">Loading</span></div>}>
          {renderPage()}
        </Suspense>
      </main>
      <Footer onNavigate={navigate} />
    </div>
  );
}
