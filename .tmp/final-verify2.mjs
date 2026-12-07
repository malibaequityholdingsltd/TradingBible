import { chromium } from 'playwright';
import fs from 'node:fs/promises';

const BASE = 'http://127.0.0.1:3000';
const OUT = '.tmp/gating-audit';
await fs.mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const report = [];

async function tabByText(page, text) {
  const tabs = page.locator('.tb-focus-workspaces button');
  const count = await tabs.count();
  for (let i = 0; i < count; i += 1) {
    if ((await tabs.nth(i).innerText()).trim().toLowerCase().includes(text.toLowerCase())) {
      await tabs.nth(i).click();
      return true;
    }
  }
  return false;
}

async function run(label, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const requests = [];
  page.on('response', (response) => {
    const url = response.url();
    if (/\/heatmap|\/economic-calendar/.test(url)) requests.push({ url, status: response.status() });
  });
  await page.goto(`${BASE}/app/terminal?symbol=AAPL`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.locator('.tb-focus-root').waitFor({ state: 'visible', timeout: 30000 });
  await page.waitForTimeout(1200);

  await tabByText(page, 'heatmap');
  let heatText = '';
  const heatStart = Date.now();
  for (let i = 0; i < 30; i += 1) {
    heatText = await page.locator('.tb-focus-panel').innerText().catch(() => '');
    if (heatText && !/Loading heatmap|Loading feed/i.test(heatText)) break;
    await page.waitForTimeout(1000);
  }
  const heatMs = Date.now() - heatStart;
  const heatInfo = await page.evaluate(() => {
    const panel = document.querySelector('.tb-focus-panel');
    return {
      w: panel?.getBoundingClientRect().width,
      h: panel?.getBoundingClientRect().height,
      overflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
      text: panel?.innerText?.slice(0, 700).replace(/\s+/g, ' '),
    };
  });
  await page.screenshot({ path: `${OUT}/heatmap-${label}-wait.png` });

  await tabByText(page, 'news');
  let newsText = '';
  const newsStart = Date.now();
  for (let i = 0; i < 20; i += 1) {
    newsText = await page.locator('.tb-focus-panel').innerText().catch(() => '');
    if (newsText && !/Loading the economic calendar|Loading .* headlines/i.test(newsText)) break;
    await page.waitForTimeout(1000);
  }
  const newsMs = Date.now() - newsStart;
  const newsInfo = await page.evaluate(() => {
    const panel = document.querySelector('.tb-focus-panel');
    return {
      w: panel?.getBoundingClientRect().width,
      h: panel?.getBoundingClientRect().height,
      overflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
      text: panel?.innerText?.slice(0, 900).replace(/\s+/g, ' '),
    };
  });
  await page.screenshot({ path: `${OUT}/news-${label}-wait.png` });

  report.push({ label, width, height, heatMs, newsMs, heatInfo, newsInfo, requests,
    heatLoading: /Loading heatmap|Loading feed/i.test(heatText),
    newsLoading: /Loading the economic calendar|Loading .* headlines/i.test(newsText) });
  await context.close();
}

await run('desktop', 1440, 900);
await run('phone', 390, 844);
await fs.writeFile(`${OUT}/final-verify2-report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
