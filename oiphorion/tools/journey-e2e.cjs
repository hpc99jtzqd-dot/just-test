// py build.py 후 실행. 실제 file:// 페이지, 고정 서울 날짜, 독립 브라우저 문맥으로 검증한다.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createFakeClaude, fixedTime, BASE } = require('./fake-claude');
const { chromium } = require('playwright');
const url = pathToFileURL(path.resolve(__dirname, '../dist/index.html')).href;
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const cases = [];
let browser, fallback;
// E2E_ONLY=부분문자열 이면 이름에 그 글자가 든 시험만 돈다(수정 중 한 개만 확인할 때).
function test(name, fn) { if (!process.env.E2E_ONLY || name.includes(process.env.E2E_ONLY)) cases.push({ name, fn }); }

async function session(at, options, fn) {
  const context = await (options.noGL ? fallback : browser).newContext({ timezoneId: 'Asia/Seoul', viewport: options.viewport || { width: 960, height: 720 }, deviceScaleFactor: 0.5, reducedMotion:options.reduced?'reduce':'no-preference' });
  const errors = [];
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
    // 원격 폰트를 로컬 시험에서 제외하되 console.error 자체는 모두 실패로 처리한다.
    await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
    const fake = createFakeClaude(options);
    await fake.install(page);
    if (options.clock) await page.clock.install({ time: fixedTime(at) });
    await page.clock.setFixedTime(fixedTime(at));
    await page.goto(url, { waitUntil: 'commit', timeout: 240000 });
    await page.waitForFunction(() => window.__journeyReady === true, null, { timeout: 240000 });
    await fn(page, fake);
    assert.deepEqual(errors, [], '브라우저 오류');
  } catch (e) {
    if (errors.length) e.message += '\n' + errors.join('\n');
    throw e;
  } finally { await context.close(); }
}
async function until(fn, message) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (await fn()) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.fail(message);
}
async function dw(page, key, value) {
  try { await page.waitForFunction(({ key, value }) => window.__dw && window.__dw[key] === value, { key, value }); }
  catch (e) { throw new Error(`__dw.${key}: expected ${JSON.stringify(value)}, actual ${JSON.stringify(await page.evaluate(key => window.__dw?.[key], key))}`); }
}
async function toggle(page) {
  await page.click('#wkWeek');
  assert.equal(await page.locator('#wkPanel').isVisible(), true, '한 주 보기 표시');
  assert.equal(await page.locator('#dwarf').isVisible(), false, '한 주 보기 중 하루 난쟁이 숨김');
  assert.equal(await page.locator('#wkWeek').getAttribute('aria-pressed'), 'true');
  await page.click('#wkDay');
  assert.equal(await page.locator('#wkPanel').isVisible(), false, '하루 보기 복귀');
  assert.equal(await page.locator('#wkDay').getAttribute('aria-pressed'), 'true');
}
async function weekSegments(page) {
  await page.click('#wkWeek');
  const rows = page.locator('#wkDays > li');
  assert.equal(await rows.count(), 6);
  const lines = await rows.evaluateAll(els => els.map(el => el.getAttribute('data-line')));
  assert.deepEqual(lines.slice(0, 3), ['2', '1', '2']);
  assert.ok([null, '', 'null'].includes(lines[3]), '오늘 미입력 구간');
  assert.deepEqual(lines.slice(4), [null, null]);
  assert.match(await rows.nth(3).innerText(), /목/);
  assert.doesNotMatch(await rows.nth(3).innerText(), /[123]선/, '오늘 미입력은 pending');
  assert.match(await rows.nth(4).innerText(), /아직/);
  assert.match(await rows.nth(5).innerText(), /아직/);
  assert.equal(await rows.filter({ hasText: '모자 잃음' }).count(), 2);
  assert.equal(await rows.filter({ hasText: '트램펄린 부서짐' }).count(), 1);
  assert.match(await rows.nth(2).innerText(), /트램펄린 부서짐/);
  assert.match(await page.locator('#wkStatus').innerText(), /잃은 모자\s*2개/);
}

test('E1 오늘 입력·수정 저장', () => session('2026-11-02T09:00', {}, async (p, db) => {
  assert.equal(await p.inputValue('#woke'), '');
  await p.fill('#woke', '07:30'); await p.locator('#woke').blur();
  await until(() => db.get('days/2026-11-02')?.woke === '07:30', '07:30 기록 미저장');
  assert.equal(db.get('days/2026-11-02').line, 1);
  await p.fill('#woke', '08:40'); await p.locator('#woke').blur();
  await until(() => db.get('days/2026-11-02')?.woke === '08:40', '08:40 수정 미저장');
  assert.equal(db.get('days/2026-11-02').line, 2);
  assert.equal(db.writeCount('days/2026-11-02'), 2);
}));
test('E1 자정 전환·빈 오늘 입력', () => session('2026-11-02T23:59', { fixture: 'lose2', documents: { [BASE + 'days/2026-11-03']: null } }, async (p, db) => {
  await p.clock.setFixedTime(fixedTime('2026-11-03T00:01'));
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await until(async () => await p.inputValue('#woke') === '', 'visibilitychange 후 화요일 미입력 상태로 전환 실패');
  assert.equal(await p.locator('#days button[data-d="2"]').getAttribute('aria-pressed'), 'true');
  assert.equal(db.writeCount(), 0);
}));
test('E1 과거 날짜 편집 방지·저장 기록 표시', () => session('2026-11-03T10:00', { fixture: 'lose2' }, async (p, db) => {
  await p.click('#days button[data-d="1"]');
  assert.equal(await p.locator('#woke').isDisabled(), true, '과거 요일은 입력 금지');
  assert.equal(await p.inputValue('#woke'), '08:40', '월요일 기상 기록 표시');
  await p.click('#days button[data-d="2"]');
  assert.equal(await p.locator('#woke').isDisabled(), false, '오늘은 다시 입력 가능');
  assert.equal(await p.inputValue('#woke'), '07:30', '화요일 기상 기록 복원');
  assert.equal(db.writeCount(), 0);
}));

test('E1 1분 interval 자정 전환·포커스 중인 이전 값 초기화', () => session('2026-11-02T23:59', { clock: true, fixture: 'lose2', documents: { [BASE + 'days/2026-11-03']: null } }, async (p, db) => {
  await p.locator('#woke').focus();
  await p.clock.setFixedTime(fixedTime('2026-11-03T00:01'));
  await p.clock.fastForward(60000);
  assert.equal(await p.inputValue('#woke'), '');
  assert.equal(await p.locator('#woke').isDisabled(), false);
  assert.equal(await p.locator('#days button[data-d="2"]').getAttribute('aria-pressed'), 'true');
  assert.equal(db.writeCount(), 0);
}));
test('E2 빈 날 3선 계산·표시, DB 쓰기 0회', () => session('2026-11-04T10:00', { fixture: 'keep', documents: { [BASE + 'days/2026-11-03']: null } }, async (p, db) => {
  const day = await p.evaluate(() => JOURNEY.week().days[1]);
  assert.equal(day.line, 3); assert.equal(day.inferred, true);
  await p.click('#wkWeek');
  const tue = p.locator('#wkDays > li').nth(1);
  assert.equal(await tue.getAttribute('data-line'), '3');
  assert.match(await tue.innerText(), /기록 없음/); assert.match(await tue.innerText(), /3선/);
  await p.reload({ waitUntil: 'commit', timeout: 240000 }); await p.waitForFunction(() => window.__journeyReady === true, null, { timeout: 240000 });
  assert.equal(db.writeCount(), 0, '재접속 후에도 빈 날을 쓰지 않는다');
  assert.equal(db.get('days/2026-11-03'), null);
}));
test('E4 2선 모자 없음·이동 후 유지·다음 날 복원', async () => {
  await session('2026-11-02T10:00', { fixture: 'lose2' }, async p => {
    await dw(p, 'hat', false);
    await p.locator('.node[data-id="evening"]').click();
    await dw(p, 'walking', false); await dw(p, 'hat', false);
    await p.locator('.node[data-id="camp"]').click();
    await dw(p, 'walking', false); await dw(p, 'hat', false);
  });
  await session('2026-11-03T10:00', { fixture: 'lose2' }, p => dw(p, 'hat', true));
});
for (const [f, at] of [['lose2', '2026-11-04T10:00'], ['lose2', '2026-11-05T10:00'], ['lose3', '2026-11-04T10:00']]) {
  test(`E5 트램펄린 상실 ${f} ${at.slice(0, 10)}`, () => session(at, { fixture: f }, async p => {
    await dw(p, 'tramp', 'none'); await dw(p, 'feet', false);
  }));
}
test('E8 한 주 보기 왕복', () => session('2026-11-05T10:00', { fixture: 'keep' }, toggle));
test('E9 한 주 구간·모자·부서진 트램펄린', () => session('2026-11-05T10:00', { fixture: 'lose2', documents: { [BASE + 'days/2026-11-05']: null } }, weekSegments));
test('E18 DB 없음·준비 신호·안내·쓰기 0회', () => session('2026-11-04T10:00', { db: null }, async (p, db) => {
  assert.equal(await p.evaluate(() => window.__journeyReady), true);
  assert.equal(await p.evaluate(() => JOURNEY.online), false);
  await p.click('#wkWeek'); assert.equal(await p.locator('#wkOffline').isVisible(), true);
  assert.match(await p.locator('#wkOffline').innerText(), /기록.*저장되지/);
  assert.equal(db.writeCount(), 0);
}));
test('E18 fromCache 강제: 자동 쓰기 0회', () => session('2026-11-04T10:00', { fromCache: true }, async (p, db) => {
  const snapshot = await p.evaluate(async () => (await (await window.claude.use('db')).doc('data/users/e2e-user/journey/meta/since').get()).metadata);
  assert.equal(snapshot.fromCache, true);
  await p.click('#wkWeek'); assert.equal(db.writeCount(), 0);
}));
test('E20 WebGL 없음: 모자·SVG 이동·보기 왕복', () => session('2026-11-02T10:00', { noGL: true, fixture: 'lose2' }, async p => {
  assert.equal(await p.locator('.stage.nogl').count(), 1);
  assert.equal(await p.locator('#dayFallbackPaths path').count(), 3, '같은 세 경로를 SVG로 표시');
  assert.equal(await p.locator('#dwarf .dw-hat').evaluate(el => getComputedStyle(el).display), 'none');
  const before = await p.locator('#dwarf').getAttribute('style');
  const bodyBefore = await p.locator('#dwarf .body').evaluate(el => el.style.transform);
  await p.locator('.node[data-id="evening"]').click();
  await p.waitForFunction(before => document.querySelector('#dwarf .body').style.transform !== before, bodyBefore);
  await dw(p, 'walking', false);
  assert.notEqual(await p.locator('#dwarf').getAttribute('style'), before, 'SVG 위치 이동');
  await toggle(p);
}));
test('E20 WebGL 없음: 상실 후 SVG 트램펄린 숨김', () => session('2026-11-04T10:00', { noGL: true, fixture: 'lose2' }, async p => {
  assert.equal(await p.locator('#dwarf .dw-tramp').evaluate(el => getComputedStyle(el).display), 'none');
  assert.equal(await p.locator('#dwarf .dw-feet').evaluate(el => getComputedStyle(el).display), 'none');
}));
test('E20 WebGL 없음: 3선 첫날 발밑 트램펄린', () => session('2026-11-03T10:00', { noGL: true, fixture: 'lose3' }, async p => {
  await dw(p, 'tramp', 'feet');
  assert.notEqual(await p.locator('#dwarf .dw-feet').evaluate(el => getComputedStyle(el).display), 'none');
}));
test('E20 WebGL 없음: E9 구간 동일', () => session('2026-11-05T10:00', { noGL: true, fixture: 'lose2', documents: { [BASE + 'days/2026-11-05']: null } }, weekSegments));

for (const noGL of [false, true]) {
  test('산행 수첩 · 폰 풍경 모드와 일요일 점프 GL=' + !noGL, () =>
    session('2026-11-08T10:00', {fixture:'keep', noGL, reduced:true, viewport:{width:390,height:844}}, async (p, db) => {
      const before = await p.evaluate(() => [at,sel,DW.x,DW.z,VW.H]);
      assert.equal(await p.evaluate(() => document.body.scrollWidth), 390);
      await p.click('#vista');
      assert.equal(await p.locator('#info').isVisible(), false);
      assert.equal(await p.evaluate(() => VW.H), 844);
      await p.keyboard.press('Escape');
      assert.deepEqual(await p.evaluate(() => [at,sel,DW.x,DW.z,VW.H]), before);
      assert.equal(await p.locator('.node[aria-pressed=true]').count(), 1);
      await p.click('#wkWeek');
      await p.click('#vista');
      assert.equal(await p.locator('#wkRecords').isVisible(), false);
      await p.click('#vista');
      assert.equal(await p.locator('#wkRecords').isVisible(), true);
      await p.click('#wkSummit');
      assert.equal(await p.locator('#wkJump .wk-boy .dw-boy').count(), 1);
      await p.click('#wkJumpSkip');
      await p.click('#wkDay');
      assert.deepEqual(await p.evaluate(() => [at,sel,DW.x,DW.z,VW.H]), before);
      assert.equal(db.writeCount(), 0);
    }));
}

test('V2 주간 3D·표시 상태·왕복 위치·기록 불변', () => session('2026-11-05T10:00', { fixture:'lose2', documents:{[BASE+'days/2026-11-05']:null} }, async (p,db) => {
  const before=await p.evaluate(()=>({x:DW.x,z:DW.z})),writes=db.writeCount();
  await p.click('#wkWeek');
  assert.equal(await p.locator('#wkPanel.wk-3d').count(),1);
  assert.equal(await p.locator('#nodes').isVisible(),false);
  assert.equal(await p.locator('#wkDays [data-state="pending"]').count(),1);
  assert.equal(await p.locator('#wkDays .wk-hat').count(),2);
  assert.equal(await p.locator('#wkDays .wk-broken').count(),1);
  assert.equal(await p.locator('#wkSummit').count(),1);
  await p.click('#wkDay');
  assert.deepEqual(await p.evaluate(()=>({x:DW.x,z:DW.z})),before);
  assert.equal(await p.locator('.day-places .node').count(),10);
  assert.equal(db.writeCount(),writes);
}));
test('V2 움직임 줄이기·야영 도착·두루마리', () => session('2026-11-03T10:00',{fixture:'lose3',reduced:true},async p=>{
  const place=await p.evaluate(()=>Array.from(document.querySelectorAll('[data-place]')).map(e=>e.dataset.place).find(id=>id!==at&&id!=='sunday'));
  assert.ok(place, '풍경 위에서 다음 장소를 직접 선택할 수 있다');
  // A route sign and a place sign may legitimately lead to the same stop.
  await p.locator(`[data-place="${place}"]`).first().click();await dw(p,'walking',false);
  assert.equal(await p.evaluate(()=>at),place,'풍경 표지도 동일한 걷기 동작');
  await p.locator('.node[data-id="camp"]').click();await dw(p,'walking',false);
  assert.equal(await p.evaluate(()=>at),'camp');
  assert.equal(await p.evaluate(()=>dayZone),2);
  await p.locator('.node[data-id="camp"]').click();
  assert.equal(await p.evaluate(()=>ov.hidden),false);
  await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>ov.hidden),true);
}));

// Regression for critic 1: same-zone arrival used to leave the boy offscreen.
// Test the rendered camera projection, rather than only the logical `at` value.
for(const noGL of [false,true])for(const reduced of [false,true]){
  test(`V2 폰 가시성·맵1/5·두루마리 GL=${!noGL} reduce=${reduced}`,()=>session('2026-11-05T07:30',{fixture:'keep',noGL,reduced,viewport:{width:400,height:820}},async(p,db)=>{
    for(const map of [1,5]){
      await p.evaluate(n=>window.__setMap(n),map);
      for(const id of ['dawn','morning','lunch','camp','minimum']){
        if(await p.evaluate(id=>at!==id,id))await p.locator(`.node[data-id="${id}"]`).click();
        await p.waitForFunction(id=>at===id&&!walking&&(!gl||raster.done),id,{timeout:240000});
        const visible=await p.evaluate(()=>{const p=project([DW.x,DW.y+1.8,DW.z]);return p[2]>0&&p[0]>24&&p[0]<VW.W-24&&p[1]>24&&p[1]<VW.H-24;});
        assert.equal(visible,true,`${map}/${id}: 소년 몸 중심이 화면 안`);
      }
      await p.locator('.node[data-id="minimum"]').click();
      assert.equal(await p.evaluate(()=>ov.hidden),false);
      await p.keyboard.press('Escape');
    }
    assert.equal(db.writeCount(),0);
  }));
}
test('V2 주간 폰 표지 충돌·pending/before/inferred/future',()=>session('2026-11-05T10:00',{fixture:'lose2',reduced:true,viewport:{width:400,height:820},documents:{[BASE+'meta/since']:{day:'2026-11-03'},[BASE+'days/2026-11-02']:null,[BASE+'days/2026-11-04']:null,[BASE+'days/2026-11-05']:null}},async(p,db)=>{
  await p.click('#wkWeek');
  const labels=p.locator('.wk-map-label');assert.equal(await labels.count(),7);
  for(const state of ['before','inferred','pending','future'])assert.ok(await p.locator(`.wk-map-label[data-state="${state}"]`).count(),state);
  const boxes=await labels.evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom};}));
  for(let i=0;i<boxes.length;i++){const a=boxes[i];assert.ok(a.x>=0&&a.right<=400,'수평 잘림 없음');for(let j=i+1;j<boxes.length;j++){const b=boxes[j];assert.equal(a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y,false,'정상·요일 표지 겹침 없음');}}
  assert.equal(db.writeCount(),0);
}));

test('V3 2선은 들꽃 샛길로 걷고, 잃은 모자·트램펄린은 그 주 내내 남는다', () => session('2026-11-05T08:00', { fixture: 'lose2' }, async p => {
  const r = await p.evaluate(() => {
    const dev = pts => Math.max(...pts.map(([x, z]) => Math.min(...ROAD.map(([a, c]) => Math.hypot(a - x, c - z)))));
    const saved = state.line, one = dev(route('lunch', 'afternoon'));
    state.line = 2; const two = dev(route('lunch', 'afternoon')); state.line = saved;
    return { one, two, lost: window.__lost() };
  });
  assert.ok(r.one < .01, '1선은 큰길 그대로');
  assert.ok(r.two > 3, '2선은 큰길에서 비켜난 샛길 ' + r.two);
  assert.equal(r.lost.hats.length, 2, '월·수에 잃은 모자 두 개가 목요일에도 남음');
  assert.ok(r.lost.broken, '수요일에 잃은 트램펄린이 망가진 채 남음');
}));
test('V3 3선 당일엔 발밑, 다음 날부터 망가진 트램펄린이 최소 기준선 옆에', async () => {
  await session('2026-11-03T10:00', { fixture: 'lose3' }, async p => {
    assert.equal(await p.evaluate(() => window.__lost().broken), null);
  });
  await session('2026-11-04T10:00', { fixture: 'lose3' }, async p => {
    const b = await p.evaluate(() => { const b = window.__lost().broken; return b && Math.hypot(b[0] - NXZ.minimum[0], b[2] - NXZ.minimum[1]); });
    assert.ok(b != null && b < 4.5, '최소 기준선 옆 ' + b);
  });
});

test('V3 자세한 순서 체크는 그날 칸·길별로 남고, 다 하면 카드에 ✓', () => session('2026-11-06T13:10', { fixture: 'keep' }, async (p, db) => {
  await p.locator('#iSteps summary').click();
  const boxes = p.locator('#iSteps input'), n = await boxes.count();
  assert.ok(n >= 3, '순서가 여러 단계');
  await boxes.nth(0).check();
  assert.match(await p.locator('#iSteps summary').textContent(), /1\/\d+ 했음/);
  assert.equal(await p.locator('.node.done').count(), 0);
  for (let i = 1; i < n; i++) await boxes.nth(i).check();
  assert.equal(await p.locator('.node.done[data-id="lunch"]').count(), 1, '다 하면 ✓');
  await p.locator('#enter').click();
  assert.equal(await p.evaluate(() => paper.scrollTop), 0, '두루마리는 맨 위부터');
  assert.equal(await p.locator('.plan.steps li.done').count(), n);
  assert.equal(db.writeCount(), 0, '개인 메모라 db에 쓰지 않음');
}));

test('V4 블록 쪼개기: 진행 중인 칸의 남은 시간을 나누고, db에 남고, 다 하면 카드에 ✓', () => session('2026-11-06T16:10', { fixture: 'keep' }, async (p, db) => {
  assert.match(await p.locator('#nowStrip').innerText(), /지금 칸[\s\S]*오후 블록[\s\S]*1시간 50분/);
  await p.locator('#iDesk .dk-open').click();
  assert.equal(await p.locator('#deskOv').isVisible(), true);
  await p.locator('#dkQuick [data-q="n2"]').click();
  const rows = p.locator('#dkList .dk-row');
  assert.equal(await rows.count(), 2);
  assert.equal(await p.locator('#dkTail').innerText(), '18:00 칸 끝');
  assert.equal(await rows.nth(0).locator('.dk-time').innerText(), '16:10', '지금부터 나눈다');
  assert.equal(await rows.nth(1).locator('.dk-time').innerText(), '17:05');
  assert.equal(await p.locator('#dkList .dk-edit').count(), 1, '고치는 칸은 한 줄에만');
  assert.equal(await rows.nth(0).locator('.dk-title').evaluate(e => e === document.activeElement), true, '새 조각의 할 일 칸에 커서');
  await rows.nth(0).locator('.dk-title').fill('미적 3.2 예제');
  await rows.nth(0).locator('.dk-note').fill('7번부터 이어서');
  await rows.nth(0).locator('[data-act="split"]').click();
  assert.equal(await rows.count(), 3, '조각을 반으로');
  assert.equal(await rows.nth(1).locator('.dk-title').inputValue(), '미적 3.2 예제');
  await rows.nth(1).locator('.dk-title').press('Enter');
  assert.equal(await rows.nth(2).locator('.dk-edit').count(), 1, 'Enter로 다음 이름 없는 조각');
  await rows.nth(2).locator('.dk-title').fill('공수1 복습'); await rows.nth(2).locator('.dk-title').press('Enter');
  assert.equal(await p.locator('#dkList .dk-edit').count(), 0, '다 적으면 접힌다');
  assert.equal(await rows.nth(0).locator('.dk-memo').innerText(), '7번부터 이어서', '메모 첫 줄이 요약에 보인다');
  assert.match(await p.locator('#dkCur').innerText(), /미적 3\.2 예제/, '지금 조각');
  assert.match(await p.locator('#dkClock').innerText(), /^\d+:\d\d$/);
  await p.fill('#dkParkIn', '과제 공지 확인'); await p.press('#dkParkIn', 'Enter');
  assert.equal(await p.locator('#dkParkList li').count(), 1);
  await until(() => db.get('plans/2026-11-06')?.b?.afternoon?.p?.length === 3 && db.get('plans/2026-11-06').park.length === 1, '계획이 db에 저장됨');
  assert.equal(db.get('plans/2026-11-06').b.afternoon.s, 970, '시작은 지금(16:10)');
  assert.equal(db.writeCount('days/2026-11-06'), 0, '판정 기록은 건드리지 않음');
  for (let i = 0; i < 3; i++) await rows.nth(i).locator('.dk-chk input').check({ force: true });
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#deskOv').isVisible(), false);
  assert.equal(await p.locator('.node.done[data-id="afternoon"]').count(), 1, '조각을 다 하면 ✓');
  assert.match(await p.locator('#iDesk').innerText(), /조각 3\/3[\s\S]*주차장 1/);
  await until(() => db.get('plans/2026-11-06').b.afternoon.p.every(x => x.d === 1), '했음이 저장됨');
  await p.reload({ waitUntil: 'commit' });
  await p.waitForFunction(() => window.__journeyReady === true);
  assert.equal(await p.locator('#iDesk .dk-mini li.done').count(), 3, '다시 열어도 남아 있다');
  assert.equal(await p.locator('#deskOv').isVisible(), false, '닫고 떠났으면 닫힌 채');
  await p.locator('#nowStrip button').click();
  await p.reload({ waitUntil: 'commit' });
  await p.waitForFunction(() => window.__journeyReady === true);
  assert.equal(await p.locator('#deskOv').isVisible(), true, '책상을 편 채 떠났고 조각이 진행 중이면 책상부터');
}));
test('V4 오늘 기록이 없으면 단추 한 번으로 적는다', () => session('2026-11-09T09:00', { fixture: 'keep' }, async (p, db) => {
  const nudge = p.locator('#wakeNudge');
  assert.equal(await nudge.isVisible(), true);
  await nudge.locator('[data-w="goal"]').click();
  assert.equal(await p.inputValue('#woke'), '07:30');
  await until(() => db.get('days/2026-11-09')?.woke === '07:30', '오늘 기록 저장');
  assert.equal(await nudge.isVisible(), false);
}));

const QDOCS = { [BASE + 'meta/quarries']: { list: [{ id: 'q0', name: '소설', note: '', rest: 0 }], savedAt: 5 } };
test('V5 채석장: 덩이를 떼고, 책상 조각으로 진행을 세고, 넘기면 돌담에 돌 · 판정 기록은 그대로', () => session('2026-11-17T19:10', { fixture: 'keep', documents: { ...QDOCS, [BASE + 'days/2026-11-16']: { woke: '07:30', line: 1, savedAt: 1 }, [BASE + 'days/2026-11-17']: { woke: '07:30', line: 1, savedAt: 1 } } }, async (p, db) => {
  const tramp = await p.evaluate(() => JOURNEY.trampolineFor());
  assert.match(await p.locator('#cutStrip').innerText(), /이번 주 덩이 없음/);
  await p.locator('#cutStrip button').click();
  assert.equal(await p.locator('#quarryOv').isVisible(), true);
  await p.locator('#qrBody [data-qa="new"]').click();
  await p.fill('#qrCutForm [name="title"]', '차 안 문단');
  await p.fill('#qrCutForm [name="end"]', '합평에 낼 한 쪽');
  await p.fill('#qrCutForm [name="to"]', '합평회');
  assert.equal(await p.inputValue('#qrCutForm [name="due"]'), '2026-11-21', '넘길 날 기본은 토요일');
  await p.locator('#qrCutForm button[type="submit"]').click();
  await until(() => db.get('cuts/2026-11-16')?.state === 'open', '덩이가 db에 저장됨');
  assert.equal(db.get('cuts/2026-11-16').est, 2);
  await p.locator('#qrBody [data-qa="desk"]').click();
  assert.equal(await p.locator('#deskOv').isVisible(), true);
  for (let i = 0; i < 3; i++) await p.locator('#dkAddCut').click();
  assert.equal(await p.locator('#dkList .dk-row.cut').count(), 3);
  assert.match(await p.locator('#dkCutLine').innerText(), /세 번 앉을 크기를 넘는다/, '예상(2)보다 많이 올리면 알려 준다');
  await p.locator('#dkList .dk-row').nth(2).locator('[data-act="del"]').click();   // 방금 넣은 줄은 펼쳐져 있다
  await p.locator('#dkList .dk-row').nth(0).locator('.dk-chk input').check({ force: true });
  await until(async () => /조각 1\/2$/.test(await p.locator('#dkCutLine').innerText()), '책상에서 진행이 세어짐');
  await until(() => db.get('plans/2026-11-17')?.b?.hobby?.p?.filter(x => x.c === 1).length === 2, '덩이 표시가 저장에 남는다');
  await p.keyboard.press('Escape');
  assert.match(await p.locator('#cutStrip').innerText(), /차 안 문단 · 조각 1\/2 · 토요일에 합평회/);
  await p.click('#wkWeek');
  assert.match(await p.locator('#wkCut').innerText(), /끝의 모양 · 합평에 낼 한 쪽/);
  assert.equal(await p.locator('.wk-stone[data-state="open"]').count(), 1, '토요일 자리에 윤곽 돌');
  await p.locator('#wkCut [data-qa="hand"]').click();
  await until(() => db.get('cuts/2026-11-16')?.state === 'handed', '넘겼음이 저장됨');
  assert.equal(db.get('cuts/2026-11-16').used, 1);
  assert.equal(await p.locator('.wk-stone[data-state="handed"]').count(), 1, '채운 돌');
  await p.locator('#wkCut [data-qa="open"]').click();
  assert.equal(await p.locator('.qr-wall li[data-stone="1"]').count(), 1);
  assert.equal(await p.locator('#qrBody [data-qa="new"]').count(), 0, '한 주에 덩이는 하나');
  assert.equal(db.writeCount('days/2026-11-17'), 0, '기상 기록은 건드리지 않음');
  assert.equal(await p.evaluate(() => JOURNEY.trampolineFor()), tramp, '트램펄린 판정과 무관');
}));
test('V5 채석장: 못 닫은 덩이는 일요일에 더 작게 자르거나 버린다 · 같은 크기로 미루지 않는다', () => session('2026-11-22T10:00', { fixture: 'keep', documents: { ...QDOCS,
  [BASE + 'cuts/2026-11-16']: { q: 'q0', t: '2장 초고', end: '2장 전체', to: '합평회', due: '2026-11-21', est: 3, state: 'open', closedAt: null, savedAt: 5 } } }, async (p, db) => {
  const before = await p.evaluate(() => JSON.stringify(JOURNEY.week()));
  assert.match(await p.locator('#cutStrip').innerText(), /열린 채 주가 지난 덩이/);
  await p.locator('#cutStrip button').click();
  assert.equal(await p.locator('#qrBody [data-qa="hand"]').count(), 0, '지난 뒤에는 넘겼음이 없다');
  await p.locator('#qrBody [data-qa="shrink"]').click();
  assert.equal(await p.locator('#qrCutForm [name="est"][value="3"]').isDisabled(), true, '앉을 횟수는 줄여야 한다');
  await p.fill('#qrCutForm [name="title"]', '2장 첫 장면');
  await p.fill('#qrCutForm [name="end"]', '2장 전체');
  await p.locator('#qrCutForm button[type="submit"]').click();
  assert.match(await p.locator('#qrMsg').innerText(), /좁은 끝의 모양/, '끝의 모양이 같으면 받지 않는다');
  await p.fill('#qrCutForm [name="end"]', '첫 장면 한 쪽');
  await p.locator('#qrCutForm button[type="submit"]').click();
  await until(() => db.get('cuts/2026-11-23')?.state === 'open' && db.get('cuts/2026-11-16')?.state === 'smaller', '지난 덩이는 닫히고 다음 주에 더 작은 덩이');
  assert.equal(db.get('cuts/2026-11-23').est, 2);
  assert.match(await p.locator('#cutStrip').innerText(), /다음 주 덩이 · 2장 첫 장면/);
  assert.equal(await p.locator('.qr-wall li[data-stone="1"]').count(), 0, '못 넘긴 주는 돌이 아니다');
  assert.equal(await p.evaluate(() => JSON.stringify(JOURNEY.week())), before, '한 주 판정은 그대로');
}));

test('V6 멈춤과 판정: +5분 없음, 시간이 끝나면 마침 기록, 다음 날 아침 세 가지 판정, 부담 두 번 연속 8 이상이면 쉬어 가기', () => session('2026-11-17T19:10', { fixture: 'keep', documents: { ...QDOCS,
  [BASE + 'days/2026-11-17']: { woke: '07:30', line: 1, savedAt: 1 },
  [BASE + 'plans/2026-11-16']: { b: { hobby: { s: 1200, p: [{ m: 50, t: '어제 조각', n: '', d: 1, r: 0, c: 0, f: 1, b: 9, nx: '3번 단락 첫 문장부터', sl: 0, j: '', pl: '', x: -1 }] } }, park: [], savedAt: 5 } } }, async (p, db) => {
  await p.locator('#nowStrip button').click();
  assert.equal(await p.locator('#dkPlus5').count(), 0, '시간을 늘리는 단추가 없다');
  assert.equal(await p.locator('#dkJudge .dk-jrow').count(), 1, '어제 조각 판정');
  const jr = p.locator('#dkJudge .dk-jrow').first();
  await jr.locator('button[type="submit"]').click();
  assert.equal(await p.locator('#dkJudge .dk-jrow').count(), 1, '셋 다 골라야 저장된다');
  for (const k of [0, 1, 2]) await jr.locator(`input[name="q${k}"][value="1"]`).check({ force: true });
  await jr.locator('button[type="submit"]').click();
  await until(() => db.get('plans/2026-11-16')?.b?.hobby?.p?.[0]?.j === '111', '판정 저장');
  await p.locator('#dkQuick [data-q="add"]').click();
  await p.locator('#dkList .dk-row').nth(0).locator('.dk-title').fill('오늘 조각');
  assert.match(await p.locator('#dkFirst').innerText(), /3번 단락 첫 문장부터/, '지난번 첫 행동이 보인다');
  await p.clock.setFixedTime(fixedTime('2026-11-17T19:36'));
  await until(() => p.locator('#dkFin').isVisible(), '시간이 끝나면 마침 기록');
  assert.match(await p.locator('#dkFinHead').innerText(), /정해 둔 시각이다\. 여기서 멈춘다/);
  await p.locator('#dkBurden [data-b="8"]').click();
  await p.fill('#dkFinNext', '예제 7부터');
  await p.locator('#dkFin button[type="submit"]').click();
  await until(() => db.get('plans/2026-11-17')?.b?.hobby?.p?.[0]?.f === 1, '마침 기록 저장');
  const x = db.get('plans/2026-11-17').b.hobby.p[0];
  assert.deepEqual([x.b, x.nx, x.d], [8, '예제 7부터', 0], '미완성이어도 기록하고 손을 뗀다');
  assert.match(await p.locator('#dkWarn').innerText(), /두 번 연속 8 이상/, '쉬어 가기 알림');
  await p.fill('#dkParkIn', '이 소설을 계속 써야 하나'); await p.locator('#dkParkReview').check(); await p.press('#dkParkIn', 'Enter');
  await until(() => db.get('meta/quarries')?.reviews?.length === 1, '목적이 의심되는 질문은 다시 볼 날로');
  assert.equal(db.writeCount('days/2026-11-17'), 0, '판정 기록은 건드리지 않음');
}));
test('V6 2주 실험: 동전으로 순서, B는 구간을 먼저, 기록 뒤 다음 날 판정, 부담 연속 8 이상이면 멈춤', () => session('2026-11-17T19:10', { fixture: 'keep', documents: { ...QDOCS, [BASE + 'days/2026-11-17']: { woke: '07:30', line: 1, savedAt: 1 } } }, async (p, db) => {
  await p.locator('#cutStrip [data-qa="open"]').click();
  await p.locator('#qrBody [data-xa="open"]').click();
  await p.fill('#exSetup [name="goal"]', '사례 단락 여덟 개');
  for (let n = 0; n < 8; n++) await p.fill(`#exSetup [name="t${n}"]`, '단락 ' + (n + 1));
  await p.locator('#exSetup button[type="submit"]').click();
  await until(() => db.get('meta/experiment')?.s?.length === 8, '실험 저장');
  const ex = db.get('meta/experiment');
  for (let k = 0; k < 4; k++) assert.notEqual(ex.s[2 * k].m, ex.s[2 * k + 1].m, '쌍마다 A와 B가 한 번씩');
  if (ex.s[0].m === 'B') {
    assert.equal(await p.locator('#exBody [data-xa="desk"]').count(), 0, 'B는 구간을 먼저 정해야 책상에 올린다');
    await p.fill('.ex-plan [name="part"]', '첫 사례 한 단락'); await p.fill('.ex-plan [name="cond"]', '주장과 근거가 있는 단락 1개');
    await p.locator('.ex-plan button[type="submit"]').click();
  }
  await p.locator('#exBody [data-xa="desk"]').click();
  assert.equal(await p.locator('#deskOv').isVisible(), true);
  assert.equal(await p.locator('#dkList .dk-row').count(), ex.s[0].m === 'B' ? 4 : 2, '시간 배분대로 조각이 올라간다');
  await p.keyboard.press('Escape');
  const rec = async (burden) => {
    await p.locator('#cutStrip [data-xa="open"]').click();
    if (await p.locator('.ex-plan').count()) { await p.fill('.ex-plan [name="part"]', '구간'); await p.fill('.ex-plan [name="cond"]', '조건'); await p.locator('.ex-plan button[type="submit"]').click(); }
    await p.locator('#exBody [data-xa="rec"]').click();
    await p.locator('.ex-rec input[name="ontime"][value="1"]').check({ force: true });
    await p.locator(`.ex-rec input[name="burden"][value="${burden}"]`).check({ force: true });
    await p.fill('.ex-rec [name="next"]', '다음 단락 파일을 연다');
    await p.locator('.ex-rec button[type="submit"]').click();
  };
  await rec(8);
  assert.match(await p.locator('#cutStrip').innerText(), /실험 2\/8/);
  await p.keyboard.press('Escape');
  await rec(9);
  assert.match(await p.locator('#exMsg').innerText(), /즉시 멈춘다/, '부담 두 회차 연속 8 이상');
  assert.equal(await p.locator('#exBody [data-xa="stop"]').count(), 1);
  await p.locator('#exBody [data-xa="stop"]').click();
  await until(() => db.get('meta/experiment')?.state === 'stop', '멈춤 저장');
  assert.equal(db.get('meta/experiment').s.filter(v => v.rec).length, 2, '기록은 지우지 않는다');
}));

test('V7 아침 계획 → 알라미 QR: 일어났다 · 계획을 세워야 QR · 아침에는 등록용 QR도 없음', () => session('2026-12-21T07:20', { viewport: { width: 1280, height: 860 } }, async (p, db) => {
  const strip = p.locator('#amStrip');
  assert.equal(await strip.getAttribute('data-k'), 'plan');
  assert.equal(await p.locator('#amOv').isVisible(), false, '자동 시험에서는 저절로 열지 않는다');
  await strip.locator('button').click();
  assert.equal(await p.locator('#amOv').isVisible(), true);
  assert.equal(await p.locator('#amOv .am-qr').count(), 0, '계획 전에는 QR 없음');
  assert.equal(await p.locator('#amOv [data-am="reg"]').count(), 0, '아침 창에는 등록용 QR 길도 없음');
  await p.locator('[data-am="wake"]').click();
  await until(() => db.get('days/2026-12-21')?.woke === '07:20', '일어났다 = 오늘 기상');
  assert.equal(db.get('days/2026-12-21').line, 1);
  await p.locator('#amForm button[type="submit"]').click();
  assert.match(await p.locator('#amForm .am-warn').innerText(), /남길 것을 한 줄/);
  assert.equal(await p.locator('#amOv .am-qr').count(), 0);
  await p.fill('#amG', '공수1 10.4 연습문제 3개 풀이');
  await p.fill('#amForm [name="t-afternoon"]', 'BCI EEG 필터 함수');
  await p.locator('#amForm [name="main"][value="morning"]').check();
  await p.locator('#amForm button[type="submit"]').click();
  await p.locator('#amOv .am-qr').waitFor();
  const plan = db.get('plans/2026-12-21');
  assert.equal(plan.am.g, '공수1 10.4 연습문제 3개 풀이');
  assert.equal(plan.am.blk, 'morning');
  assert.equal(plan.b.morning.p[0].g, '공수1 10.4 연습문제 3개 풀이', '남길 것을 할 칸의 조각에 g');
  assert.equal(plan.b.afternoon.p[0].t, 'BCI EEG 필터 함수');
  assert.equal(await strip.getAttribute('data-k'), 'open');
  // 계획을 고쳐도 처음 연 시각은 그대로, 책상 저장도 am을 지우지 않는다
  const at0 = plan.am.at;
  await p.locator('[data-am="edit"]').click();
  await p.fill('#amG', '공수1 10.4 연습문제 2개 풀이');
  await p.locator('#amForm button[type="submit"]').click();
  await until(() => db.get('plans/2026-12-21')?.am?.g === '공수1 10.4 연습문제 2개 풀이', '고친 남길 것');
  assert.equal(db.get('plans/2026-12-21').am.at, at0);
  await p.locator('[data-am="desk"]').click();
  assert.equal(await p.locator('#deskOv').isVisible(), true);
  await p.locator('#dkClose').click();
  await until(() => db.get('plans/2026-12-21')?.am?.g === '공수1 10.4 연습문제 2개 풀이', '책상 저장 뒤에도 am');
}));
test('V7 아침 창 밖: 등록할 때만 QR · 등록했음이면 띠가 사라짐', () => session('2026-12-21T13:00', {}, async (p, db) => {
  const strip = p.locator('#amStrip');
  assert.equal(await strip.getAttribute('data-k'), 'reg');
  await strip.locator('button').click();
  assert.equal(await p.locator('#amOv .am-qr').count(), 0);
  await p.locator('#amOv [data-am="reg"]').click();
  assert.equal(await p.locator('#amOv .am-qr').count(), 1, '등록용 QR');
  await p.locator('#amOv [data-am="regdone"]').click();
  assert.equal(await p.locator('#amOv .am-qr').count(), 0);
  await p.locator('#amClose').click();
  assert.equal(await strip.isVisible(), false);
  assert.equal(db.writeCount(), 0, '등록은 이 기기에만');
}));

test('V8 루틴 일곱 장: 띠에서 열고 · 한 장만 띄우고 · 기록은 rt.* 에 · 닫으면 지운다', () => session('2026-12-21T22:30', {}, async (p, db) => {
  const strip = p.locator('#rtStrip');
  assert.equal(await strip.locator('button').count(), 7);
  assert.equal(await strip.locator('[data-now]').getAttribute('data-rt'), 'yoga', '22:30은 요가');
  await strip.locator('[data-rt="yoga"]').click();
  assert.equal(await p.locator('#rtOv').isVisible(), true);
  assert.equal(await p.locator('#rtFrame iframe').count(), 1);
  const yoga = p.frameLocator('#rtFrame iframe');
  assert.equal(await yoga.locator('#pose').innerText(), '1번');
  await yoga.locator('#next').click();
  assert.equal(await yoga.locator('#pose').innerText(), '2번');
  assert.ok(await p.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('rt.yoga.'))), '요가 기록은 같은 localStorage');
  assert.deepEqual(await p.locator('#rtFrame iframe').evaluate(f => [...f.contentDocument.fonts].map(x => x.family)), ['Oi Sans'], '글꼴은 이 페이지의 Oi Sans를 넘겨받는다');
  await p.locator('#rtTabs [data-rt="reading"]').click();
  assert.equal(await p.locator('#rtFrame iframe').count(), 1, '한 번에 한 장');
  await p.frameLocator('#rtFrame iframe').locator('#start-reading-btn').waitFor();
  await p.locator('#rtClose').click();
  assert.equal(await p.locator('#rtOv').isVisible(), false);
  assert.equal(await p.locator('#rtFrame iframe').count(), 0, '닫으면 지운다');
  await p.evaluate(() => { location.hash = '#rt-sleep'; });
  await until(async () => (await p.evaluate(() => RT_HUB.current())) === 'sleep', '#rt-sleep으로 연다');
  assert.equal(db.writeCount(), 0, '루틴은 db에 쓰지 않는다');
}));

(async () => {
  let failed = 0;
  browser = await chromium.launch({ args });
  try {
    fallback = await chromium.launch({ args: ['--disable-webgl'] });
    for (const { name, fn } of cases) {
      try { await fn(); console.log('PASS ' + name); }
      catch (e) { failed++; console.error('FAIL ' + name + '\n' + e.message); }
    }
  } finally { await fallback?.close(); await browser.close(); }
  console.log(`${cases.length - failed}/${cases.length} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
