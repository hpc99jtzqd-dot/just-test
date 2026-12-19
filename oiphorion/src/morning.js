/* ───── 아침 계획 → 알라미 QR ─────
   민(2026-12-19): "모바일에서 알라미로 QR을 찍을 수 있게. 오전에 하루 계획을 세워야 QR이 나온다."
   흐름: 폰에서 알라미가 울린다(미션: QR/바코드) → PC에서 오이포리온을 연다(아침이면 이 화면이 먼저 뜬다)
         ① 일어났다(오늘 기상 = 누른 시각) ② 오늘 남길 것 한 줄 + 칸마다 한 줄 → 계획 세움 ③ QR이 뜬다 → 폰의 알라미로 찍는다.
   - QR 내용은 고정이다(ALARM_QR, tools/make-alarm-qr.cjs). 알라미는 등록한 코드와 같은지만 본다.
   - QR은 JOURNEY.morningOpen(오늘)일 때만 그린다: 그날 04:00~12:00(JOURNEY.AM_WINDOW)에 세운 계획이 있어야 한다.
   - 알라미에 등록할 때만 계획 없이 QR을 보인다. 아침 창 안에서는 등록용 QR도 숨긴다(계획을 건너뛰는 길이 되므로).
   - 계획은 책상 계획 문서에 들어간다(DESK.applyMorning): 칸마다 한 줄 = 그 칸의 조각, 남길 것 = 고른 칸 조각의 g.
   - 1·2·3선, 모자, 트램펄린 규칙은 바꾸지 않는다. '일어났다'는 머리말 '방금 일어났다'와 같은 기록이다.
   - 열리는 때: 주소 #plan, 머리말의 아침 띠(#amStrip), 아침 창에 오늘 계획이 없으면 하루 한 번 저절로(oi.am.auto).
     자동 시험(navigator.webdriver)에서는 저절로 열지 않는다(다른 시험의 화면을 덮지 않게).
   이 파일은 desk.js·quarry.js·experiment.js 뒤, map.js 앞에 온다(map.js의 것은 부를 때만 쓴다). 클래스 이름은 am-로 시작한다. */
const MORNING=(()=>{
  const $=id=>document.getElementById(id);
  const ov=$("amOv"), box=$("amBody"), strip=$("amStrip");
  const SKIP=new Set(["dawn","lunch","hobby","closing","camp","sunday"]);   // 계획을 적을 칸이 아닌 것
  const LINE=["","1선","2선","3선"];
  const nowMin=()=>{ const d=new Date(Date.now()+9*36e5); return d.getUTCHours()*60+d.getUTCMinutes(); };
  const inWindow=()=>{ const m=nowMin(); return m>=JOURNEY.AM_WINDOW[0]&&m<JOURNEY.AM_WINDOW[1]; };
  const today=()=>JOURNEY.todayKey();
  const opened=()=>JOURNEY.morningOpen(today(),Date.now());
  let editing=false, regOpen=false, warn="", origin=null, ready=false, view="", unlocking=false;

  /* 오늘 무언가를 적을 수 있는 칸: 켜져 있고, 끝나기까지 30분 이상 남은 것 */
  function blocks(){
    if(!isToday()) return [];
    const n=nowMin();
    return PLAN.filter(b=>!SKIP.has(b.id)&&!b.fixed&&!(b.only3&&state.line!==3)&&!isOff(b))
      .map(b=>{ const [s,e]=b.when(state.W); return {b,s,e}; })
      .filter(x=>x.e>x.s&&x.e-Math.max(x.s,n)>=30);
  }
  const has=id=>{ const p=JOURNEY.plan(today()), bp=p&&p.b&&p.b[id]; return bp&&Array.isArray(bp.p)?bp.p.filter(x=>x&&!x.r):[]; };

  /* QR: 모듈 행렬을 가로 줄 단위 경로로. 둘레 여백 4칸, 흰 바탕.
     --n(한 변의 칸 수)을 넘겨 CSS가 칸 하나를 정수 픽셀로 그리게 한다(칸 폭이 고르면 카메라가 더 잘 읽는다) */
  function qrSvg(label){
    const R=ALARM_QR.rows, n=R.length, q=4, N=n+2*q; let d="";
    R.forEach((row,y)=>{ for(let x=0;x<n;){ if(row[x]!=="1"){ x++; continue; } let k=x; while(k<n&&row[k]==="1") k++; d+="M"+(x+q)+" "+(y+q)+"h"+(k-x)+"v1h-"+(k-x)+"z"; x=k; } });
    return '<svg class="am-qr" style="--n:'+N+'" viewBox="0 0 '+N+' '+N+'" shape-rendering="crispEdges" role="img" aria-label="'+label+'"><rect width="'+N+'" height="'+N+'" fill="#fff"/><path d="'+d+'" fill="#000"/></svg>';
  }

  /* 세 걸음: 일어남 · 계획 · QR. 끝낸 걸음은 먹 점, 지금 걸음은 해 점, 남은 걸음은 테 점(DESIGN.md 점·선·면).
     unlock = 계획을 막 세워 QR이 열린 때 한 번만 선을 그어 QR 점에 닿게 한다. submit 뒤 같은 차례에 이어지는 sync()의
     다시 그리기만 그 움직임을 이어 받고(unlocking), 그 뒤의 다시 그리기(기록 변경 · 1분마다)는 움직이지 않는다 */
  const STEPS=["일어남","계획","QR"];
  function pathHTML(k,unlock){
    return '<ol class="am-path'+(unlock?' am-unlock':'')+'" aria-label="아침 순서">'+STEPS.map((t,i)=>
      '<li'+(i+1<k?' data-s="done"':i+1===k?' data-s="now" aria-current="step"':'')+'>'+t+'</li>').join("")+'</ol>';
  }

  /* 오늘을 고르고, 지금 시각을 오늘 기상으로 적는다(머리말의 '방금 일어났다'와 같은 길) */
  function goToday(){ if(!isToday()){ const b=document.querySelector('#days button[data-today]'); if(b) b.click(); } }
  function wakeNow(){
    goToday(); const hm=hhmm(nowMin());
    wokeEl.value=hm; wokeEl.dispatchEvent(new Event("input",{bubbles:true}));   // 갈림길을 다시 판정한다(state.line)
    return Promise.resolve(JOURNEY.recordToday(hm,state.line)).catch(e=>console.error(e));
  }

  function meta(){
    const d=new Date(Date.parse(today()+"T00:00:00Z")), w=JOURNEY.todayWoke();
    return (d.getUTCMonth()+1)+"월 "+d.getUTCDate()+"일 "+DAY_NAMES[d.getUTCDay()]+"요일"+(w?" · "+w.woke+" 일어남 · "+LINE[w.line]:"");
  }

  function wakeHTML(){
    return '<section class="am-step am-wake"><div class="am-clock"><p class="am-now">'+hhmm(nowMin())+'</p>'+
      '<p class="am-goal">목표 <b>'+esc(wakeEl.value||"07:30")+'</b></p></div>'+
      '<button type="button" class="dk-btn dk-go am-go" data-am="wake">일어났다</button></section>';
  }

  function formHTML(){
    const a=JOURNEY.morning(today()), list=blocks(), main=(a&&a.blk&&list.some(x=>x.b.id===a.blk))?a.blk:(list[0]?list[0].b.id:"");
    const rows=list.map(({b,s,e})=>{ const p=has(b.id), id=b.id;
      const field=p.length
        ?'<span class="am-has">'+esc(p.slice(0,2).map(x=>x.t||"이름 없는 조각").join(" · "))+(p.length>2?" 외 "+(p.length-2)+"개":"")+'</span>'
        :'<input name="t-'+id+'" maxlength="120" placeholder="무엇을" autocomplete="off" aria-label="'+esc(b.name)+'에 할 일">';
      return '<div class="am-row"><label class="am-pick"><input type="radio" name="main" value="'+id+'"'+(id===main?" checked":"")+'>'+
        '<span class="am-bn"><b>'+esc(b.name)+'</b><span class="am-tm">'+hhmm(Math.max(s,Math.min(nowMin(),e)))+'–'+hhmm(e)+'</span></span></label>'+field+'</div>'; }).join("");
    return '<form class="qr-form am-form" id="amForm" novalidate>'+
      '<label class="am-g"><span class="am-k">오늘 남길 것<small>하루 끝에 손 밖에 서 있을 것 하나</small></span><input id="amG" name="g" maxlength="140" autocomplete="off" placeholder="예: 공수1 10.4 연습문제 3개 풀이" value="'+esc(a?a.g:"")+'"></label>'+
      (list.length?'<fieldset class="am-blocks"><legend><span>칸마다 한 줄</span><small><i></i>남길 것을 할 칸</small></legend>'+rows+'</fieldset>':'<p class="qr-soft">오늘 남은 칸이 없다. 남길 것만 적는다.</p>')+
      '<p class="qr-warn am-warn" role="alert">'+esc(warn)+'</p>'+
      '<button type="submit" class="dk-btn dk-go am-go">계획 세움</button></form>';
  }

  function qrHTML(){
    const a=JOURNEY.morning(today()), b=a&&a.blk&&byId(a.blk);
    return '<section class="am-step am-open">'+qrSvg("알라미로 찍을 QR")+
      '<div class="am-cap"><p class="am-lead">알라미로 찍는다</p><p class="qr-soft am-far">PC 화면에 띄워 찍는다.</p>'+
      '<p class="am-plan"><span>남길 것</span><b>'+esc(a.g)+'</b>'+(b?'<small>'+esc(b.name)+'</small>':'')+'</p>'+
      '<div class="qr-actions">'+(b&&win(b)?'<button type="button" class="dk-btn dk-go" data-am="desk">책상 펴기</button>':'')+'<button type="button" class="dk-btn" data-am="edit">계획 고치기</button></div></div></section>';
  }
  const win=b=>{ if(!b||!b.when) return null; const [s,e]=b.when(state.W); return e>s?[s,e]:null; };

  function regHTML(){
    const done=store.get("oi.am.reg")==="1";
    if(inWindow()) return done?'':'<p class="am-reg-note">등록용 QR은 12:00 뒤에 보인다.</p>';
    return '<section class="am-reg"><h3>알라미에 등록'+(done?'<small>등록함</small>':'<small>처음 한 번</small>')+'</h3>'+
      (regOpen
        ?'<div class="am-regbox">'+qrSvg("알라미에 등록할 QR")+'<div class="am-cap"><ol class="am-steps"><li>알라미에서 알람을 만들고 미션을 QR/바코드로 고른다</li><li>이 QR을 찍어 등록한다</li><li>알람 시각은 목표 기상('+esc(wakeEl.value||"07:30")+')과 같게 둔다</li></ol>'+
          '<div class="qr-actions"><button type="button" class="dk-btn dk-go" data-am="regdone">등록했음</button></div></div></div>'
        :'<div class="qr-actions"><button type="button" class="dk-btn" data-am="reg">등록할 QR 보기</button></div>')+'</section>';
  }

  function render(){
    $("amMeta").textContent=meta();
    const open=opened(), was=view; let path="", h;
    if(open&&!editing){ if(was==="form"){ unlocking=true; setTimeout(()=>{ unlocking=false; },0); } view="qr"; path=pathHTML(3,unlocking); h=qrHTML(); }
    else if(!inWindow()&&!editing){ view="info"; h='<section class="am-step am-info"><p class="qr-lead">아침 04:00~12:00에 오늘 계획을 세우면 QR이 나온다.</p></section>'; }
    else if(!JOURNEY.todayWoke()){ view="wake"; path=pathHTML(1); h=wakeHTML(); }
    else { view="form"; path=pathHTML(2); h=formHTML(); }
    h=path+'<p class="qr-msg" tabindex="-1" id="amMsg"></p>'+h;
    if(!(open&&!editing)) h+=regHTML();
    box.innerHTML=h;
  }

  function open(trigger){
    origin=trigger||null; editing=false; warn=""; regOpen=false; goToday();
    if(typeof closeScroll==="function"&&!document.getElementById("overlay").hidden) closeScroll();
    ov.hidden=false; ov.scrollTop=0; render();
    const f=box.querySelector("#amG:not([value]), #amG[value=''], [data-am=wake]"); (f||$("amClose")).focus({preventScroll:true});
  }
  function close(){ if(ov.hidden) return; ov.hidden=true; editing=false; if(origin&&origin.isConnected) origin.focus({preventScroll:true}); }

  async function submit(form){
    const fd=new FormData(form), g=String(fd.get("g")||"").trim(), main=String(fd.get("main")||""), list=blocks();
    warn=!g?"남길 것을 한 줄 적는다.":(list.length&&!main?"남길 것을 할 칸을 고른다.":"");
    if(warn){ const w=form.querySelector(".am-warn"); w.textContent=warn; (g?form.querySelector('[name=main]'):form.querySelector("#amG")).focus(); return; }
    const prev=JOURNEY.morning(today()), at=prev&&opened()?prev.at:Date.now();   // 고쳐도 처음 연 시각은 그대로
    const rows=list.map(({b})=>({id:b.id,t:String(fd.get("t-"+b.id)||"")}));
    await DESK.applyMorning({g,rows,main,am:{at,g:g.slice(0,140),blk:main}});
    editing=false; warn=""; render(); sync(); if(typeof decorate==="function") decorate();
    const m=$("amMsg"); if(m){ m.textContent=opened()?"":"아침 시간(04:00~12:00) 밖이라 QR은 열리지 않는다. 계획은 남겼다."; if(m.textContent) m.focus({preventScroll:true}); }
  }

  box.addEventListener("submit",e=>{ e.preventDefault(); if(e.target.id==="amForm") submit(e.target); });
  box.addEventListener("click",e=>{ const b=e.target.closest("[data-am]"); if(!b) return; const act=b.dataset.am;
    if(act==="wake"){ b.disabled=true; wakeNow().then(()=>{ render(); sync(); const g=$("amG"); if(g) g.focus(); }); }
    else if(act==="edit"){ editing=true; render(); const g=$("amG"); if(g) g.focus(); }
    else if(act==="desk"){ const a=JOURNEY.morning(today()); close(); if(a&&a.blk) DESK.open(a.blk); }
    else if(act==="reg"){ regOpen=true; render(); }
    else if(act==="regdone"){ store.set("oi.am.reg","1"); regOpen=false; render(); sync(); } });
  $("amClose").addEventListener("click",close);
  ov.addEventListener("click",e=>{ if(e.target===ov) close(); });
  document.addEventListener("keydown",e=>{ if(!ov.hidden&&e.key==="Escape") close(); });

  /* 머리말의 아침 띠. 아침 창에 계획이 없으면 하루 한 번 저절로 연다 */
  function sync(){
    const open=opened(), w=inWindow(), a=JOURNEY.morning(today());
    let k="", h="";
    // 덩이 띠와 같은 한 줄: 점 · 상태 · 판 이름 단추. 점은 해(계획 전 = 지금 할 일) · 먹(열림) · 테(미등록)
    if(w&&!open){ k="plan"; h='<span class="am-text">알라미 QR 잠김</span><button type="button">아침 계획</button>'; }
    else if(w&&open){ k="open"; h='<span class="am-text">남길 것 · '+esc(a.g)+'</span><button type="button">QR</button>'; }
    else if(store.get("oi.am.reg")!=="1"){ k="reg"; h='<span class="am-text">알라미 QR 미등록</span><button type="button">등록</button>'; }
    strip.hidden=!k; strip.dataset.k=k; strip.innerHTML=h;
    // 열려 있으면 시각·상태를 새로. 적던 양식은 지우지 않는다(다른 기기에서 계획이 서서 QR이 열린 때만 바꾼다)
    if(!ov.hidden&&(view!=="form"||(open&&!editing))&&!(view==="qr"&&editing)) render();
    if(ready&&k==="plan"&&ov.hidden&&!document.hidden&&!navigator.webdriver&&store.get("oi.am.auto")!==today()){ store.set("oi.am.auto",today()); open(); }
  }
  strip.addEventListener("click",e=>{ const b=e.target.closest("button"); if(b) open(b); });

  JOURNEY.ready.then(()=>{ ready=true; JOURNEY.onChange(sync); sync();
    if(location.hash==="#plan"&&ov.hidden) open();
    // 다른 기기(폰)에서 세운 계획을 받아 온다
    Promise.resolve(JOURNEY.refreshPlan(today())).then(ch=>{ if(ch) sync(); }).catch(()=>{});
  });
  window.addEventListener("hashchange",()=>{ if(location.hash==="#plan") open(); });
  document.addEventListener("visibilitychange",()=>{ if(document.hidden) return;
    Promise.resolve(JOURNEY.refreshPlan(today())).catch(()=>{}).then(()=>sync()); });
  setInterval(sync,60000);

  return { open, close, sync, opened };
})();
