/* ── 루틴 일곱 장(../routines)을 오이포리온 안에서 연다: 안내판의 루틴 띠(#rtStrip) · 루틴 화면(#rtOv) ──
   계약
   - 각 장의 원본은 routines/<이름>/src.html이다. build.py가 들여쓰기를 걷어 RT_PAGES에 문자열로 넣는다.
     글꼴(<!--@FONT@-->)과 토큰(<!--@TOKENS@-->)은 넣지 않는다. 열 때 이 페이지의 'Oi Sans' @font-face와 RT_TOKENS를 채운다
     (580KB 글꼴을 일곱 번 싣지 않으려는 것).
   - 한 번에 한 장만 iframe(srcdoc)으로 띄운다. 닫거나 다른 장으로 가면 지운다(숨은 장의 시계가 돌지 않게).
     srcdoc은 이 페이지와 출처가 같아서 기록은 같은 localStorage의 rt.<이름>.* 키에 그대로 남는다.
   - 열리는 때: 주소 #rt(목록의 첫 장) · #rt-<이름>, 루틴 띠의 단추. 장 안의 ../<이름>/index.html 고리는 그 장으로 바꿔 연다. */
const RT_PAGES = __RT_PAGES__;
const RT_TOKENS = __RT_TOKENS__;
const RT_HUB = (() => {
  const LIST = [["kitchen","밥"],["body","몸"],["reading","읽기"],["writing","쓰기"],["yoga","요가"],["oracle","밤 카드"],["sleep","잠"]];
  const $ = id => document.getElementById(id);
  const ov = $("rtOv"), tabs = $("rtTabs"), frameBox = $("rtFrame"), strip = $("rtStrip");
  let cur = "", trigger = null, fontCss = null;
  // 지금 시각(한국)에 맞는 장: 아침 04:00~10:00 밥, 밤 22:00~23:30 요가, 23:30~04:00 잠. 그 밖에는 고르지 않는다
  const nowName = () => {
    const m = Math.floor(((Date.now() + 9 * 36e5) % 864e5) / 6e4);
    return m >= 240 && m < 600 ? "kitchen" : m >= 1320 && m < 1410 ? "yoga" : (m >= 1410 || m < 240) ? "sleep" : "";
  };
  function font() {
    if (fontCss != null) return fontCss;
    fontCss = "";
    for (const sh of document.styleSheets) {
      let rules; try { rules = sh.cssRules; } catch (e) { continue; }
      for (const r of rules) if (r instanceof CSSFontFaceRule && /Oi Sans/.test(r.style.getPropertyValue("font-family"))) { fontCss = r.cssText; return fontCss; }
    }
    return fontCss;
  }
  function paintTabs() {
    const now = nowName();
    tabs.innerHTML = LIST.map(([n, t]) => '<button type="button" data-rt="' + n + '" aria-pressed="' + (n === cur) + '"' + (n === now ? ' data-now="1"' : "") + ">" + t + "</button>").join("");
  }
  function show(name) {
    if (!RT_PAGES[name]) name = LIST[0][0];
    cur = name; paintTabs();
    frameBox.textContent = "";
    const f = document.createElement("iframe");
    f.title = LIST.find(x => x[0] === name)[1];
    f.setAttribute("allow", "fullscreen");
    f.srcdoc = RT_PAGES[name].replace("<!--@FONT@-->", () => "<style>" + font() + "</style>").replace("<!--@TOKENS@-->", () => "<style>" + RT_TOKENS + "</style>");
    f.addEventListener("load", () => {
      const d = f.contentDocument; if (!d) return;
      d.addEventListener("click", e => {
        const a = e.target.closest && e.target.closest("a[href]"); if (!a) return;
        const m = /(?:^|\/)([a-z]+)\/index\.html$/.exec(a.getAttribute("href") || "");
        if (m && RT_PAGES[m[1]]) { e.preventDefault(); show(m[1]); }
        else if (/^(\.\.\/)?index\.html$/.test(a.getAttribute("href") || "")) { e.preventDefault(); close(); }
      });
      d.addEventListener("keydown", e => { if (e.key === "Escape" && !e.defaultPrevented && d.activeElement === d.body) close(); });
    });
    frameBox.appendChild(f);
  }
  function open(name, from) {
    trigger = from || document.activeElement;
    ov.hidden = false; document.body.classList.add("rt-open");
    show(name || nowName() || cur || LIST[0][0]);
    const b = tabs.querySelector('[aria-pressed="true"]'); if (b) b.focus({ preventScroll: true });
  }
  function close() {
    if (ov.hidden) return;
    ov.hidden = true; document.body.classList.remove("rt-open"); frameBox.textContent = ""; cur = "";
    if (/^#rt/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search);
    if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
  }
  function sync() {
    const now = nowName();
    strip.innerHTML = '<span class="rt-text">루틴</span>' + LIST.map(([n, t]) => '<button type="button" data-rt="' + n + '"' + (n === now ? ' data-now="1"' : "") + (t.length > 2 ? ' aria-label="' + t + '"' : "") + ">" + t.split(" ").pop() + "</button>").join("");
  }
  strip.addEventListener("click", e => { const b = e.target.closest("[data-rt]"); if (b) open(b.dataset.rt, b); });
  tabs.addEventListener("click", e => { const b = e.target.closest("[data-rt]"); if (b && b.dataset.rt !== cur) show(b.dataset.rt); });
  $("rtClose").addEventListener("click", close);
  ov.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); close(); } });
  const route = () => { const m = /^#rt(?:-([a-z]+))?$/.exec(location.hash); if (m) open(m[1] && RT_PAGES[m[1]] ? m[1] : ""); };
  window.addEventListener("hashchange", route);
  sync(); route();
  setInterval(() => { if (!document.hidden) sync(); }, 6e5);  // 10분마다 '지금' 점만 다시 놓는다
  return { open, close, opened: () => !ov.hidden, current: () => cur };
})();
