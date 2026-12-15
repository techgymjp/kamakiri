// ストア用の場面を撮影する（1920×1080、タッチ操作の画面）
// 使い方: node scripts/store/capture.js <出力先> <ゲームの言語（ja, en, es …）> [場面]
//   事前に、リポジトリを http://localhost:8123 で配信し（python3 -m http.server 8123）、
//   Noto フォントを http://localhost:8125 で配信しておく（node scripts/store/fontserver.js <@fontsource を入れたフォルダ> 8125）
const { chromium } = require('playwright');
const injectFonts = require('./fontinject.js');
const out = process.argv[2], lang = process.argv[3], only = process.argv[4];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 2, hasTouch: true, isMobile: false });
  await ctx.addInitScript(l => { try { localStorage.setItem('kamakiri.lang', l); localStorage.setItem('kamakiri.best', '3'); } catch (e) {} }, lang);
  const errs = [];
  const fresh = async () => {
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8123/index.html');
    await injectFonts(p);
    await p.waitForFunction(() => window.__kamakiri && window.__kamakiri.soundLoad.ready, null, { timeout: 90000 });
    await p.addStyleTag({ content: '#sys,#playStoreLink{display:none!important}' }); // Web 版だけのリンクはアプリにないので写さない
    return p;
  };
  const waitFor = (p, fn, arg) => p.waitForFunction(fn, arg, { timeout: 120000, polling: 5 });
  const settle = p => p.waitForTimeout(2500);
  const shot = (p, name) => p.screenshot({ path: `${out}/${lang}_${name}.png` });
  const want = n => !only || only === n;

  // 1. 必殺技のカットイン
  if (want('special')) {
    const p = await fresh();
    await p.evaluate(() => { const k = window.__kamakiri; k.startStage(2); k.game.phaseT = 300; });
    await p.waitForTimeout(1500);
    await p.evaluate(() => { const k = window.__kamakiri; k.game.ctrls[1].update = () => ({}); const [a, c] = k.fighters; a.en = 100; a.x = -1.4; c.x = 1.2; c.hp = 70; a.hp = 82;
      k.game.ctrls[0] = { update: () => ({ special: true }), consume() {} }; });
    await waitFor(p, () => { const g = window.__kamakiri.game; if (g.cine > 0 && g.cine <= 22) { g.paused = true; return true; } return false; });
    await settle(p); await shot(p, '1_special'); await p.close();
  }
  // 2. 迫力の攻防（大鎌斬りが当たる瞬間）
  if (want('fight')) {
    const p = await fresh();
    await p.evaluate(() => { const k = window.__kamakiri; k.startStage(2); k.game.phaseT = 300; });
    await p.waitForTimeout(1200);
    await p.evaluate(() => { const k = window.__kamakiri; const [a, c] = k.fighters; a.x = -0.6; c.x = 1.1; a.hp = 64; c.hp = 58; k.game.wins = [1, 0]; a.en = 40;
      k.game.ctrls[1].update = () => ({}); k.game.ctrls[0] = { update: () => ({ heavy: true }), consume() {} }; });
    await waitFor(p, () => { const k = window.__kamakiri, c = k.fighters[1]; if (c.state === 'hit' && c.flash >= 7) { k.game.paused = true; return true; } return false; });
    await settle(p); await shot(p, '2_fight'); await p.close();
  }
  // 3. 勝利の威嚇ポーズ（K.O. 後）
  if (want('win')) {
    const p = await fresh();
    await p.evaluate(() => { const k = window.__kamakiri; k.startStage(4); k.game.phaseT = 300; });
    await p.waitForTimeout(1200);
    await p.evaluate(() => { const k = window.__kamakiri; const [a, c] = k.fighters; a.x = 0; c.x = 1.5; c.hp = 0.1; a.hp = 57;
      k.game.ctrls[1].update = () => ({}); k.game.ctrls[0] = { update: () => ({ heavy: true }), consume() {} }; });
    await waitFor(p, () => { const g = window.__kamakiri.game; if (g.phase === 'ko' && g.phaseT >= 125) { g.paused = true; return true; } return false; });
    await settle(p); await shot(p, '3_win'); await p.close();
  }
  // 4. ボス登場（威嚇ポーズを正面から）
  if (want('boss')) {
    const p = await fresh();
    await p.evaluate(() => {
      const k = window.__kamakiri; k.startStage(5);
      const [a, c] = k.fighters;
      k.game.ctrls[1].update = () => ({}); k.game.ctrls[0] = { update: () => ({}), consume() {} };
      for (let i = 0; i < 200; i++) { a.x = -7; c.x = 0.5; c.face = -1; c.state = 'win'; k.step(); }
      k.game.phase = 'intro'; k.game.phaseT = 45; k.game.paused = true;
      k.game.msg = 'FINAL STAGE';
      const cam = k.camera, P = cam.position;
      P.set(-2.6, 1.9, 4.6); cam.lookAt(0.2, 1.75, 0);
      P.set = () => P; cam.lookAt = () => {};
    });
    await p.evaluate(() => { const k = window.__kamakiri, sp = k.ROSTER_[5]; k.game.sub = k.T('vs', { name: k.nm(sp), desc: k.dsc(sp) }); k.game.msg = k.T('finalStage'); });
    await settle(p); await shot(p, '4_boss'); await p.close();
  }
  // 5. ハナカマキリとの対戦
  if (want('orchid')) {
    const p = await fresh();
    await p.evaluate(() => { const k = window.__kamakiri; k.startStage(3); k.game.phaseT = 300; });
    await p.waitForTimeout(1200);
    await p.evaluate(() => { const k = window.__kamakiri; const [a, c] = k.fighters; a.x = -1.8; c.x = 1.0; a.hp = 88; c.hp = 52; a.en = 70; c.en = 30;
      k.game.ctrls[0] = { update: () => ({}), consume() {} }; k.game.ctrls[1] = { update: () => ({ light: true }), consume() {} }; });
    await waitFor(p, () => { const k = window.__kamakiri, c = k.fighters[1]; if (c.state === 'attack' && c.mt >= c.move.startup) { k.game.paused = true; return true; } return false; });
    await settle(p); await shot(p, '5_orchid'); await p.close();
  }
  // 6. タイトル画面
  if (want('title')) {
    const p = await fresh();
    await p.waitForTimeout(3000); await shot(p, '6_title'); await p.close();
  }
  console.log(lang, 'ERR', errs.join(' | '));
  await b.close();
})();
