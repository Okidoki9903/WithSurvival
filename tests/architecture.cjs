// Walks the real loop long enough to chop and sell, then buys every pad and
// checks the camp stays open. Afterwards the crank is turned through a pack of beasts.
const { chromium } = require('playwright');

const URL = process.argv[2] || process.env.GAME_URL || 'http://localhost:8765/';

(async () => {
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: 390, height: 760 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${URL}${URL.includes('?') ? '&' : '?'}fresh&q=low&autostart`);
  page.setDefaultTimeout(120000);
  await page.waitForFunction(() => window.__ws && window.__ws.game.started, null, { timeout: 30000 });

  const report = await page.evaluate(() => {
    const g = window.__ws.game;
    const orig = g.update.bind(g);
    g.update = () => {};
    const stepToward = (seconds) => {
      const frames = Math.round(seconds * 30);
      for (let i = 0; i < frames; i++) {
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
    stepToward(25);
    const early = g.snapshot();
    const problems = [];
    if (early.stats.chopped < 3) problems.push(`chop ${early.stats.chopped}`);
    if (early.stats.sold < 4 && early.resources.cash < 4) problems.push(`sell ${early.stats.sold}`);
    if (early.carry.wood + early.stats.sold + early.resources.wood < 3) problems.push('wood never moved');

    for (const id of window.__ws.PAD_ORDER) {
      g.completePad(id, true);
      for (let i = 0; i < 8; i++) orig(1 / 30, { x: 0, z: 0 });
      const bad = g.archReport();
      if (bad.length) problems.push(`${id}: ${JSON.stringify(bad)}`);
    }
    const built = g.snapshot();
    if (built.ballistas < 2) problems.push('ballistas');
    if (built.blades.length < 2) problems.push('blades');
    if (built.brick < 4) problems.push('brick');
    if (!built.lit || !built.combatOn) problems.push('camp flags');

    const killsBefore = g.stats.kills;
    g._spawn('wolf', 0.3, -6.15);
    g._spawn('wolf', -0.35, -6.3);
    g._spawn('bear', 0.8, -6.7);
    let maxSpin = 0;
    for (let i = 0; i < 150; i++) {
      const ang = i * 0.22;
      g.player.x = Math.cos(ang) * 1.02;
      g.player.z = -5.25 + Math.sin(ang) * 1.02;
      orig(1 / 30, { x: 0, z: 0 });
      if (g.blades[0]) maxSpin = Math.max(maxSpin, g.blades[0].spin);
    }
    if (maxSpin < 4) problems.push(`spin ${maxSpin.toFixed(2)}`);
    if (g.stats.kills < killsBefore + 2) problems.push(`blade kills ${g.stats.kills - killsBefore}`);

    g.debugConquer();
    const end = g.snapshot();
    if (!end.endless || end.chapter < 5) problems.push(`ending chapter ${end.chapter} endless ${end.endless}`);
    if (!end.beats.includes('ending') || !end.beats.includes('intro')) problems.push('story beats');
    if (end.journal < 4) problems.push(`journal ${end.journal}`);
    const bad = g.archReport();
    if (bad.length) problems.push(`final reach ${JSON.stringify(bad)}`);
    return { problems, early, end, maxSpin };
  });

  await browser.close();
  console.log(JSON.stringify({ early: report.early, end: report.end, maxSpin: report.maxSpin }));
  if (errors.length) {
    console.error('Page errors:\n' + errors.join('\n'));
    process.exit(1);
  }
  if (report.problems.length) {
    console.error('Architecture / loop problems:\n' + report.problems.join('\n'));
    process.exit(1);
  }
  console.log('OK');
})();
