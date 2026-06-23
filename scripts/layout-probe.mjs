import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });

const data = await page.evaluate(() => {
  const panel = document.querySelector('.world-panel');
  const bg = document.querySelector('.world-panel__bg');
  const img = document.querySelector('.world-panel__bg-img');
  const cs = (el) => (el ? getComputedStyle(el) : null);

  return {
    runId: 'post-fix',
    panel: panel?.getBoundingClientRect(),
    bg: bg?.getBoundingClientRect(),
    img: img?.getBoundingClientRect(),
    bgPosition: bg ? cs(bg).position : null,
    imgNatural: img
      ? { w: img.naturalWidth, h: img.naturalHeight }
      : null,
    sigilText: document.querySelector('.oracle-slots-panel__sigil')?.textContent,
    svgCount: document.querySelectorAll('svg.villager-panel__avatar').length,
    oraclePortraitH: document
      .querySelector('.oracle-panel__portrait')
      ?.getBoundingClientRect().height,
    oraclePanelH: document
      .querySelector('.oracle-panel')
      ?.getBoundingClientRect().height,
  };
});

console.log(JSON.stringify(data, null, 2));
await browser.close();
