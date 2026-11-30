const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  for (const [width, member] of [[390, false], [1024, true]]) {
    const context = await browser.newContext({ viewport: { width, height: 844 } });
    await context.addInitScript(({ member }) => {
      if (member) {
        localStorage.setItem('tb-theme', 'light');
        localStorage.setItem('tb:tour-dismissed', '1');
        localStorage.setItem('tb:admin-preview', '1');
      }
    }, { member });
    const page = await context.newPage();
    await page.goto('http://localhost:3002/app/terminal' + (member ? '' : '?view=replay'), { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(5000);
    console.log('\nWIDTH', width, 'member', member);
    console.log(await page.evaluate(() => {
      const info = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return {
          sel,
          rect: { x: r.x, y: r.y, w: r.width, h: r.height },
          display: s.display,
          position: s.position,
          overflow: s.overflow,
          flex: s.flex,
          width: s.width,
          minWidth: s.minWidth,
          maxWidth: s.maxWidth,
          padding: s.padding,
          gap: s.gap,
          grid: s.gridTemplateColumns,
        };
      };
      return {
        root: info('.tb-pub-term [data-tb-chart-root]'),
        main: info('.tb-pub-term main'),
        pubBody: info('.tb-pub-term > div'),
        pubHeader: info('.tb-pub-term__header'),
        chartRail: info('.tb-pub-term .tb-chart-rail'),
        chartInner: info('.tb-pub-term [data-tb-chart-root] > .relative'),
        chartCanvas: info('.tb-pub-term [data-tb-chart-root] canvas')?.rect,
        focusTop: info('.tb-focus-top'),
        focusLead: info('.tb-focus-top__lead'),
        focusWorkspaces: info('.tb-focus-workspaces'),
        focusControls: info('.tb-focus-top__controls'),
        focusQuote: info('.tb-focus-quote'),
        focusSide: info('.tb-focus-side'),
        bodyScroll: document.documentElement.scrollWidth,
        bodyClient: document.documentElement.clientWidth,
        chartRootChildren: [...document.querySelectorAll('.tb-pub-term [data-tb-chart-root] > *')].map((el) => {
          const r = el.getBoundingClientRect();
          return { tag: el.tagName, cls: String(el.className).slice(0, 80), w: r.width, h: r.height, x: r.x };
        }),
      };
    }));
    await context.close();
  }
  await browser.close();
})();
