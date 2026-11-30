const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto('http://localhost:3002/app/terminal?view=replay', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(5000);
  console.log(await page.evaluate(() => {
    const info = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return {
        tag: el.tagName,
        cls: String(el.className).slice(0, 100),
        rect: { x: r.x, y: r.y, w: r.width, h: r.height },
        width: s.width,
        padding: s.padding,
        transform: s.transform,
        filter: s.filter,
        perspective: s.perspective,
        contain: s.contain,
        position: s.position,
        overflow: s.overflow,
        zoom: s.zoom,
      };
    };
    const term = document.querySelector('.tb-pub-term');
    const ancestors = [];
    let el = term;
    for (let i = 0; i < 10 && el; i += 1, el = el.parentElement) ancestors.push(info(el));
    return {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      visual: { w: visualViewport.width, h: visualViewport.height, scale: visualViewport.scale },
      docClient: document.documentElement.clientWidth,
      docScroll: document.documentElement.scrollWidth,
      body: info(document.body),
      html: info(document.documentElement),
      term: info(term),
      ancestors,
    };
  }));
  await browser.close();
})();
