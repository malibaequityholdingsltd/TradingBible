const { chromium } = require('playwright');
const fs = require('fs');
const BASE = 'http://127.0.0.1:3000';

async function contextFor(browser, { width = 1440, height = 980, theme = 'light' } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
  await context.addInitScript(({ theme }) => {
    localStorage.setItem('tb-theme', theme);
    localStorage.setItem('tb:tour-dismissed', '1');
  }, { theme });
  return context;
}

async function sidebar(page, name) {
  await page.locator('.fp-rail .fp-nav-link').filter({ hasText: name }).first().click();
  await page.waitForTimeout(250);
}

async function submitModal(page, label) {
  await page.locator('.fp-modal').getByRole('button', { name: label, exact: true }).click();
  await page.waitForTimeout(350);
}

async function downloadFor(page, name) {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 6000 }),
    page.getByRole('button', { name, exact: true }).first().click(),
  ]);
  return download.suggestedFilename();
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const errors = [];
  const result = {};
  const context = await contextFor(browser);
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push({ where: 'desktop', error: String(e).slice(0, 300) }));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push({ where: 'desktop', error: msg.text().slice(0, 300) }); });

  await page.goto(`${BASE}/hedge-funds/portal/overview`, { waitUntil: 'networkidle' });

  // Add an investor, then reach the register through SPA navigation.
  await page.getByRole('button', { name: 'Add investor', exact: true }).first().click();
  await page.locator('.fp-modal').getByLabel('Investor name').fill('Demo Harbor Partners');
  await page.locator('.fp-modal').getByLabel('Commitment ($M)').fill('12.5');
  await page.locator('.fp-modal').getByLabel('Email').fill('demo@harbor.example');
  await submitModal(page, 'Add investor');
  result.investorToast = await page.locator('.fp-toast').innerText().catch(() => '');
  await sidebar(page, 'Investors');
  result.investorAdded = await page.getByText('Demo Harbor Partners').count();

  // Add a position.
  await sidebar(page, 'Portfolio');
  await page.getByRole('button', { name: 'Add position', exact: true }).click();
  await page.locator('.fp-modal').getByLabel('Symbol').fill('DEMO');
  await page.locator('.fp-modal').getByLabel('Instrument name').fill('Demo instrument');
  await page.locator('.fp-modal').getByLabel('Quantity').fill('10');
  await page.locator('.fp-modal').getByLabel('Entry price').fill('100');
  await page.locator('.fp-modal').getByLabel('Last price').fill('110');
  await page.locator('.fp-modal').getByLabel('NAV weight (%)').fill('1');
  await submitModal(page, 'Add position');
  result.positionAdded = await page.getByText('DEMO', { exact: true }).count();

  // Add a capital call.
  await sidebar(page, 'Capital');
  await page.getByRole('button', { name: 'Create capital call', exact: true }).click();
  await page.locator('.fp-modal').getByLabel('Purpose').fill('Demo call');
  await page.locator('.fp-modal').getByLabel('Amount ($M)').fill('3');
  await page.locator('.fp-modal').getByLabel('Due date').fill('31 Jan 2027');
  await page.locator('.fp-modal').getByLabel('Status').selectOption('Open');
  await submitModal(page, 'Create call');
  result.capitalCallAdded = await page.getByText('Demo call', { exact: true }).count();

  // Add a research note.
  await sidebar(page, 'Research');
  await page.getByRole('button', { name: 'Add note', exact: true }).click();
  await page.locator('.fp-modal').getByLabel('Title').fill('Demo macro note');
  await page.locator('.fp-modal').getByLabel('Linked position').fill('ES');
  await page.locator('.fp-modal').getByLabel('Summary').fill('Demo summary for the proposed fund.');
  await submitModal(page, 'Add note');
  result.researchAdded = await page.getByText('Demo macro note', { exact: true }).count();

  // Add a document row.
  await sidebar(page, 'Documents');
  await page.getByRole('button', { name: 'Add document', exact: true }).click();
  await page.locator('.fp-modal').getByLabel('Document name').fill('Demo side letter');
  await submitModal(page, 'Add document');
  result.documentAdded = await page.getByText('Demo side letter', { exact: true }).count();

  // Use the report builder, not just the modal.
  await sidebar(page, 'Reports');
  await page.getByLabel('Report type').selectOption('Risk report');
  await page.getByLabel('Period').selectOption('Q4 2026');
  await page.getByLabel('Cover note').fill('Demo cover note for the risk pack.');
  await page.getByRole('button', { name: 'Create draft', exact: true }).first().click();
  await page.waitForTimeout(350);
  result.reportBuilderToast = await page.locator('.fp-toast').innerText().catch(() => '');
  result.reportBuilderAdded = await page.getByText('Risk report', { exact: true }).count();
  result.reportNoteTitle = await page.getByText('Risk report', { exact: true }).first().getAttribute('title').catch(() => '');

  // Add a demo seat.
  await sidebar(page, 'Team');
  await page.getByRole('button', { name: 'Invite member', exact: true }).click();
  await page.locator('.fp-modal').getByLabel('Full name').fill('Demo Operator');
  await page.locator('.fp-modal').getByLabel('Role').fill('Operations');
  await page.locator('.fp-modal').getByLabel('Email').fill('operator@example.com');
  await submitModal(page, 'Add demo seat');
  result.teamAdded = await page.getByText('Demo Operator', { exact: true }).count();

  // Compliance actions + review scroll.
  await sidebar(page, 'Compliance');
  await page.getByRole('button', { name: 'Mark complete', exact: true }).first().click();
  await page.waitForTimeout(300);
  result.complianceToast = await page.locator('.fp-toast').innerText().catch(() => '');
  await page.getByRole('button', { name: 'Approve', exact: true }).first().click();
  await page.waitForTimeout(300);
  result.preclearanceToast = await page.locator('.fp-toast').innerText().catch(() => '');
  await page.getByRole('button', { name: 'Open review', exact: true }).click();
  await page.waitForTimeout(500);
  result.reviewHighlight = await page.locator('.fp-panel-highlight').count();
  result.reviewScrolled = await page.evaluate(() => window.scrollY > 100);

  // Operations reconciliation.
  await sidebar(page, 'Operations');
  await page.getByRole('button', { name: 'Run reconciliation', exact: true }).click();
  await page.waitForTimeout(300);
  result.reconToast = await page.locator('.fp-toast').innerText().catch(() => '');
  result.reconciledRows = await page.getByText('Demo reconciled', { exact: true }).count();

  // Settings save + reset.
  await sidebar(page, 'Settings');
  await page.locator('.fp-switch').first().click();
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await page.waitForTimeout(300);
  result.settingsToast = await page.locator('.fp-toast').innerText().catch(() => '');
  await page.getByRole('button', { name: 'Reset demo', exact: true }).click();
  await page.waitForTimeout(300);
  result.resetToast = await page.locator('.fp-toast').innerText().catch(() => '');

  // Download checks.
  result.downloads = {};
  const downloadChecks = [
    ['Overview', 'Export snapshot'],
    ['Portfolio', 'Export positions'],
    ['Risk', 'Export risk pack'],
    ['Investors', 'Export register'],
    ['Capital', 'Export ledger'],
    ['Research', 'Export notes'],
    ['Compliance', 'Export calendar'],
    ['Documents', 'Export index'],
    ['Reports', 'Export index'],
    ['Operations', 'Export ops pack'],
    ['Team', 'Export access list'],
    ['Settings', 'Export workspace'],
  ];
  for (const [section, button] of downloadChecks) {
    await sidebar(page, section);
    try {
      result.downloads[section] = await downloadFor(page, button);
    } catch (error) {
      result.downloads[section] = `ERROR: ${String(error).slice(0, 120)}`;
    }
  }

  // Search jumps to a section.
  await page.getByLabel('Search the fund workspace').fill('risk');
  await page.waitForTimeout(200);
  await page.locator('.fp-search-result').first().click();
  await page.waitForTimeout(350);
  result.searchPath = new URL(page.url()).pathname;

  // Theme toggle.
  const themeButton = page.locator('.fp-topbar-actions').getByRole('button').first();
  await themeButton.click();
  await page.waitForTimeout(250);
  result.themeAfterToggle = await page.evaluate(() => document.documentElement.className);
  await themeButton.click();
  await page.waitForTimeout(250);
  result.themeAfterToggleBack = await page.evaluate(() => document.documentElement.className);

  result.errors = errors.slice(0, 30);
  fs.writeFileSync('.tmp/fund-portal-full-test.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  await context.close();

  // Mobile smoke: drawer, theme row, modal, and dock.
  const mobile = await contextFor(browser, { width: 390, height: 844, theme: 'light' });
  const mp = await mobile.newPage();
  mp.on('pageerror', (e) => errors.push({ where: 'mobile', error: String(e).slice(0, 300) }));
  await mp.goto(`${BASE}/hedge-funds/portal/overview`, { waitUntil: 'networkidle' });
  await mp.getByRole('button', { name: 'More' }).click();
  await mp.waitForTimeout(200);
  const mobileResult = {
    drawer: await mp.locator('.fp-drawer').isVisible().catch(() => false),
    themeRow: await mp.locator('.fp-drawer-theme').isVisible().catch(() => false),
  };
  await mp.locator('.fp-drawer-theme').getByRole('button').click();
  await mp.waitForTimeout(250);
  mobileResult.themeAfter = await mp.evaluate(() => document.documentElement.className);
  await mp.getByRole('button', { name: 'Close navigation' }).click();
  await mp.waitForTimeout(200);
  await mp.getByRole('button', { name: 'Add investor', exact: true }).first().click();
  mobileResult.modal = await mp.locator('.fp-modal').isVisible().catch(() => false);
  await mp.locator('.fp-modal').getByLabel('Investor name').fill('Mobile Demo LP');
  await mp.locator('.fp-modal').getByLabel('Commitment ($M)').fill('4');
  await mp.locator('.fp-modal').getByLabel('Email').fill('mobile@example.com');
  await mp.locator('.fp-modal').getByRole('button', { name: 'Add investor', exact: true }).click();
  await mp.waitForTimeout(300);
  mobileResult.toast = await mp.locator('.fp-toast').innerText().catch(() => '');
  mobileResult.overflow = await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  mobileResult.errors = errors.filter((e) => e.where === 'mobile');
  result.mobile = mobileResult;
  fs.writeFileSync('.tmp/fund-portal-full-test.json', JSON.stringify(result, null, 2));
  console.log('MOBILE', JSON.stringify(mobileResult, null, 2));
  await mobile.close();
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
