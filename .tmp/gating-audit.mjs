import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE = 'http://127.0.0.1:3000';
const OUT = path.join(process.cwd(), '.tmp', 'gating-audit');
await fs.mkdir(OUT, { recursive: true });

const gated = [
  '/markets/screener',
  '/markets/heatmaps',
  '/markets/calendars',
  '/markets/news',
  '/markets/portfolios',
  '/markets/yield-curves',
  '/markets/options',
  '/markets/macro',
  '/pine',
  '/mcp',
];
const publicPaths = ['/markets', '/data-sources'];

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const page = await context.newPage();
const consoleErrors = [];
page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });

const failures = [];
const results = [];

for (const route of gated) {
  await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded', timeout: 45_000 });
  await page.waitForTimeout(1_200);
  const finalPath = new URL(page.url()).pathname;
  const search = new URL(page.url()).search;
  const body = await page.locator('body').innerText();
  const hasLogin = /sign in|log in|email/i.test(body);
  const toolHeading = /MarketLab|Screener|Heatmaps|Calendar|News Flow|Portfolios|Yield Curves|Options|Macro Map|Pine Lab|MCP Server/i.test(body);
  const ok = finalPath === '/login' && search.includes('next=') && hasLogin && !toolHeading;
  if (!ok) failures.push(`${route}: final=${finalPath}${search} login=${hasLogin} toolHeading=${toolHeading}`);
  results.push({ route, final: `${finalPath}${search}`, hasLogin, toolHeading, ok });
}

for (const route of publicPaths) {
  await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded', timeout: 45_000 });
  await page.waitForTimeout(1_200);
  const finalPath = new URL(page.url()).pathname;
  const body = await page.locator('body').innerText();
  const ok = finalPath === route && body.length > 250;
  if (!ok) failures.push(`${route}: final=${finalPath} thin=${body.length}`);
  results.push({ route, final: finalPath, thin: body.length, ok });
}

async function inspectTerminal(width, height, label) {
  await page.setViewportSize({ width, height });
  await page.goto(`${BASE}/app/terminal?symbol=AAPL`, { waitUntil: 'domcontentloaded', timeout: 45_000 });
  await page.locator('.tb-focus-root').waitFor({ state: 'visible', timeout: 30_000 });
  await page.waitForTimeout(2_000);
  const tabs = page.locator('.tb-focus-workspaces button');
  const tabCount = await tabs.count();
  if (tabCount < 7) failures.push(`${label}: only ${tabCount} terminal tabs`);
  const tabResults = [];
  for (let i = 0; i < tabCount; i += 1) {
    const tab = tabs.nth(i);
    const tabLabel = (await tab.innerText()).trim();
    await tab.click();
    await page.waitForTimeout(900);
    const box = await page.locator('.tb-focus-panel').boundingBox().catch(() => null);
    const stage = await page.locator('.tb-focus-stage--panel').boundingBox().catch(() => null);
    const body = await page.locator('body').innerText();
    const exitLinks = await page.locator('.tb-focus-panel a, .tb-focus-panel button').evaluateAll((els) => els
      .map((el) => ({ text: (el.textContent || '').trim(), href: el.getAttribute('href') }))
      .filter((entry) => /full view|open full|exit|back to dashboard|terminal$/i.test(entry.text) || /^\/app\/terminal$/.test(entry.href || '')));
    const fill = box && box.width >= width - 4 && box.height >= Math.min(500, height - 100);
    const panelText = (await page.locator('.tb-focus-panel').innerText().catch(() => '')).slice(0, 90).replace(/\s+/g, ' ');
    tabResults.push({ tab: tabLabel, box, stage, fill, exits: exitLinks, panelText });
    if (tabLabel !== 'Chart' && tabLabel !== 'TV' && !fill) {
      failures.push(`${label}/${tabLabel}: panel not full-bleed box=${JSON.stringify(box)} stage=${JSON.stringify(stage)}`);
    }
    if (exitLinks.length) failures.push(`${label}/${tabLabel}: exit links ${JSON.stringify(exitLinks)}`);
    if (/Something went wrong|failed to render|Unhandled/i.test(body)) failures.push(`${label}/${tabLabel}: error text in body`);
  }
  await page.screenshot({ path: path.join(OUT, `terminal-${label}.png`), fullPage: false });
  return tabResults;
}

const desktopTabs = await inspectTerminal(1440, 900, 'desktop');
const phoneTabs = await inspectTerminal(390, 844, 'phone');

const report = { at: new Date().toISOString(), results, desktopTabs, phoneTabs, consoleErrors: [...new Set(consoleErrors)].slice(0, 30), failures };
await fs.writeFile(path.join(OUT, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ failures, resultCount: results.length, desktopTabs, phoneTabs, consoleErrors: report.consoleErrors }, null, 2));
await browser.close();
if (failures.length) process.exitCode = 1;
