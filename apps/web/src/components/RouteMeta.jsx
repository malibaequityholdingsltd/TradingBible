import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getPublicRoute, isPrivatePath, SITE_URL } from '@/lib/publicRoutes';

const DEFAULT_TITLE = 'TradingBible · Trading journal, charting terminal and Academy';
const DEFAULT_DESCRIPTION = 'TradingBible is a trading journal, charting terminal, risk book and Academy. Platform access is live; fund, card and financial-product surfaces are labelled proposed or unavailable until approvals exist.';

function setMeta(name, content) {
  if (typeof document === 'undefined' || !content) return;
  let tag = document.querySelector(`meta[name="${name}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute('name', name);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function setProperty(property, content) {
  if (typeof document === 'undefined' || !content) return;
  let tag = document.querySelector(`meta[property="${property}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute('property', property);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function setCanonical(href) {
  if (typeof document === 'undefined' || !href) return;
  let tag = document.querySelector('link[rel="canonical"]');
  if (!tag) {
    tag = document.createElement('link');
    tag.setAttribute('rel', 'canonical');
    document.head.appendChild(tag);
  }
  tag.setAttribute('href', href);
}

export default function RouteMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const clean = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
    if (isPrivatePath(clean)) return undefined;
    const route = getPublicRoute(clean);
    const title = route?.title || DEFAULT_TITLE;
    const description = route?.description || DEFAULT_DESCRIPTION;
    const canonicalPath = route?.canonical || clean;
    const canonical = canonicalPath === '/' ? `${SITE_URL}/` : `${SITE_URL}${canonicalPath}`;
    const previousTitle = document.title;
    document.title = title;
    setMeta('description', description);
    setMeta('twitter:card', 'summary');
    setMeta('twitter:title', title);
    setMeta('twitter:description', description);
    setProperty('og:type', route?.type === 'article' ? 'article' : 'website');
    setProperty('og:site_name', 'TradingBible');
    setProperty('og:title', title);
    setProperty('og:description', description);
    setProperty('og:url', canonical);
    setCanonical(canonical);
    return () => {
      document.title = previousTitle;
    };
  }, [pathname]);

  return null;
}
