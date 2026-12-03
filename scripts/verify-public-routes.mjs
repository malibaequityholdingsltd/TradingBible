#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  PUBLIC_ROUTES,
  getLlmsRoutes,
  getSitemapRoutes,
} from '../apps/web/src/lib/publicRoutes.js';
import { RESEARCH_NOTES } from '../apps/web/src/lib/researchNotes.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'apps', 'web', 'public');
const sitemapPath = path.join(publicDir, 'sitemap.xml');
const llmsPath = path.join(publicDir, 'llms.txt');
const marketsPath = path.join(publicDir, 'markets.json');

const errors = [];
const byPath = new Map();

for (const route of PUBLIC_ROUTES) {
  if (!route.path.startsWith('/')) errors.push(`Route path must start with /: ${route.path}`);
  if (route.path !== '/' && route.path.endsWith('/')) errors.push(`Route path must not end with /: ${route.path}`);
  if (byPath.has(route.path)) errors.push(`Duplicate route path: ${route.path}`);
  byPath.set(route.path, route);
  if (!route.label || route.label.length < 2) errors.push(`Missing label: ${route.path}`);
  if (!route.title || route.title.length < 10) errors.push(`Title too short: ${route.path}`);
  if (!route.description || route.description.length < 30) errors.push(`Description too short: ${route.path}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(route.lastmod)) errors.push(`Invalid lastmod: ${route.path}`);
  if (typeof route.priority !== 'number' || route.priority < 0 || route.priority > 1) errors.push(`Invalid priority: ${route.path}`);
}

for (const route of PUBLIC_ROUTES) {
  if (route.canonical && !byPath.has(route.canonical)) errors.push(`Canonical target missing: ${route.path} -> ${route.canonical}`);
}

for (const note of RESEARCH_NOTES) {
  if (!byPath.has(`/research/${note.slug}`)) errors.push(`Research note missing a route: ${note.slug}`);
}

if (!fs.existsSync(sitemapPath)) errors.push('sitemap.xml is missing');
if (!fs.existsSync(llmsPath)) errors.push('llms.txt is missing');
if (!fs.existsSync(marketsPath)) errors.push('markets.json is missing');

if (fs.existsSync(sitemapPath)) {
  const sitemap = fs.readFileSync(sitemapPath, 'utf8');
  const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  const expected = getSitemapRoutes().map((route) => (route.path === '/' ? 'https://tradingbible.app/' : `https://tradingbible.app${route.path}`));
  if (new Set(locs).size !== locs.length) errors.push('sitemap.xml contains duplicate URLs');
  for (const url of expected) if (!locs.includes(url)) errors.push(`sitemap.xml missing ${url}`);
  for (const loc of locs) {
    if (!expected.includes(loc)) errors.push(`sitemap.xml contains an unexpected URL: ${loc}`);
    if (/\/(admin|staff|student|hedge-funds\/portal|investors\/shareholders)(\/|$)/.test(loc)) errors.push(`sitemap.xml contains a private URL: ${loc}`);
  }
}

if (fs.existsSync(llmsPath)) {
  const llms = fs.readFileSync(llmsPath, 'utf8');
  for (const route of getLlmsRoutes()) {
    const url = route.path === '/' ? 'https://tradingbible.app/' : `https://tradingbible.app${route.path}`;
    if (!llms.includes(url)) errors.push(`llms.txt missing ${url}`);
  }
  if (/\/(admin|staff|student|hedge-funds\/portal|investors\/shareholders)(\/|$)/.test(llms)) errors.push('llms.txt contains a private URL');
}

if (fs.existsSync(marketsPath)) {
  try {
    const atlas = JSON.parse(fs.readFileSync(marketsPath, 'utf8'));
    if (!Array.isArray(atlas.groups) || atlas.groups.length !== 5) errors.push('markets.json must contain five traded market groups');
    if (!Array.isArray(atlas.referenceCoverage) || atlas.referenceCoverage.length < 2) errors.push('markets.json reference coverage is incomplete');
    if (!Array.isArray(atlas.nonClaims) || atlas.nonClaims.length < 4) errors.push('markets.json non-claims are incomplete');
  } catch (error) {
    errors.push(`markets.json is not valid JSON: ${error.message}`);
  }
}

if (errors.length) {
  console.error(`Public route verification failed (${errors.length}):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Public routes OK: ${PUBLIC_ROUTES.length} routes, ${getSitemapRoutes().length} sitemap URLs, ${getLlmsRoutes().length} llms entries, ${RESEARCH_NOTES.length} research notes.`);
