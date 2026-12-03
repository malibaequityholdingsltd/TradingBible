#!/usr/bin/env node

// Public-page audit: crawl the generated sitemap, then check title,
// description, canonical, heading outline, structured data, overflow and
// light-mode contrast. This is intentionally conservative; it fails on real
// regressions rather than printing a green summary for an empty page.
import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';
import { getSitemapRoutes } from '../apps/web/src/lib/publicRoutes.js';

const BASE_URL = (process.env.BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
const SITE_URL = 'https://tradingbible.app';
const THEMES = (process.env.AUDIT_THEMES || 'light,dark').split(',').map((item) => item.trim()).filter(Boolean);
const ONLY_PATHS = process.env.AUDIT_PATHS
  ? process.env.AUDIT_PATHS.split(',').map((item) => item.trim()).filter(Boolean)
  : null;
const REPORT_PATH = process.env.AUDIT_REPORT || path.join(process.cwd(), '.tmp', `public-audit-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
const DELAY_MS = Number(process.env.AUDIT_DELAY_MS || 250);
const RETRIES = Number(process.env.AUDIT_RETRIES || 2);

const routes = getSitemapRoutes().filter((route) => !ONLY_PATHS || ONLY_PATHS.includes(route.path));
const failures = [];
const consoleErrors = [];

function record(route, theme, message) {
  failures.push({ path: route.path, theme, message });
}

async function readPage(page) {
  return page.evaluate(() => {
    const parseColor = (value) => {
      const match = String(value || '').match(/rgba?\(([^)]+)\)/);
      if (!match) return null;
      const parts = match[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      if (parts.length < 3 || parts.some((part) => Number.isNaN(part))) return null;
      return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 };
    };
    const channel = (value) => {
      const normalized = value / 255;
      return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
    };
    const luminance = (color) => 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
    const contrast = (foreground, background) => {
      const first = luminance(foreground);
      const second = luminance(background);
      const light = Math.max(first, second);
      const dark = Math.min(first, second);
      return (light + 0.05) / (dark + 0.05);
    };
    const backgroundFor = (element) => {
      let node = element;
      while (node && node !== document.documentElement) {
        const style = getComputedStyle(node);
        if (style.backgroundImage && style.backgroundImage !== 'none') return null;
        const color = parseColor(style.backgroundColor);
        if (color && color.a >= 0.95) return color;
        node = node.parentElement;
      }
      const body = parseColor(getComputedStyle(document.body).backgroundColor);
      return body && body.a >= 0.95 ? body : { r: 255, g: 255, b: 255, a: 1 };
    };

    const h1 = [...document.querySelectorAll('h1')].map((el) => el.textContent.trim()).filter(Boolean);
    const h2 = [...document.querySelectorAll('h2')].map((el) => el.textContent.trim()).filter(Boolean);
    const canonical = document.querySelector('link[rel="canonical"]')?.href || null;
    const description = document.querySelector('meta[name="description"]')?.content || null;
    const jsonLd = [...document.querySelectorAll('script[type="application/ld+json"]')]
      .map((script) => {
        try { return JSON.parse(script.textContent); } catch (error) { return null; }
      })
      .filter(Boolean);
    const graph = jsonLd.flatMap((item) => item['@graph'] || [item]);
    const types = graph.map((item) => item['@type']).filter(Boolean);

    const contrastFailures = [];
    if (document.documentElement.classList.contains('light')) {
      const candidates = [...document.querySelectorAll('body *')].slice(0, 1600);
      for (const element of candidates) {
        if (contrastFailures.length >= 8) break;
        if (element.closest('[aria-hidden="true"]') || element.closest('svg')) continue;
        const ownText = [...element.childNodes]
          .filter((node) => node.nodeType === Node.TEXT_NODE)
          .map((node) => node.textContent)
          .join('')
          .trim();
        if (!ownText) continue;
        const style = getComputedStyle(element);
        if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.5) continue;
        const rect = element.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2) continue;
        const foreground = parseColor(style.color);
        const background = backgroundFor(element);
        if (!foreground || !background) continue;
        const size = parseFloat(style.fontSize) || 16;
        const weight = parseInt(style.fontWeight, 10) || 400;
        const large = size >= 24 || (size >= 18.66 && weight >= 700);
        const ratio = contrast(foreground, background);
        if (ratio < (large ? 3 : 4.5)) {
          contrastFailures.push({
            text: ownText.slice(0, 80),
            ratio: Number(ratio.toFixed(2)),
            foreground: style.color,
            background: `rgb(${background.r}, ${background.g}, ${background.b})`,
            tag: element.tagName.toLowerCase(),
            className: String(element.className || '').slice(0, 120),
          });
        }
      }
    }

    return {
      title: document.title,
      description,
      canonical,
      h1,
      h2,
      overflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
      types,
      contrastFailures,
      textLength: (document.body.innerText || '').trim().length,
    };
  });
}

function hasType(types, type) {
  return types.some((item) => item === type || (Array.isArray(item) && item.includes(type)));
}

async function auditRoute(page, route, theme) {
  const pageErrors = [];
  const onPageError = (error) => pageErrors.push(error.message);
  page.on('pageerror', onPageError);
  await page.setViewportSize({ width: 390, height: 844 });

  const url = `${BASE_URL}${route.path === '/' ? '/' : route.path}`;
  let response = null;
  let lastError = null;
  let data = null;
  for (let attempt = 0; attempt <= RETRIES; attempt += 1) {
    pageErrors.length = 0;
    try {
      response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
      lastError = null;
      if (!response) throw new Error('No response');
      await page.waitForSelector('h1', { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(400);
      data = await readPage(page);
      // A 200 response can still be an empty SPA shell if a route chunk or the
      // API health call failed. Retry the document before judging the page.
      const hydrated = data.textLength >= 180 && data.h1.length > 0 && data.canonical;
      if (hydrated || attempt === RETRIES) break;
      await page.waitForTimeout(1000 * (attempt + 1));
    } catch (error) {
      lastError = error;
      if (attempt < RETRIES) await page.waitForTimeout(1000 * (attempt + 1));
    }
  }
  if (!data) {
    record(route, theme, `Navigation failed after ${RETRIES + 1} attempt(s): ${lastError?.message || 'no response'}`);
    page.off('pageerror', onPageError);
    return;
  }

  if (!response || response.status() >= 400) {
    record(route, theme, `HTTP ${response ? response.status() : 'no response'}`);
  }
  const expectedPath = route.canonical || route.path;
  let canonicalPath = null;
  try { canonicalPath = data.canonical ? new URL(data.canonical).pathname : null; } catch (error) { canonicalPath = null; }

  if (!data.title || data.title.trim().length < 10) record(route, theme, 'Title is missing or too short');
  if (!data.description || data.description.trim().length < 30) record(route, theme, 'Meta description is missing or too short');
  if (data.h1.length !== 1) record(route, theme, `Expected one H1, found ${data.h1.length}`);
  if (data.h2.length < 1) record(route, theme, 'Expected at least one H2');
  if (data.overflow > 1) record(route, theme, `Horizontal overflow: ${data.overflow}px`);
  if (data.textLength < 180) record(route, theme, `Page body looks too thin: ${data.textLength} characters`);
  if (canonicalPath !== expectedPath) record(route, theme, `Canonical path ${canonicalPath || 'missing'} does not match ${expectedPath}`);
  if (!hasType(data.types, 'WebPage')) record(route, theme, 'Structured data is missing WebPage');
  if (route.path !== '/' && !hasType(data.types, 'BreadcrumbList')) record(route, theme, 'Structured data is missing BreadcrumbList');
  if (route.path === '/faq' && !hasType(data.types, 'FAQPage')) record(route, theme, 'Structured data is missing FAQPage');
  if (route.path === '/markets' && !hasType(data.types, 'Dataset')) record(route, theme, 'Structured data is missing Dataset');
  if (route.path.startsWith('/research/') && !hasType(data.types, 'Article')) record(route, theme, 'Structured data is missing Article');
  if (data.contrastFailures.length) record(route, theme, `Low-contrast text: ${JSON.stringify(data.contrastFailures)}`);
  if (pageErrors.length) record(route, theme, `Page errors: ${pageErrors.join(' | ')}`);

  const motion = await page.evaluate(() => {
    const infinite = [...document.querySelectorAll('*')].filter((element) => {
      const style = getComputedStyle(element);
      return style.animationName !== 'none' && style.animationDuration !== '0s' && style.animationIterationCount === 'infinite';
    });
    return {
      reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      infinite: infinite.slice(0, 5).map((element) => `${element.tagName.toLowerCase()}.${String(element.className || '').slice(0, 60)}`),
    };
  });
  if (!motion.reduced) record(route, theme, 'Reduced-motion preference was not applied');
  if (motion.infinite.length) record(route, theme, `Infinite animation still runs with reduced motion: ${motion.infinite.join(', ')}`);

  await page.keyboard.press('Tab');
  const focus = await page.evaluate(() => ({
    tag: document.activeElement?.tagName || null,
    text: (document.activeElement?.textContent || '').trim().slice(0, 60),
  }));
  if (!focus.tag || focus.tag === 'BODY') record(route, theme, 'Keyboard Tab did not reach an interactive element');

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(150);
  const desktopOverflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
  if (desktopOverflow > 1) record(route, theme, `Desktop horizontal overflow: ${desktopOverflow}px`);

  page.off('pageerror', onPageError);
}

function writeReport() {
  const report = {
    baseUrl: BASE_URL,
    generatedAt: new Date().toISOString(),
    routes: routes.length,
    themes: THEMES,
    failures,
    consoleErrors,
  };
  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
}

let browser;
try {
  browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
} catch (error) {
  browser = await chromium.launch({ headless: true });
}

let auditError = null;
try {
  for (const theme of THEMES) {
    // One context per theme keeps the browser cache warm across routes without
    // carrying page state or a failed document into the next route.
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      colorScheme: theme,
      reducedMotion: 'reduce',
    });
    await context.addInitScript((value) => {
      try { window.localStorage.setItem('tb-theme', value); } catch (error) { /* ignore */ }
    }, theme);
    for (const route of routes) {
      const page = await context.newPage();
      page.on('console', (message) => {
        if (message.type() === 'error') consoleErrors.push({ path: route.path, theme, message: message.text() });
      });
      try {
        await auditRoute(page, route, theme);
      } catch (error) {
        record(route, theme, `Audit error: ${error.message}`);
      } finally {
        await page.close().catch(() => {});
      }
      process.stdout.write('.');
      if (DELAY_MS > 0) await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
    }
    await context.close().catch(() => {});
    process.stdout.write(`\n${theme}: ${routes.length} routes checked\n`);
  }
} catch (error) {
  auditError = error;
} finally {
  await browser.close().catch(() => {});
  writeReport();
}

if (auditError) {
  console.error(`\nPublic audit stopped: ${auditError.message}`);
}
if (failures.length) {
  console.error(`\nPublic audit failed with ${failures.length} issue(s):`);
  for (const failure of failures.slice(0, 40)) {
    console.error(`- [${failure.theme}] ${failure.path}: ${failure.message}`);
  }
  if (failures.length > 40) console.error(`...and ${failures.length - 40} more in ${REPORT_PATH}`);
  process.exit(1);
}
if (auditError) process.exit(1);

console.log(`\nPublic audit passed: ${routes.length} routes × ${THEMES.length} theme(s). Report: ${REPORT_PATH}`);
if (consoleErrors.length) console.log(`Console errors recorded (not fatal): ${consoleErrors.length}. See report.`);
