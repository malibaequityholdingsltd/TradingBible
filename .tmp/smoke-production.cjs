const { chromium } = require('playwright');
const BASE = 'https://tradingbible.app';
const results = [];

function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
}

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 980 } });
  const errors = [];
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });

  await page.goto(`${BASE}/hedge-funds`, { waitUntil: 'networkidle' });
  const publicHeading = (await page.locator('h1').first().innerText()).trim();
  record('public hedge-funds h1', /hedge fund/i.test(publicHeading), publicHeading.slice(0, 90));
  const portalCta = page.locator('a[href*="/hedge-funds/portal"]').first();
  record('public portal CTA visible', await portalCta.isVisible());
  const ctaHref = await portalCta.getAttribute('href');
  record('public portal CTA href', /\/hedge-funds\/portal\/overview/.test(ctaHref || ''), ctaHref || '');
  await page.screenshot({ path: '.tmp/prod-public-hedge-funds.png' });

  await page.goto(`${BASE}/hedge-funds/portal/overview`, { waitUntil: 'networkidle' });
  const portalHeading = (await page.locator('h1').first().innerText()).trim();
  record('portal overview h1', /fund|portfolio|overview/i.test(portalHeading), portalHeading.slice(0, 90));
  const kpiCount = await page.locator('[class*="fp-kpi"]').count();
  record('portal KPI cards rendered', kpiCount >= 4, `${kpiCount} elements`);
  const navLinks = await page.locator('a[href*="/hedge-funds/portal/"]').count();
  record('portal section nav rendered', navLinks >= 10, `${navLinks} links`);
  const disclaimer = await page.getByText(/proposed|illustrative|not an offer/i).count();
  record('proposed-fund disclaimer present', disclaimer > 0, `${disclaimer} matches`);
  await page.screenshot({ path: '.tmp/prod-portal-overview-new.png' });

  await page.goto(`${BASE}/fund-portal`, { waitUntil: 'networkidle' });
  record('legacy /fund-portal redirects to portal', /\/hedge-funds\/portal\/overview/.test(page.url()), page.url());

  await page.goto(`${BASE}/hedge-funds/portal/risk`, { waitUntil: 'networkidle' });
  record('portal risk deep link', /risk/.test(page.url()) && (await page.locator('h1').count()) > 0);

  const swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return 'unsupported';
    const reg = await navigator.serviceWorker.getRegistration();
    return reg ? 'registered' : 'none';
  });
  record('service worker registers', swReady === 'registered' || swReady === 'unsupported', swReady);

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mp = await mobile.newPage();
  await mp.goto(`${BASE}/hedge-funds/portal/overview`, { waitUntil: 'networkidle' });
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  record('portal mobile no horizontal overflow', overflow <= 1, `${overflow}px`);
  const dockVisible = await mp.locator('[class*="dock"], [class*="bottom"]').first().isVisible().catch(() => false);
  record('portal mobile dock visible', dockVisible);
  await mp.screenshot({ path: '.tmp/prod-portal-mobile.png' });
  await mobile.close();

  const realErrors = errors.filter((e) => !/favicon|manifest|Failed to load resource: the server responded with a status of 404/i.test(e));
  record('no runtime console errors', realErrors.length === 0, realErrors.slice(0, 3).join(' | '));

  await context.close();
  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
