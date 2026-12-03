import { describe, expect, it } from 'vitest';
import {
  PUBLIC_ROUTES,
  getBreadcrumbs,
  getPublicRoute,
  getSitemapRoutes,
} from './publicRoutes';
import { RESEARCH_NOTES } from './researchNotes';

describe('public route manifest', () => {
  it('has unique paths and complete metadata', () => {
    const paths = PUBLIC_ROUTES.map((route) => route.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const route of PUBLIC_ROUTES) {
      expect(route.path.startsWith('/')).toBe(true);
      expect(route.label.length).toBeGreaterThan(1);
      expect(route.title.length).toBeGreaterThan(9);
      expect(route.description.length).toBeGreaterThan(29);
      expect(route.lastmod).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('includes the ten real feature detail pages', () => {
    const featureRoutes = PUBLIC_ROUTES.filter((route) => route.path.startsWith('/features/'));
    expect(featureRoutes).toHaveLength(10);
    expect(featureRoutes.map((route) => route.path)).toContain('/features/risk-management');
  });

  it('keeps private surfaces out of the sitemap', () => {
    const paths = getSitemapRoutes().map((route) => route.path);
    expect(paths.some((path) => path.startsWith('/admin'))).toBe(false);
    expect(paths.some((path) => path.startsWith('/staff'))).toBe(false);
    expect(paths.some((path) => path.startsWith('/student'))).toBe(false);
    expect(paths.some((path) => path.startsWith('/hedge-funds/portal'))).toBe(false);
    expect(paths.some((path) => path.startsWith('/investors/shareholders'))).toBe(false);
  });

  it('builds a breadcrumb trail for research notes', () => {
    const route = getPublicRoute('/research/a-backtest-is-not-a-track-record');
    expect(route).not.toBeNull();
    const crumbs = getBreadcrumbs(route);
    expect(crumbs.map((crumb) => crumb.label)).toEqual(['Home', 'Research', 'Backtest ≠ track record']);
  });

  it('has a route for every research note and a unique slug', () => {
    const slugs = RESEARCH_NOTES.map((note) => note.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) {
      expect(getPublicRoute(`/research/${slug}`)).not.toBeNull();
    }
  });
});
