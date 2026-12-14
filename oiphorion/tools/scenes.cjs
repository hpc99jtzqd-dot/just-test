// 장면 차례 찍기: 하루 화면을 연 뒤 지정한 장면을 차례로 눌러 가며 찍고 렌더 시간을 잰다.
// node tools/scenes.cjs [이름] [너비] [높이] [장면들] [반복] [시각] [기록]
// 예) node tools/scenes.cjs hero 390 844 week 1 2026-11-02T10:00 lose2
//   장면들: 쉼표로 잇는다. week(한 주) read(두루마리) desk quarry esc hide(풍경만) 장소id
//           only = 하루 화면만, nogl = WebGL 끄기
//   기록:   keep | lose2 | lose3 | blank(가짜 Claude 없이)
// 출력 줄: 이름 회차 장면 경과ms 첫렌더ms 렌더ms 캔버스폭 캔버스높이 문서폭 시각 sceneMode
// 그림은 첫 회차만 $SHOT_DIR(기본: 임시 폴더)/<이름>-<장면>.png. 폭 900 미만은 전체 페이지.
// 이름이 before로 시작하면 $BEFORE_DIR(기본 /tmp/oip-before)/index.html을 연다(수정 전 비교).
const path = require('path'), os = require('os');
const dir = path.resolve(__dirname, '..');
const { chromium } = require('playwright');
const { createFakeClaude, fixedTime } = require('./fake-claude');
const outDir = process.env.SHOT_DIR || os.tmpdir();
const beforeDir = process.env.BEFORE_DIR || '/tmp/oip-before';

(async () => {
  const [tag = 'test', width = '1280', height = '800', modes = 'week', num = 1, at = '2026-11-05T10:00', fix = 'keep'] = process.argv.slice(2);
  for (let i = 0; i < num; i++) {
    const b = await chromium.launch({ args: modes.includes('nogl') ? ['--disable-webgl']
      : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    try {
      const p = await b.newPage({ viewport: { width: +width, height: +height }, timezoneId: 'Asia/Seoul', reducedMotion: 'reduce' });
      p.on('pageerror', e => console.log('ERROR', e.message));
      p.on('console', m => { if (['warning', 'error'].includes(m.type()) && !m.text().includes('GPU stall')) console.log(m.text().slice(0, 500)); });
      await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
      if (fix !== 'blank') await createFakeClaude({ fixture: fix }).install(p);
      await p.clock.setFixedTime(fixedTime(at));
      const page = tag.startsWith('before') ? path.join(beforeDir, 'index.html') : path.join(dir, 'dist', 'index.html');
      await p.goto('file://' + page + (process.env.SHOT_QUERY || ''), { waitUntil: 'commit', timeout: 120000 });
      async function shot(s) {
        await p.waitForFunction(() => window.__journeyReady && !document.querySelector('.painting'), null, { timeout: 80000 });
        const res = await p.evaluate(() => {
          if (gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
          return [Math.round(performance.now()), Math.round(window.__firstRenderMs || 0), Math.round(window.__renderMs || 0),
            cv.width, cv.height, document.body.scrollWidth, sceneMode];
        });
        res.splice(6, 0, at);
        console.log(tag, i, s, ...res);
        if (!i) await p.screenshot({ path: path.join(outDir, tag + '-' + s + '.png'), fullPage: width < 900, timeout: 90000 });
      }
      await shot('day');
      for (const s of modes.split(',')) {
        if (s === 'nogl' || s === 'only') continue;
        if (s === 'week') await p.click('#wkWeek');
        else if (s === 'read') await p.click('#enter');
        else if (s === 'desk') await p.click('#iDesk button');
        else if (s === 'quarry') await p.click('#cutStrip button');
        else if (s === 'esc') await p.keyboard.press('Escape');
        else if (s === 'hide') await p.click('#vista');
        else await p.click('.node[data-id="' + s + '"]');
        await p.waitForTimeout(270);
        if (s !== 'esc') await shot(s);
      }
    } finally { await b.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
