import { chromium } from 'playwright';
import fs from 'node:fs/promises';
const OUT = '.tmp/tab-shots';
await fs.mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const scheme of ['light', 'dark']) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', colorScheme: scheme });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:3000/app/terminal?symbol=AAPL', { waitUntil: 'domcontentloaded' });
  await page.locator('.tb-focus-root').waitFor({ state: 'visible', timeout: 30000 });
  await page.waitForTimeout(1800);
  const tabs = page.locator('.tb-focus-workspaces button');
  const count = await tabs.count();
  for (let i = 0; i < count; i += 1) {
    await tabs.nth(i).click();
    await page.waitForTimeout(850);
    const label = (await tabs.nth(i).innerText()).trim().toLowerCase().replace(/\s+/g, '-');
    await page.screenshot({ path: `${OUT}/${scheme}-${i}-${label}.png` });
    const info = await page.evaluate(() => {
      const panel = document.querySelector('.tb-focus-panel');
      const stage = document.querySelector('.tb-focus-stage');
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      return {
        html: document.documentElement.className,
        panel: panel ? { w: panel.getBoundingClientRect().width, h: panel.getBoundingClientRect().height, sw: panel.scrollWidth, sh: panel.scrollHeight } : null,
        stage: stage ? { w: stage.getBoundingClientRect().width, h: stage.getBoundingClientRect().height } : null,
        overflow,
        textLen: panel ? panel.innerText.length : 0,
      };
    });
    console.log(scheme, label, JSON.stringify(info));
  }
  await context.close();
}
await browser.close();
