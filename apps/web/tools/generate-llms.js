#!/usr/bin/env node

// Generate public crawl and reference files from the route manifest.
// The manifest is the source of truth; these files must not be hand-edited.
import fs from 'fs';
import path from 'path';
import { getLlmsRoutes, getSitemapRoutes, SITE_URL } from '../src/lib/publicRoutes.js';
import {
  ATLAS_NON_CLAIMS,
  MARKET_GROUPS,
  MARKETS_ATLAS_META,
  REFERENCE_COVERAGE,
} from '../src/lib/marketsAtlas.js';

const PUBLIC_DIR = path.join(process.cwd(), 'public');

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function writeFile(name, content) {
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  fs.writeFileSync(path.join(PUBLIC_DIR, name), content, 'utf8');
}

function generateSitemap() {
  const urls = getSitemapRoutes().map((route) => {
    const loc = route.path === '/' ? `${SITE_URL}/` : `${SITE_URL}${route.path}`;
    return [
      '  <url>',
      `    <loc>${escapeXml(loc)}</loc>`,
      `    <lastmod>${escapeXml(route.lastmod)}</lastmod>`,
      `    <changefreq>${escapeXml(route.changefreq)}</changefreq>`,
      `    <priority>${Number(route.priority).toFixed(1)}</priority>`,
      '  </url>',
    ].join('\n');
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function generateLlms() {
  const pages = getLlmsRoutes().map((route) => {
    const url = route.path === '/' ? `${SITE_URL}/` : `${SITE_URL}${route.path}`;
    return `- [${route.title}](${url}): ${route.description}`;
  }).join('\n');

  return [
    '# TradingBible public pages',
    '',
    '> TradingBible is a trading journal, charting terminal, risk book and Academy. Platform access is live; fund, card and financial-product surfaces are labelled proposed or unavailable until approvals exist.',
    '',
    '## Pages',
    pages,
    '',
  ].join('\n');
}

function generateMarketsJson() {
  return `${JSON.stringify({
    name: MARKETS_ATLAS_META.title,
    description: MARKETS_ATLAS_META.description,
    updated: MARKETS_ATLAS_META.updated,
    url: `${SITE_URL}/markets`,
    notice: MARKETS_ATLAS_META.notice,
    groups: MARKET_GROUPS,
    referenceCoverage: REFERENCE_COVERAGE,
    nonClaims: ATLAS_NON_CLAIMS,
  }, null, 2)}\n`;
}

writeFile('sitemap.xml', generateSitemap());
writeFile('llms.txt', generateLlms());
writeFile('markets.json', generateMarketsJson());

const sitemapCount = getSitemapRoutes().length;
const llmsCount = getLlmsRoutes().length;
console.log(`Public files generated: ${sitemapCount} sitemap URLs, ${llmsCount} llms entries, ${MARKET_GROUPS.length} market groups.`);
