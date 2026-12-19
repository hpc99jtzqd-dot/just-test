/* ───── 한 주 여정: 기록과 판정 ─────
   명세: .omc/specs/deep-interview-oiphorion-weekly-journey.md
   다른 파일이 기대는 계약(이름과 모양을 바꾸지 말 것):

   JOURNEY.ready                      Promise. db 로드(또는 실패) 후 resolve
   JOURNEY.online                     boolean. 아티팩트 db를 쓸 수 있으면 true
   JOURNEY.todayKey()                 "YYYY-MM-DD" (Asia/Seoul)
   JOURNEY.recordToday(woke, line)    오늘 기록 저장/갱신. woke "HH:MM", line 1|2|3. Promise
   JOURNEY.week(key?)                 key가 든 주(월요일 시작)의 판정 객체:
     { monday, practice, weekNo, days:[{key, dow, line, inferred, future, hatLost, trampolineBreaks}],
       hatsLost, trampolineLostOn, trampolineAlive, result: "pending"|"advance"|"stay" }
     dow는 JS getDay 규칙(월 1 … 토 6). days는 월~토 6개
   JOURNEY.trampolineFor(key?)        "intact" | "breaks-today"(첫 3선 당일) | "gone"
   JOURNEY.progress()                 { map: 1..5, round: 1.., pendingJump: {monday, result, ending} | null }
   JOURNEY.markJumpSeen()             Promise. pendingJump를 본 것으로
   JOURNEY.onChange(fn)               기록이나 진행이 바뀌면 fn() 호출
   JOURNEY.plan(key)                  그날의 책상 계획(블록 조각·주차장) 객체. 없으면 null. 모양은 desk.js가 정한다
   JOURNEY.savePlan(key, obj)         그날 책상 계획 저장(이 기기 + db). savedAt을 채운다. 판정과는 무관. Promise
   JOURNEY.refreshPlan(key)           db에서 그날 계획을 다시 읽는다(다른 기기에서 고친 것 받기). 바뀌었으면 true. Promise
   JOURNEY.todayWoke()                오늘 기록 {woke, line} 또는 null
   JOURNEY.morning(key)               그날 아침 계획 {at, g, blk} 또는 null. 계획 문서의 am 필드(morning.js가 쓴다)
   JOURNEY.morningOpen(key, now?)     알라미 QR을 보여도 되는가: 그날 아침(AM_WINDOW, 한국 04:00~12:00)에 세운 계획이 있고 남길 것 g가 있다
   JOURNEY.AM_WINDOW                  [240, 720] 분. 이 안에 계획을 세워야 QR이 열린다
   JOURNEY.quarries()                 채석장(긴 작업) 목록 [{id,name,note,rest}]. 모양은 quarry.js가 정한다
   JOURNEY.saveQuarries(list)         채석장 목록 저장(이 기기 + db). 다시 볼 질문(reviews)은 그대로 둔다. Promise
   JOURNEY.reviews() / saveReviews(a) 주차장에서 '목적이 의심됨'으로 미뤄 둔 질문 [{t,date,from}] (채석장 문서에 함께 저장)
   JOURNEY.stairs() / saveStairs(a)   실패한 조각·줄인 덩이에서 남긴 계단 [{id,t,g,why,step,date,q}] (채석장 문서에 함께 저장)
   JOURNEY.experiment()               2주 A/B 실험 문서(없으면 null). 모양은 experiment.js가 정한다
   JOURNEY.saveExperiment(obj|null)   실험 문서 저장(null이면 지움). Promise
   JOURNEY.cut(monday)                그 주의 덩이. 없으면 null
   JOURNEY.saveCut(monday, obj)       그 주의 덩이 저장. savedAt을 채운다. 판정과는 무관. Promise
   JOURNEY.cuts()                     읽어 둔 모든 주의 덩이 {월요일: 덩이} (돌담용, 복사본)

   저장(문서 경로는 짝수 칸): data/users/<id>/journey/days/<YYYY-MM-DD> = {woke, line, savedAt}
                              data/users/<id>/journey/meta/since      = {day}     처음 연 날
                              data/users/<id>/journey/meta/jumpSeen   = {monday}  본 점프의 월요일
                              data/users/<id>/journey/plans/<YYYY-MM-DD> = {b, park, am?, savedAt}  책상 계획(이번 주 것만 읽는다)
                                am = {at: 세운 시각(ms), g: 오늘 남길 것, blk: 남길 것을 할 칸 id}. savePlan에 am이 없으면 있던 것을 그대로 둔다
                              data/users/<id>/journey/meta/quarries   = {list, reviews, stairs, savedAt} 채석장 목록 · 다시 볼 질문 · 계단
                              data/users/<id>/journey/meta/experiment = {…, savedAt}            2주 A/B 실험(하나만)
                              data/users/<id>/journey/cuts/<월요일>     = {q,t,end,to,due,est,state,closedAt,used,savedAt}  주마다 덩이 하나
   맵·회차는 저장하지 않고 열 때마다 하루 기록에서 다시 센다(기기 둘이 덮어써도 되돌아가지 않게).
   빈 날 3선도 쓰지 않고 읽을 때 계산한다. since 전의 빈 날은 3선으로 치지 않는다.
*/
const JOURNEY = (() => {
  const DAY_MS = 864e5, KST_MS = 9 * 36e5;
  const WEEK1 = "2026-11-02", MAPS = 5, LS = "oi.journey.";
  const AM_WINDOW = [240, 720];   // 아침 계획을 세워야 하는 때(한국 시각, 분): 04:00~12:00

  /* 날짜: 모두 한국 시간 "YYYY-MM-DD" 문자열로 다룬다(문자열 비교 = 날짜 비교) */
  const keyOf = ms => new Date(ms + KST_MS).toISOString().slice(0, 10);
  const msOf = key => Date.parse(key + "T00:00:00Z");
  const addDays = (key, n) => new Date(msOf(key) + n * DAY_MS).toISOString().slice(0, 10);
  const mondayOf = key => addDays(key, -((new Date(msOf(key)).getUTCDay() + 6) % 7));
  const todayKey = () => keyOf(Date.now());

  /* 보조 캐시(localStorage). 막혀 있어도 페이지는 돈다 */
  const cacheGet = (k, d) => { try { return JSON.parse(localStorage.getItem(LS + k)) ?? d; } catch (e) { return d; } };
  const cacheSet = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) {} };

  let days = cacheGet("days", {});
  let since = cacheGet("since", null), jumpSeen = cacheGet("jumpSeen", null);
  let plans = cacheGet("plans", {});   // 책상 계획: 날짜 → {b, park, savedAt}
  let quarries = cacheGet("quarries", { list: [], reviews: [], stairs: [], savedAt: 0 }), cuts = cacheGet("cuts", {});   // 채석장 · 주마다 덩이
  let experiment = cacheGet("experiment", null);   // 2주 실험(없으면 null)
  let prog = Object.assign({ map: 1, round: 1 }, cacheGet("progress", {}), { pendingJump: null });
  let db = null, base = "", gaveUp = false;
  const fns = [];
  const emit = () => fns.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
  const hasLine = rec => rec != null && typeof rec.line === "number";

  /* db 어댑터: get()이 스냅숏(data())이든 평범한 객체든 받아 준다 */
  const ref = path => {
    if (typeof db.doc === "function") return db.doc(path);
    const i = path.lastIndexOf("/");
    return db.collection(path.slice(0, i)).doc(path.slice(i + 1));
  };
  const dget = async path => {
    const s = await ref(path).get();
    if (s == null || s.exists === false) return null;
    if (typeof s.data === "function") return s.data() ?? null;
    return s.data && typeof s.data === "object" ? s.data : s;
  };
  const dset = (path, v) => ref(path).set(v);

  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);

  async function connect() {
    const c = window.claude;
    if (!c || typeof c.use !== "function") return;
    const d = await c.use("db"), user = await c.use("user");
    if (!d || !user) return;
    const id = typeof user.id === "function" ? await user.id() : user.id;
    if (!id) return;
    db = d; base = "data/users/" + id + "/journey/";
    const today = todayKey();
    const [s, j] = await Promise.all([dget(base + "meta/since"), dget(base + "meta/jumpSeen")]);
    const dbSince = s && s.day, newSince = !dbSince;
    const sinceNow = dbSince || (since && since < today ? since : today);
    // 맵을 세려면 처음 연 주(1주차보다 이르면 1주차)부터, 점프 보기를 위해 지난주부터는 꼭 읽는다
    let from = mondayOf(sinceNow);
    if (from < WEEK1) from = WEEK1;
    const lastMon = addDays(mondayOf(today), -7);
    if (lastMon < from) from = lastMon;
    const keys = [];
    for (let k = from; k <= today; k = addDays(k, 1)) keys.push(k);
    // 책상 계획은 지난 7일 + 이번 주(월~일). 하루 기록과 한 번에 읽어 왕복을 늘리지 않는다
    const pkeys = [];
    // 지난 7일도 읽는다: 어제 끝낸 조각을 오늘 아침 판정하고, 부담 기록을 이어 보기 위해
    for (let k = addDays(today, -7), end = addDays(mondayOf(today), 6); k <= end; k = addDays(k, 1)) pkeys.push(k);
    // 덩이는 하루 기록을 읽는 주들 + 다음 주(일요일에 미리 떼어 둔 것). 채석장 목록은 한 번
    const ckeys = [];
    for (let m = from, last = addDays(mondayOf(today), 7); m <= last; m = addDays(m, 7)) ckeys.push(m);
    const [got, pgot, cgot, qgot, egot] = await Promise.all([Promise.all(keys.map(k => dget(base + "days/" + k))), Promise.all(pkeys.map(k => dget(base + "plans/" + k))),
      Promise.all(ckeys.map(k => dget(base + "cuts/" + k))), dget(base + "meta/quarries"), dget(base + "meta/experiment")]);
    if (gaveUp) return;   // 5초를 넘겼으면 오프라인으로 남는다
    // 덩이·채석장도 나중에 저장한 쪽이 이긴다
    const cpush = [];
    ckeys.forEach((k, i) => {
      const local = cuts[k], remote = cgot[i];
      if (remote && (!local || (remote.savedAt || 0) >= (local.savedAt || 0))) cuts[k] = remote;
      else if (local && local.savedAt) cpush.push(k);
    });
    const qpush = !(qgot && (qgot.savedAt || 0) >= (quarries.savedAt || 0)) && quarries.savedAt > 0;
    if (qgot && !qpush) quarries = { list: Array.isArray(qgot.list) ? qgot.list : [], reviews: Array.isArray(qgot.reviews) ? qgot.reviews : [], stairs: Array.isArray(qgot.stairs) ? qgot.stairs : [], savedAt: qgot.savedAt || 0 };
    const epush = !(egot && (egot.savedAt || 0) >= ((experiment && experiment.savedAt) || 0)) && !!(experiment && experiment.savedAt);
    if (egot && !epush) experiment = egot.gone ? null : egot;
    cacheSet("cuts", cuts); cacheSet("quarries", quarries); cacheSet("experiment", experiment);
    // 계획은 나중에 저장한 쪽이 이긴다. 이 기기 것이 더 새로우면(오프라인에서 고침) 연결된 뒤 올린다
    const push = [];
    pkeys.forEach((k, i) => {
      const local = plans[k], remote = pgot[i];
      if (remote && (!local || (remote.savedAt || 0) >= (local.savedAt || 0))) plans[k] = remote;
      else if (local && local.savedAt) push.push(k);
    });
    const oldest = addDays(today, -14);
    for (const k of Object.keys(plans)) if (k < oldest) delete plans[k];
    cacheSet("plans", plans);
    const cachedToday = days[today];
    days = {};
    keys.forEach((k, i) => { if (hasLine(got[i])) days[k] = got[i]; });
    since = sinceNow; jumpSeen = (j && j.monday) || null;
    api.online = true;
    if (newSince) await dset(base + "meta/since", { day: since });
    // 오프라인으로 넣어 둔 오늘 기록이 db에 없으면 올린다(지난 날은 건드리지 않는다)
    if (hasLine(cachedToday) && !days[today]) { days[today] = cachedToday; await dset(base + "days/" + today, cachedToday); }
    cacheSet("days", days); cacheSet("since", since); cacheSet("jumpSeen", jumpSeen);
    for (const k of push) await dset(base + "plans/" + k, plans[k]);
    for (const k of cpush) await dset(base + "cuts/" + k, cuts[k]);
    if (qpush) await dset(base + "meta/quarries", quarries);
    if (epush) await dset(base + "meta/experiment", experiment);
  }

  /* 맵·회차: 처음 연 주부터 끝난 주를 차례로 세어 다시 만든다. 온라인일 때만(오프라인은 캐시 값) */
  function derive() {
    if (!api.online || !since) { prog.pendingJump = null; return; }
    const thisMon = mondayOf(todayKey()), lastMon = addDays(thisMon, -7);
    let map = 1, round = 1, last = null;
    for (let mon = mondayOf(since); mon < thisMon; mon = addDays(mon, 7)) {
      const w = api.week(mon);
      let ending = false;
      if (!w.practice && w.result === "advance") {
        map++;
        if (map > MAPS) { map = 1; round++; ending = true; }
      }
      if (mon === lastMon) last = { monday: mon, result: w.result, ending };
    }
    prog = { map, round, pendingJump: last && jumpSeen !== last.monday ? last : null };
    cacheSet("progress", { map, round });
  }

  const api = {
    ready: null,
    online: false,
    todayKey,

    async recordToday(woke, line) {
      const k = todayKey();   // 누른 순간의 한국 날짜. 쓰기가 자정을 넘겨 끝나도 이 날로 간다
      line = Number(line);
      if (![1, 2, 3].includes(line)) throw new Error("line은 1|2|3");
      const rec = { woke: String(woke), line, savedAt: Date.now() };
      days[k] = rec;
      cacheSet("days", days);
      emit();
      if (api.online) await dset(base + "days/" + k, rec);
    },

    week(key) {
      const today = todayKey(), monday = mondayOf(key || today);
      let c2 = 0, c3 = 0, hatsLost = 0, lostOn = null, missing = false;
      const list = [];
      for (let i = 0; i < 6; i++) {   // 월~토만 판정. 일요일 기록은 결과에 들어가지 않는다
        const k = addDays(monday, i), rec = days[k], future = k > today;
        let line = hasLine(rec) && !future ? rec.line : null, inferred = false;
        // 빈 날 = 3선. db로 확인할 수 있을 때만, 처음 연 날 이후만
        if (line == null && k < today) {
          if (api.online && since && k >= since) { line = 3; inferred = true; }
          else if (!api.online) missing = true;
        }
        if (line === 2) { c2++; hatsLost++; }
        if (line === 3) c3++;
        const trampolineBreaks = lostOn == null && (c3 >= 1 || c2 >= 2);
        if (trampolineBreaks) lostOn = k;
        list.push({ key: k, dow: i + 1, line, inferred, future, hatLost: line === 2, trampolineBreaks });
      }
      const practice = monday < WEEK1;
      const finished = today >= addDays(monday, 6);
      return {
        monday, practice,
        weekNo: practice ? null : Math.floor((msOf(monday) - msOf(WEEK1)) / (7 * DAY_MS)) + 1,
        days: list, hatsLost,
        trampolineLostOn: lostOn, trampolineAlive: lostOn == null,
        result: !finished || missing ? "pending" : lostOn == null ? "advance" : "stay",
      };
    },

    trampolineFor(key) {
      key = key || todayKey();
      const week = api.week(key), lost = week.trampolineLostOn;
      if (lost == null || key < lost) return "intact";
      // 발밑에 깔고 튀는 연출은 처음 3선인 당일뿐. 두 번째 2선은 즉시 없어진다.
      return key === lost && week.days.find(d => d.key === lost).line === 3 ? "breaks-today" : "gone";
    },

    progress() {
      derive();
      return { map: prog.map, round: prog.round, pendingJump: prog.pendingJump ? Object.assign({}, prog.pendingJump) : null };
    },

    async markJumpSeen() {
      // 일요일에 눌러 본 점프면 다음 월요일에 다시 띄우지 않는다
      const today = todayKey(), pj = api.progress().pendingJump;
      jumpSeen = pj ? pj.monday : new Date(msOf(today)).getUTCDay() === 0 ? mondayOf(today) : jumpSeen;
      cacheSet("jumpSeen", jumpSeen);
      emit();
      if (api.online && jumpSeen) await dset(base + "meta/jumpSeen", { monday: jumpSeen });
    },

    onChange(fn) { fns.push(fn); },

    plan(key) { return plans[key] || null; },
    async savePlan(key, obj) {
      const rec = Object.assign({}, obj, { savedAt: Date.now() });
      // 책상은 {b, park}만 넘긴다. 아침 계획(am)은 morning.js가 넣은 것을 지우지 않고 이어 간다
      if (!("am" in rec) && plans[key] && plans[key].am) rec.am = plans[key].am;
      if (rec.am == null) delete rec.am;
      plans[key] = rec;
      cacheSet("plans", plans);
      if (api.online) await dset(base + "plans/" + key, rec);
    },
    quarries() { return (quarries.list || []).map(q => Object.assign({}, q)); },
    reviews() { return (quarries.reviews || []).map(q => Object.assign({}, q)); },
    async saveReviews(reviews) {
      quarries = Object.assign({}, quarries, { reviews, savedAt: Date.now() });
      cacheSet("quarries", quarries);
      if (api.online) await dset(base + "meta/quarries", quarries);
    },
    stairs() { return (quarries.stairs || []).map(q => Object.assign({}, q)); },
    async saveStairs(stairs) {
      quarries = Object.assign({}, quarries, { stairs: stairs.slice(-40), savedAt: Date.now() });
      cacheSet("quarries", quarries);
      emit();
      if (api.online) await dset(base + "meta/quarries", quarries);
    },
    experiment() { return experiment ? JSON.parse(JSON.stringify(experiment)) : null; },
    async saveExperiment(obj) {
      // 지울 때도 문서를 남겨(gone) 다른 기기의 옛 캐시가 되살리지 못하게 한다
      const rec = obj ? Object.assign({}, obj, { savedAt: Date.now() }) : { gone: 1, savedAt: Date.now() };
      experiment = obj ? rec : null;
      cacheSet("experiment", experiment);
      emit();
      if (api.online) await dset(base + "meta/experiment", rec);
    },
    async saveQuarries(list) {
      quarries = { list, reviews: quarries.reviews || [], stairs: quarries.stairs || [], savedAt: Date.now() };
      cacheSet("quarries", quarries);
      if (api.online) await dset(base + "meta/quarries", quarries);
    },
    cut(monday) { return cuts[monday] ? Object.assign({}, cuts[monday]) : null; },
    cuts() { return JSON.parse(JSON.stringify(cuts)); },
    async saveCut(monday, obj) {
      const rec = Object.assign({}, obj, { savedAt: Date.now() });
      cuts[monday] = rec;
      cacheSet("cuts", cuts);
      if (api.online) await dset(base + "cuts/" + monday, rec);
    },
    todayWoke() { const r = days[todayKey()]; return hasLine(r) ? { woke: r.woke, line: r.line } : null; },
    AM_WINDOW,
    morning(key) {
      const a = plans[key] && plans[key].am;
      if (!a || typeof a !== "object" || !Number.isFinite(a.at)) return null;
      return { at: a.at, g: String(a.g || "").slice(0, 140), blk: String(a.blk || "") };
    },
    morningOpen(key, now) {
      key = key || todayKey();
      const a = api.morning(key);
      if (!a || !a.g.trim() || keyOf(a.at) !== key) return false;
      const m = Math.floor(((a.at + KST_MS) % DAY_MS) / 6e4);
      if (m < AM_WINDOW[0] || m >= AM_WINDOW[1]) return false;
      return now == null || keyOf(now) === key;   // 지난 날의 계획으로 오늘 QR을 열지 않는다
    },
    async refreshPlan(key) {
      if (!api.online) return false;
      const remote = await dget(base + "plans/" + key), local = plans[key];
      if (!remote || (local && (local.savedAt || 0) >= (remote.savedAt || 0))) return false;
      plans[key] = remote; cacheSet("plans", plans);
      return true;
    },
  };

  api.ready = withTimeout(connect(), 5000)
    .catch(() => { gaveUp = true; api.online = false; db = null; })
    .then(emit);

  return api;
})();
