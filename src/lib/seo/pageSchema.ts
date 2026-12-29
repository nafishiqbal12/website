import { SITE_URL } from '../../config/site.js';
import { CONTROL_CHECK, offersFor, type ServiceKey } from '../../modules/offers/offers';
import { SERVICE_KEYS, SERVICES } from '../../modules/services/services';
import type { RouteState } from '../../routes/routeConfig';
import type { SeoResolution } from '../../routes/seoConfig';
import type { Post } from '../blog';

type Node = Record<string, unknown>;

const ORGANIZATION = { '@id': `${SITE_URL}/#organization` };
const WEBSITE = { '@id': `${SITE_URL}/#website` };
const DESCRIPTION = 'Free contract scanner for Base, and a small engineering team that sets up safe releases, automation and operations for Web3 projects.';

/** The path from the home page to this page, as [name, path]. */
function trail(route: RouteState, title: string): [string, string][] {
  if (route.page === 'home') return [];
  if (route.page === 'blog-post' || route.page === 'blog-tag') return [['Guides', '/blog'], [title, route.path]];
  if (route.page === 'docs' && route.path !== '/docs') return [['Docs', '/docs'], [title, route.path]];
  return [[title, route.path]];
}

/** Facts about the page for search engines. Everything here is also visible on the page. */
export function getPageSchema(route: RouteState, { seo, pageUrl, ogImage }: SeoResolution, post?: Post): Node {
  const name = post?.title ?? seo.title.replace(/ \| ControlKept.*$/, '');
  const graph: Node[] = [
    {
      '@type': 'Organization', ...ORGANIZATION, name: 'ControlKept', alternateName: 'BlockWaveLab', url: `${SITE_URL}/`, logo: `${SITE_URL}/favicon.svg`, description: DESCRIPTION,
      sameAs: ['https://x.com/controlkept', 'https://www.linkedin.com/company/controlkept/', 'https://t.me/Alex_TNH'],
    },
    { '@type': 'WebSite', ...WEBSITE, name: 'ControlKept', url: `${SITE_URL}/`, publisher: ORGANIZATION },
  ];
  if (seo.noIndex) return { '@context': 'https://schema.org', '@graph': graph };

  if (post) {
    graph.push({
      '@type': 'BlogPosting', headline: post.title, description: post.description, image: ogImage, datePublished: post.publishedAt, dateModified: post.updatedAt ?? post.publishedAt,
      author: { '@type': 'Organization', name: post.author, url: `${SITE_URL}/` }, publisher: ORGANIZATION, mainEntityOfPage: pageUrl, inLanguage: 'en',
    });
  } else {
    graph.push({ '@type': 'WebPage', '@id': pageUrl, url: pageUrl, name: seo.title, description: seo.description, isPartOf: WEBSITE, inLanguage: 'en' });
  }

  if (SERVICE_KEYS.includes(route.page as ServiceKey)) {
    const key = route.page as ServiceKey;
    graph.push({
      '@type': 'Service', name, serviceType: name, description: SERVICES[key].lead, url: pageUrl, provider: ORGANIZATION, areaServed: 'Worldwide',
      offers: offersFor(key).map((offer) => ({
        '@type': 'Offer', name: offer.name, description: offer.result,
        ...(offer.fixed ? { price: offer.from, priceCurrency: 'USD' } : { priceSpecification: { '@type': 'PriceSpecification', minPrice: offer.from, priceCurrency: 'USD' } }),
      })),
    });
  }
  if (route.page === 'scan') {
    graph.push({
      '@type': 'WebApplication', name: 'ControlKept Base contract scanner', url: pageUrl, description: seo.description, applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }, provider: ORGANIZATION,
    });
  }
  if (route.page === 'sample-report') graph.push({ '@type': 'Service', name: CONTROL_CHECK.name, description: CONTROL_CHECK.result, provider: ORGANIZATION, offers: { '@type': 'Offer', price: CONTROL_CHECK.from, priceCurrency: 'USD' } });

  const steps = trail(route, name);
  if (steps.length > 0) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [['Home', '/'], ...steps].map(([label, path], index) => ({ '@type': 'ListItem', position: index + 1, name: label, item: `${SITE_URL}${path}` })),
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}
