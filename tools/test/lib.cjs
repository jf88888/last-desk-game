const p = require('puppeteer-core'), fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '../..');
exports.R = R; exports.open = async (query = 'hold', w = 1600, h = 900, extra = []) => {
  const b = await p.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', protocolTimeout: 90000, args: ['--use-angle=d3d11', '--enable-gpu', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', `--window-size=${w},${h}`, ...extra] }), g = await b.newPage(); await g.setViewport({ width: w, height: h }); const er = []; g.on('pageerror', e => er.push('PAGE ' + e.message)); g.on('console', m => ['error', 'warn'].includes(m.type()) && er.push(m.type() + ' ' + m.text().slice(0, 1500)));
  await g.goto((process.env.GAME_URL || 'file:///' + R.replace(/\\/g, '/') + '/play/the-last-desk.html') + '?' + query); try { await g.waitForFunction('window.GAME&&GAME.mode!=="load"', { timeout: 40000 }); } catch (e) { console.log('did not start', er, await g.evaluate(() => document.getElementById('load').textContent)); await b.close(); process.exit(1); }
  // the older samurai jobs: start the fight at once
  await g.evaluate(() => { GAME.begin = () => { if (GAME.lv.id !== 'samurai' || GAME.mode === 'title') GAME.go(1, true); GAME.lv.begin(true); GAME.ui.fade(false, 1); }; });
  const snap = async n => { fs.mkdirSync(R + '/.t', { recursive: true }); await g.screenshot({ path: R + '/.t/' + n + '.png' }); };
  // move the game on by s seconds in fixed steps, without waiting for the clock
  const run = (s, fps = 60) => g.evaluate((s, fps) => { for (let i = 0; i < s * fps; i++) GAME.frame(1 / fps); }, s, fps);
  return { b, g, er, snap, run };
};
