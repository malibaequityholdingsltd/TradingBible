import { chromium } from 'playwright';
import fs from 'node:fs/promises';

const BASE = 'http://127.0.0.1:3000';
const OUT = '.tmp/gating-audit';
await fs.mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const report = { runs: [], errors: [] };

async function clickWorkspace(page, wanted) {
  const tabs = page.locator('.tb-focus-workspaces button');
  const count = await tabs.count();
  const labels = [];
  for (let i = 0; i < count; i += 1) labels.push((await tabs.nth(i).innerText()).trim());
  const index = labels.findIndex((label) => label.toLowerCase().includes(wanted.toLowerCase()));
  if (index < 0) throw new Error(`workspace tab not found: ${wanted}; have ${labels.join(', ')}`);
  await tabs.nth(index).click();
  return labels[index];
}

async function inspect(page) {
  return page.evaluate(() => {
    const panel = document.querySelector('.tb-focus-panel');
    const stage = document.querySelector('.tb-focus-stage');
    const text = panel?.innerText || '';
    return {
      panel: panel ? { w: panel.getBoundingClientRect().width, h: panel.getBoundingClientRect().height, sw: panel.scrollWidth, sh: panel.scrollHeight } : null,
      stage: stage ? { w: stage.getBoundingClientRect().width, h: stage.getBoundingClientRect().height } : null,
      overflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
      textLen: text.length,
      hasSpot: /spot/i.test(text),
      hasSource: /source|binance|yahoo|coingecko/i.test(text),
      hasDelayed: /delayed|reference/i.test(text),
      hasNoFeed: /no feed|unavailable/i.test(text),
      sample: text.slice(0, 500).replace(/\s+/g, ' '),
    };
  });
}

async function run(label, width, height, symbol = 'AAPL') {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });

  await page.goto(`${BASE}/app/terminal?symbol=${encodeURIComponent(symbol)}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.locator('.tb-focus-root').waitFor({ state: 'visible', timeout: 30000 });
  await page.waitForTimeout(1600);

  const heatTab = await clickWorkspace(page, 'heatmap');
  await page.waitForTimeout(10000);
  const heat = await inspect(page);
  await page.screenshot({ path: `${OUT}/heatmap-${label}-final2.png` });

  const newsTab = await clickWorkspace(page, 'news');
  await page.waitForTimeout(1800);
  const news = await inspect(page);
  const newsText = await page.locator('.tb-focus-panel').innerText().catch(() => '');
  await page.screenshot({ path: `${OUT}/news-${label}-final2.png` });

  report.runs.push({
    label, width, height, symbol, heatTab, newsTab, heat, news,
    newsExcerpt: newsText.slice(0, 1200).replace(/\s+/g, ' '),
    consoleErrors: consoleErrors.filter((e) => !/429|Too many requests/i.test(e)),
    rateLimited: consoleErrors.filter((e) => /429|Too many requests/i.test(e)).length,
  });
  report.errors.push(...consoleErrors.filter((e) => !/429|Too many requests/i.test(e)).map((e) => `${label}: ${e}`));
  await context.close();
}

await run('desktop', 1440, 900);
await run('phone', 390, 844);
await run('desktop-fake', 1440, 900, 'ZZZZZZ');

await fs.writeFile(`${OUT}/final-verify-report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
