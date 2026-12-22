// node tools/test/through.cjs   the whole game in one go: Start, five scenes with test players, Not yet, Approve, end card, and back to the menu
const { open } = require('./lib.cjs'), { BOT } = require('./scene.cjs'), wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { b, g, er, snap } = await open('hold', 1280, 720); await g.evaluate(B => { window.BOTS = Object.fromEntries(Object.entries(B).map(([k, v]) => [k, eval(v)])); }, BOT); await wait(1000); await g.click('#start'); let was = '', asked = 0, mem = [], t0 = Date.now(); const log = [];
  process.on('exit', () => console.log('path', log.join('  ')));
  for (let k = 0; k < 6000 && Date.now() - t0 < 110000; k++) {
    const s = await g.evaluate(() => { const l = GAME.lv.id, m = GAME.mode; GAME.bot = f => BOTS[GAME.lv.id](f); if (m === 'hold' || m === 'wait' || GAME.lv.cutting) { GAME.frame(1 / 60); return { l, m, h: 1 }; } for (let i = 0; i < 24 && GAME.mode === m && GAME.lv.id === l && !GAME.lv.cutting; i++) GAME.frame(1 / 30); return { l, m: GAME.mode, t: +GAME.run.time.toFixed(1), hits: GAME.run.hits, tries: GAME.run.tries }; });
    if (s.l + s.m !== was) { was = s.l + s.m; log.push(s.l + ':' + s.m + '@' + ((Date.now() - t0) / 1000).toFixed(0)); } if (s.h) await wait(50); if (s.m === 'lose') { await wait(300); await g.evaluate(() => document.getElementById('again').click()); await wait(400); }
    if (s.m === 'ask') { await wait(500); const c = await g.evaluate(() => GAME.lv.wait > 0); if (!c) { await g.click(asked++ ? '#ok' : '#notyet'); await wait(80); } } if (s.m === 'won') break;
  }
  await g.evaluate(() => { for (let i = 0; i < 90; i++) GAME.frame(1 / 30); }); await wait(1000); await snap('through_end'); console.log(log.join('  ')); console.log('asked', asked, 'stats', await g.evaluate(() => document.getElementById('stats').innerText.replace(/\n/g, ' ')), 'gpu', JSON.stringify(await g.evaluate(() => GAME.R.info.memory)));
  await g.click('#tot2'); await wait(500); await g.evaluate(() => { for (let i = 0; i < 30; i++) GAME.frame(1 / 30); }); await wait(800); await snap('through_menu'); console.log('menu', await g.evaluate(() => GAME.mode + ' ' + GAME.lv.id + ' aide ' + GAME.hero.o.visible + ' ' + GAME.hero.o.scale.x + ' giant ' + GAME.back.root.visible)); await g.click('#go-space'); await wait(900); console.log('from the menu', await g.evaluate(() => GAME.mode + ' ' + GAME.lv.id)); console.log('errors', er.length ? er.slice(0, 6) : 'none'); await b.close();
})().catch(e => { console.log('FAILED', e.stack); process.exit(1); });
