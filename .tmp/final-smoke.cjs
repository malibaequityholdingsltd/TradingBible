const { chromium } = require('playwright');
const fs = require('fs');

const BASE = 'http://127.0.0.1:3000';

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const results = {};
  const errors = [];

  for (const theme of ['dark', 'light']) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 980 } });
    await context.addInitScript((nextTheme) => {
      localStorage.setItem('tb-theme', nextTheme);
      localStorage.setItem('tb:tour-dismissed', '1');
      localStorage.removeItem('tbc-fund-portal-v1:auditEvents');
      localStorage.removeItem('tbc-fund-portal-v1:lpRequests');
      localStorage.removeItem('tbc-fund-portal-v1:acknowledgedDocs');
      localStorage.removeItem('tbc-fund-portal-v1:buildGates');
    }, theme);
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(`${theme}: ${error.message}`));

    await page.goto(`${BASE}/hedge-funds/portal/lp`, { waitUntil: 'networkidle' });
    await page.getByRole('tab', { name: /Documents/i }).click();
    await page.waitForTimeout(250);
    const lp = await page.evaluate(() => ({
      navLinks: document.querySelectorAll('.fp-nav-link').length,
      hasNoDocument: [...document.querySelectorAll('.fp-list-meta')].some((el) => el.textContent.includes('No document')),
      h1: document.querySelectorAll('h1').length,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    }));
    await page.getByRole('button', { name: /New request/i }).first().click();
    await page.waitForTimeout(200);
    await page.locator('.fp-modal textarea').fill('Final smoke-test demo request.');
    await page.locator('.fp-modal button[type="submit"]').click();
    await page.waitForTimeout(300);
    const requestLogged = await page.evaluate(() => JSON.parse(localStorage.getItem('tbc-fund-portal-v1:lpRequests') || '[]').length);
    await page.goto(`${BASE}/hedge-funds/portal/audit`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    const audit = await page.evaluate(() => ({
      events: JSON.parse(localStorage.getItem('tbc-fund-portal-v1:auditEvents') || '[]').length,
      hasRequestEvent: JSON.parse(localStorage.getItem('tbc-fund-portal-v1:auditEvents') || '[]').some((event) => event.action.includes('investor request')),
    }));

    await page.goto(`${BASE}/methodology`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    const methodology = await page.evaluate(() => ({
      h1: [...document.querySelectorAll('h1')].map((el) => el.textContent.trim()),
      h2: document.querySelectorAll('h2').length,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    }));

    await page.goto(`${BASE}/financial`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    const financial = await page.evaluate(() => ({
      hasBoardDirection: document.body.textContent.includes('All markets, sequenced by licensing readiness'),
      hasNoLive: /No card programme is live|No market is live/i.test(document.body.textContent),
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    }));

    results[theme] = { lp, requestLogged, audit, methodology, financial };
    await context.close();
  }

  await browser.close();
  const html = fs.readFileSync('dist/apps/web/index.html', 'utf8');
  results.structuredData = html.includes('application/ld+json') && html.includes('"@type": "Organization"');
  results.errors = errors;
  console.log(JSON.stringify(results, null, 2));
})().catch((error) => { console.error(error); process.exit(1); });
