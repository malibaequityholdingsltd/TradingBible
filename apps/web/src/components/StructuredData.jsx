import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { FAQS } from '@/lib/faqs';
import { MARKETS_ATLAS_META } from '@/lib/marketsAtlas';
import { getBreadcrumbs, getPublicRoute, isPrivatePath, SITE_URL } from '@/lib/publicRoutes';
import { getResearchNote } from '@/lib/researchNotes';

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const SCRIPT_ID = 'tb-route-structured-data';

function absolute(path = '/') {
  return path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`;
}

function breadcrumbGraph(route) {
  const crumbs = getBreadcrumbs(route);
  if (crumbs.length < 2) return null;
  const url = absolute(route.canonical || route.path);
  return {
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.label,
      item: absolute(crumb.path),
    })),
  };
}

function pageGraph(route) {
  const url = absolute(route.canonical || route.path);
  const graph = [
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: route.title,
      description: route.description,
      isPartOf: { '@id': WEBSITE_ID },
      about: { '@id': ORGANIZATION_ID },
      dateModified: route.lastmod,
    },
  ];
  const breadcrumb = breadcrumbGraph(route);
  if (breadcrumb) {
    graph[0].breadcrumb = { '@id': breadcrumb['@id'] };
    graph.push(breadcrumb);
  }
  return graph;
}

function softwareGraph() {
  return {
    '@type': 'SoftwareApplication',
    '@id': `${SITE_URL}/#software`,
    name: 'TradingBible',
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Web',
    url: `${SITE_URL}/features`,
    description: 'A trading journal, charting terminal, risk book, analytics workspace and Academy. Broker connections are read-only; fund, card and financial-product surfaces are labelled proposed or unavailable until approvals exist.',
    publisher: { '@id': ORGANIZATION_ID },
  };
}

function faqGraph(route) {
  const url = absolute(route.canonical || route.path);
  return {
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    mainEntity: FAQS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}

function articleGraph(route, pathname) {
  const note = getResearchNote(pathname.split('/').filter(Boolean).at(-1));
  if (!note) return null;
  const url = absolute(route.canonical || route.path);
  return {
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: note.title,
    description: note.summary,
    datePublished: note.date,
    dateModified: note.date,
    articleSection: note.category,
    author: { '@type': 'Organization', name: note.author, url: absolute('/about') },
    publisher: { '@id': ORGANIZATION_ID },
    mainEntityOfPage: { '@id': `${url}#webpage` },
  };
}

function datasetGraph(route) {
  const url = absolute(route.canonical || route.path);
  return {
    '@type': 'Dataset',
    '@id': `${url}#dataset`,
    name: MARKETS_ATLAS_META.title,
    description: MARKETS_ATLAS_META.description,
    url,
    creator: { '@id': ORGANIZATION_ID },
    isAccessibleForFree: true,
    license: absolute('/terms'),
    distribution: {
      '@type': 'DataDownload',
      contentUrl: `${SITE_URL}/markets.json`,
      encodingFormat: 'application/json',
    },
  };
}

function buildGraph(route, pathname) {
  const graph = pageGraph(route);
  if (pathname === '/') graph.push(softwareGraph());
  if (pathname === '/features') graph.push(softwareGraph());
  if (pathname === '/faq') graph.push(faqGraph(route));
  if (pathname === '/markets') graph.push(datasetGraph(route));
  if (pathname.startsWith('/research/')) {
    const article = articleGraph(route, pathname);
    if (article) graph.push(article);
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

export default function StructuredData() {
  const { pathname } = useLocation();

  useEffect(() => {
    const clean = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
    const existing = document.getElementById(SCRIPT_ID);
    if (isPrivatePath(clean)) {
      existing?.remove();
      return undefined;
    }
    const route = getPublicRoute(clean);
    if (!route) {
      existing?.remove();
      return undefined;
    }
    let script = existing;
    if (!script) {
      script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(buildGraph(route, clean));
    return () => {
      script?.remove();
    };
  }, [pathname]);

  return null;
}
