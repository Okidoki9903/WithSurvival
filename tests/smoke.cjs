// Boots the game and lets an autopilot walk the core loop:
// chop, sell wood for cash, unlock the camp, light the brazier, raise a wall, kill beasts.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const URL = process.argv[2] || process.env.GAME_URL || 'http://localhost:8765/';
const OUT = path.join(__dirname, '..', 'test-artifacts');

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: 390, height: 760 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${URL}${URL.includes('?') ? '&' : '?'}fresh&q=low&autostart`);
  await page.waitForFunction(() => window.__ws && window.__ws.game && window.__ws.game.started, null, { timeout: 30000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, 'smoke-start.png'), timeout: 60000 });

  await page.evaluate(() => {
    const g = window.__ws.game;
    const orig = g.update.bind(g);
    g.update = () => {
      for (let k = 0; k < 8; k++) {
        const at = g.guideAt;
        let stick = { x: 0, z: 0 };
        if (at) {
          const dx = at.x - g.player.x;
          const dz = at.z - g.player.z;
          const d = Math.hypot(dx, dz);
          if (d > 1.05) stick = g.worldToStick(dx / d, dz / d);
        }
        orig(1 / 30, stick);
      }
    };
  });

  const want = (s) => s.stats.chopped >= 6
    && s.stats.sold >= 6
    && s.done.includes('expand1')
    && s.done.includes('brazier')
    && s.done.includes('fence1')
    && s.stats.kills >= 2
    && s.chapter >= 2
    && s.journal >= 3;

  let st = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 180000) {
    await page.waitForTimeout(2000);
    st = await page.evaluate(() => window.__ws.game.snapshot());
    if (want(st)) break;
  }
  await page.screenshot({ path: path.join(OUT, 'smoke-end.png'), timeout: 60000 });

  const desktop = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const desktopErrors = [];
  desktop.on('pageerror', (e) => desktopErrors.push(e.message));
  await desktop.goto(`${URL}${URL.includes('?') ? '&' : '?'}fresh&q=low&autostart`);
  await desktop.waitForFunction(() => window.__ws && window.__ws.game.started, null, { timeout: 30000 });
  await desktop.waitForTimeout(600);
  await desktop.screenshot({ path: path.join(OUT, 'smoke-desktop.png'), timeout: 60000 });
  await desktop.close();
  await browser.close();

  console.log(JSON.stringify(st));
  if (errors.length || desktopErrors.length) {
    console.error('Page errors:\n' + errors.concat(desktopErrors).join('\n'));
    process.exit(1);
  }
  if (!st || !want(st)) {
    console.error('Core loop did not progress far enough');
    process.exit(1);
  }
  console.log('OK');
})();
