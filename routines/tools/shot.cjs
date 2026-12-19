// 루틴 페이지 캡처. 직접 부르지 말고 routines/tools/shot.sh로 부른다(브라우저는 한 번에 하나만 돈다).
// 사용: sh routines/tools/shot.sh <페이지.html> <출력 폴더> [390x844 1280x860 ...] [옵션]
//   --at=2026-12-20T22:40   페이지의 '지금'(한국 시간)을 고정한다
//   --seed=seed.json        열기 전에 localStorage를 채운다({키: 문자열 또는 객체})
//   --eval='자바스크립트'    캡처 직전에 페이지에서 실행한다(await 가능). 예: --eval="document.querySelector('#go').click()"
//   --tag=이름 --full(전체 길이) --wait=밀리초(기본 300)
// 페이지 오류·console.error·외부 요청이 있으면 알리고 종료 코드 1로 끝난다.
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const { chromium } = require(path.resolve(__dirname, '../../oiphorion/node_modules/playwright'));

const opt = {}, pos = [];
for (const a of process.argv.slice(2)) {
  if (a.startsWith('--')) { const i = a.indexOf('='); opt[i < 0 ? a.slice(2) : a.slice(2, i)] = i < 0 ? true : a.slice(i + 1); }
  else pos.push(a);
}
const [page, outDir, ...sizes] = pos;
if (!page || !outDir) {
  console.error('사용: sh routines/tools/shot.sh <페이지.html> <출력 폴더> [390x844 1280x860 ...] [--at=2026-12-20T22:40] [--seed=seed.json] [--eval=js] [--tag=이름] [--full] [--wait=ms]');
  process.exit(2);
}

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  let bad = 0;
  try {
    for (const s of (sizes.length ? sizes : ['390x844', '1280x860'])) {
      const [w, h] = s.split('x').map(Number);
      const mobile = w < 700;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: 'ko-KR', timezoneId: 'Asia/Seoul', isMobile: mobile, hasTouch: mobile });
      if (opt.at) {
        const t = new Date(opt.at + '+09:00').getTime();
        if (!Number.isFinite(t)) throw new Error('--at 형식: 2026-12-20T22:40');
        await ctx.addInitScript(`(() => { const R = Date, off = ${t} - R.now();
          class D extends R { constructor(...a) { a.length ? super(...a) : super(R.now() + off); } static now() { return R.now() + off; } }
          globalThis.Date = D; })();`);
      }
      if (opt.seed) {
        const seed = JSON.parse(fs.readFileSync(opt.seed, 'utf8'));
        await ctx.addInitScript(`(() => { if (sessionStorage.getItem('__seeded')) return; const s = ${JSON.stringify(seed)};
          for (const k in s) localStorage.setItem(k, typeof s[k] === 'string' ? s[k] : JSON.stringify(s[k]));
          sessionStorage.setItem('__seeded', '1'); })();`);
      }
      const p = await ctx.newPage();
      p.on('pageerror', e => { bad++; console.log(`[${s}] pageerror: ${e.message}`); });
      p.on('console', m => { if (m.type() === 'error') { bad++; console.log(`[${s}] console.error: ${m.text()}`); } });
      p.on('request', r => { const u = r.url(); if (!/^(file|data|blob|about):/.test(u)) { bad++; console.log(`[${s}] 외부 요청: ${u}`); } });
      await p.goto(pathToFileURL(path.resolve(page)).href);
      await p.waitForTimeout(Number(opt.wait || 300));
      if (opt.eval) { await p.evaluate(`(async () => { ${opt.eval} })()`); await p.waitForTimeout(Number(opt.wait || 300)); }
      const name = path.basename(path.dirname(path.resolve(page)));
      const file = path.join(outDir, `${name}-${w}x${h}${opt.tag ? '-' + opt.tag : ''}.png`);
      await p.screenshot({ path: file, fullPage: !!opt.full });
      console.log(file);
      await ctx.close();
    }
  } finally { await browser.close(); }
  if (bad) { console.log(`문제 ${bad}건`); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
