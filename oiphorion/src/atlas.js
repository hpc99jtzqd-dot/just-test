/* 장소별 표식. 흑백 선과 채움 두 단계로 선택·완료 상태에서도 모양을 유지한다. */
const atlasMarks = {
  dawn:'<path d="M2 17h20M6 21h12M12 3v3M2 8l3 2m17-2-3 2M7 17a5 5 0 0 1 10 0"/>',
  morning:'<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  lunch:'<path d="M3 9h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zm14 1h2a3 3 0 0 1 0 6h-2M7 6q-2-2 0-4m5 4q-2-2 0-4M2 21h18"/>',
  afternoon:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1m6 0 4-1"/>',
  evening:'<path d="M2 15h20M2 19h6m3 0h8M6 15a6 6 0 1 1 12 0M12 2v3M3 6l2 2m16-2-2 2"/>',
  hobby:'<path d="m12 1 2.5 7.5L22 11l-7.5 2.5L12 21l-2.5-7.5L2 11l7.5-2.5ZM20 16v6m-3-3h6"/>',
  closing:'<path d="M20 15A9 9 0 0 1 9 3a9.3 9.3 0 1 0 11 12ZM17 2v7m-3.5-3.5h7"/>',
  camp:'<path d="M10 3 22 21H2L14 3M7 21l5-8 5 8M3 7h4M5 5v4"/>',
  sunday:'<path d="m1 21 10-13 6 8 2-3 4 8ZM11 8V1l7 2-7 2M7 14l3 1 2-2 3 2"/>',
  minimum:'<path d="M3 20q14-4 15-13M8 17Q1 6 21 3q2 18-13 14Z"/>'
};
const atlasIcon=id=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+atlasMarks[id]+'</svg>';
const vistaButton=document.getElementById('vista');
function vistaMode(on){
  document.body.classList.toggle('vista',on);
  vistaButton.setAttribute('aria-pressed',String(on));
  vistaButton.title=on?'지도 조작부 보이기':'풍경만 보기';
  vistaButton.setAttribute('aria-label',vistaButton.title);
  if(!VW.land) {
    sizeStage();
    setCamera();
    if(!walking) DW.yaw=DW.goal=idleYaw(DW.x,DW.z);
    if(!gl){buildOverlay();placeDwarfSVG(DW.x,DW.z,DW.hop,DW.sq);}
    render();
  }
  if(!on){
    if(sceneMode==='day'){buildOverlay();decorate();revealStop();}
    else WEEK.refresh();
  }
}
vistaButton.addEventListener('click',()=>vistaMode(!document.body.classList.contains('vista')));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.body.classList.contains('vista'))vistaMode(false);
});
function revealStop(){
  const item=nodesEl.querySelector('.sel');
  if(!item||nodesEl.scrollWidth<=nodesEl.clientWidth)return;
  nodesEl.scrollLeft=item.offsetLeft+(item.offsetWidth-nodesEl.clientWidth)/2;
}

/* 한 번 그려 두는 360° 배경. 방위각이 한 바퀴 돌 때 산등성이와 구름이 이어진다.
   지형을 걷는 레이에 기하를 더하지 않고 하늘 색을 한 번 읽는다. */
function horizonAtlas(){
  const c=document.createElement('canvas'), w=c.width=2048,h=c.height=256;
  const ctx=c.getContext('2d',{alpha:false});
  let seed=317;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const polygon=(color,pts)=>{
    ctx.fillStyle=color;ctx.beginPath();
    for(const [x,y] of pts)ctx.lineTo(x,y);
    ctx.closePath();ctx.fill();
  };
  const grad=ctx.createLinearGradient(0,0,0,h);
  for(const [t,col] of [[0,'#2581c1'],[.45,'#66bbdd'],[.8,'#ffe1b8'],[1,'#fef7dd']])grad.addColorStop(t,col);
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
  // 구름의 밝은 윗선과 보랏빛 밑면
  function oval(x,y,rx,ry,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI);ctx.fill();
  }
  for(let i=0;i<23;i++){
    const x=rnd()*w,y=48+rnd()*155,s=.35+rnd()*.9;
    const puffs=Array.from({length:20},()=>{const t=rnd()*2-1;return [t*72,8+rnd()*17,3+rnd()*29*(1-t*t)]});
    for(const shift of [-w,0,w]){
      const X=x+shift;
      if(X< -130||X>w+130)continue;
      for(const [dx,rx,ry] of puffs)oval(X+dx*s,y-ry*.72*s,rx*s,ry*s,'#fff9e8');
      for(const [dx,rx,ry] of puffs)oval(X+(dx+4)*s,y-ry*.36*s,rx*s,ry*.64*s,'#d5e6e9');
      oval(X,y+4*s,95*s,4*s,'#fffae8');
    }
  }
  // 선으로 이어진 산맥, 볕을 받는 사면, 설선과 마지막 전나무 숲
  for(let row=0;row<3;row++){
    const N=[17,21,29][row],span=w/N,base=[218,229,242][row];
    const peaks=Array.from({length:N},(_,i)=>[span*(i+.15+.65*rnd()),base-(1-.21*row)*(20+rnd()*43)]);
    const point=i=>[peaks[(i+N)%N][0]+Math.floor(i/N)*w,peaks[(i+N)%N][1]];
    for(let i=-1;i<=N;i++){
      const [x,y]=point(i),[a]=point(i-1),[b]=point(i+1);
      const left=(x+a)*.5,right=(x+b)*.5;
      const shadow=['#75a1b9','#52879a','#346c74'][row],sun=['#bbced2','#81adb0','#548986'][row];
      const edge=[[x,y],[x-4,y+13],[x+6,y+20],[x-9,base],[x+12,h]];
      polygon(shadow,[[left,h],[left,base],[x,y],[right,base],[right,h]]);
      polygon(sun,[[left,h],[left,base],...edge]);
      if(row===0){
        polygon('#f6f3e5',[[x,y],[x+(right-x)*.55,y+(base-y)*.55],[x+6,y+12],[x+3,y+17],[x-3,y+12],[x-10,y+19],[x-9,y+13],[x+(left-x)*.68,y+(base-y)*.68]]);
      }
    }
  }
  for(let x=0;x<w;x+=1.5){
    const y=234+5*Math.sin(x*Math.PI*24/w)+9*Math.sin(x*Math.PI*14/w),s=2+rnd()*6;
    polygon('#295b5b',[[x-2,y],[x,y-s],[x+2,y],[x+2,h],[x-2,h]]);
  }
  for(let k=0;k<12;k++){
    const x=55+k*166,y=85+83*rnd();
    ctx.strokeStyle='#345f77';ctx.lineWidth=1.15;
    for(let i=0;i<4;i++){
      const X=x+i*10,Y=y-4*i+rnd()*10;
      ctx.beginPath();ctx.moveTo(X-4,Y-1);ctx.quadraticCurveTo(X-1,Y-1,X,Y+2);
      ctx.quadraticCurveTo(X+2,Y-2,X+4,Y-2);ctx.stroke();
    }
  }
  return c;
}

/* WebGL을 쓸 수 없는 기기에도 같은 산맥과 세 갈래 길을 남긴다. */
function valleyDrawing(w,h){
  const grove=(x,y,s)=>`<g transform="translate(${w*x} ${h*y}) scale(${s})">
    <ellipse cy="4" rx="33" ry="7" fill="#426d54" opacity=".24"/>
    <use href="#fir" x="-20" y="-37" fill="#407365"/>
    <use href="#fir" transform="translate(3 -65) scale(1.55)" fill="#21534d"/>
    <use href="#fir" x="19" y="-36" fill="#618952"/>
  </g>`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 640 480" preserveAspectRatio="none">
    <path fill="#a3d2d9" d="M0 0H640V140H0Z"/>
    <circle cx="390" cy="85" r="30" fill="#fff5c3"/>
    <path fill="#86aeab" d="M0 125 89 60 178 130 235 92 270 105 347 46 448 126 523 83 640 125V200H0Z"/>
    <path fill="#fffbe7" d="M301 81 347 46 390 80 352 62 355 74 337 65Z"/>
    <path fill="#467c73" d="M0 96Q122 139 224 116T414 126L640 94V205H0Z"/>
    <path fill="#a6bf72" d="M0 146Q100 106 241 134T640 120V220H0Z"/>
    <path fill="#c7d88c" d="M0 155Q215 205 389 155T640 173V480H0Z"/>
    <path fill="#aac975" d="M0 259Q115 190 293 323T640 293V480H0Z"/>
    <path fill="#85b273" d="M0 313Q290 442 640 311V480H0Z"/>
    <path fill="#658f68" d="M0 354Q222 473 640 379V480H0Z"/>
  </svg>`+[[.07,.68,1],[.22,.78,.72],[.8,.78,1],[.94,.58,.65],[.28,.38,.7],[.72,.33,.58],[.12,.93,1.5],[.92,.95,1.3]].map(([x,y,s])=>grove(x,y,s*Math.min(1.25,w/640))).join('');
}
