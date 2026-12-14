/* 오이포리온. 지도와 회전 보기에서 같은 거리 함수와 채색을 쓴다.
   발이 원점, 앞은 +Z, +X는 소년의 왼쪽. 모자와 장비는 여정의 상태를 그대로 따른다.
   몸짓 = 걸음 위상(rad) · 걸음 크기(0 서 있음, 1 걷기, 1.4 뛰기) · 기지개(0~1) · 고개 돌림(rad).
   boyJoints()가 몸짓을 관절 각도의 cos·sin으로 풀어 uJ[6]으로 넘긴다. 셰이더는 픽셀마다 삼각함수를 다시 구하지 않고
   (SwiftShader에서 꽤 비싸다), 거리 함수 안에서는 회전을 cos·sin 곱으로만 한다. 이 글을 쓰는 셰이더는 main 첫 줄에서 boyPose()를 부른다. */
function boyJoints(ph,w,st,hy){
  const run=Math.min(1,Math.max(0,(w-1)/.4)), s=Math.sin(ph), c=Math.cos(ph), cs=a=>[Math.cos(a),Math.sin(a)];
  // 허벅지: 왼쪽이 앞으로 나갈 때 오른쪽은 뒤로. 무릎은 다리가 앞으로 넘어오는 동안(흔들리는 다리) 굽는다
  const th=w*(.36+.06*run)*s, kl=w*(.10+(.62+.45*run)*Math.max(0,c)), kr=w*(.10+(.62+.45*run)*Math.max(0,-c));
  // 팔은 같은 쪽 다리와 반대로 흔든다. 서 있을 때도 왼팔은 살짝 앞, 오른팔은 살짝 뒤
  const sw=w*(.40+.22*run)*s, aL=-sw+.22*st+.06, aR=sw+.22*st-.05;
  // 팔꿈치: 뛸수록 굽히고, 기지개를 켤 땐 쭉 편다. 기지개는 팔을 머리 위로(2.62rad) 들고 고개를 젖힌다
  const el=(.10+.85*run)*(1-st)-.42*st, rs=2.62*st, hp=.40*st;
  const lean=.05*Math.min(w,1)+.08*run-.09*st;  // 걸을수록 앞으로, 기지개는 뒤로 젖힌다
  return new Float32Array([...cs(th),...cs(kl),...cs(kr),...cs(aL),...cs(aR),...cs(el),...cs(rs),...cs(hy),...cs(hp),w,st,lean,0,0,0]);
}
const BOY_GLSL = `
float sdBox(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float sdCone(vec3 p,vec2 c,float h){vec2 q=h*vec2(c.x/c.y,-1.);vec2 w=vec2(length(p.xz),p.y);vec2 a=w-q*clamp(dot(w,q)/dot(q,q),0.,1.);vec2 b=w-q*vec2(clamp(w.x/q.x,0.,1.),1.);float k=sign(q.y);float d=min(dot(a,a),dot(b,b));float s=max(k*(w.x*q.y-w.y*q.x),k*(w.y-q.y));return sqrt(d)*sign(s);}
vec3 rotY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);}
float sdCapCone(vec3 p,float h,float r1,float r2){vec2 q=vec2(length(p.xz),p.y),k1=vec2(r2,h),k2=vec2(r2-r1,2.*h);vec2 ca=vec2(q.x-min(q.x,q.y<0.?r1:r2),abs(q.y)-h);vec2 cb=q-k1+k2*clamp(dot(k1-q,k2)/dot(k2,k2),0.,1.);float s=(cb.x<0.&&ca.y<0.)?-1.:1.;return s*sqrt(min(dot(ca,ca),dot(cb,cb)));}
float sdEll(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float sdCap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r;}

uniform vec4 uJ[6];  /* boyJoints(): 허벅지·왼무릎·오른무릎·왼팔·오른팔·팔꿈치·팔 들기·고개 돌림·고개 젖힘의 (cos,sin), 걸음 크기, 기지개, 기울기 */
vec2 bpTh,bpArL,bpArR,bpKL,bpKR,bpEl,bpRs,bpHy,bpHp,bpYaw;float bpWalk,bpSt,bpLean,bpK;
vec3 tet(int i){return i==0?vec3(1.,-1.,-1.):i==1?vec3(-1.,-1.,1.):i==2?vec3(-1.,1.,-1.):vec3(1.);}
vec3 dwLocal(vec3 p){
  vec3 d=p-uDw.xyz,q=vec3(bpYaw.x*d.x-bpYaw.y*d.z,d.y,bpYaw.y*d.x+bpYaw.x*d.z)/uDw2.x;  /* rotY(d,-uDw.w): cos·sin은 boyPose에서 한 번 */
  q.y/=1.-uDw2.y*.14;q.xz/=1.+uDw2.y*.12;
  return q;
}
vec3 trLocal(vec3 q){
  vec3 t=q-vec3(0.,1.415,-.398);
  return vec3(t.x,.995*t.y+.10*t.z,-.10*t.y+.995*t.z);
}
vec2 turn2(vec2 v,float c,float s){return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
void boyPose(){
  bpTh=uJ[0].xy;bpKL=uJ[0].zw;bpKR=uJ[1].xy;bpArL=uJ[1].zw;bpArR=uJ[2].xy;bpEl=uJ[2].zw;
  bpRs=uJ[3].xy;bpHy=uJ[3].zw;bpHp=uJ[4].xy;bpWalk=uJ[4].z;bpSt=uJ[4].w;bpLean=uJ[5].x;
  bpYaw=vec2(cos(uDw.w),-sin(uDw.w));
  bpK=uDw2.x*min(1.-uDw2.y*.14,1.+uDw2.y*.12)*.925;  /* 소년 좌표 거리 → 세계 거리. 늘이거나 눌러도 거리를 부풀리지 않게 작은 쪽 배율 */
}
// 엉덩이(1.3) 위는 몸통·팔·머리·트램펄린이 함께 기운다
vec3 upperSpace(vec3 v){return vec3(v.x,v.y,v.z-bpLean*max(0.,v.y-1.3));}
vec3 headSpace(vec3 q){
  // 목(2.32)을 축으로 고개를 돌리고(둘러보기) 젖힌다(기지개)
  vec3 d=q-vec3(0.,2.32,.02);
  d.xz=turn2(d.xz,bpHy.x,bpHy.y);
  d.yz=turn2(d.yz,bpHp.x,bpHp.y);
  d-=vec3(0.,.33,.039);
  vec3 a=vec3(.995396*d.x-.095853*d.z,d.y,.095853*d.x+.995396*d.z)/1.07;  /* rotY(d,.096) */
  a.yz=turn2(a.yz,.997,.079);
  a.xy=turn2(a.xy,.998,.061);
  return a;
}
// 윗부분이 뒤로 쏠리고 이마 쪽은 낮게 부푼 천 모자. 챙은 얇게 말아 올린다.
float boyCap(vec3 a){
  // 앞을 조금 들어 올려 위에서 내려다보는 지도 카메라에서도 눈썹이 챙 밑으로 보이게 한다
  a.y-=.03+.072*a.z;
  vec3 r=a-vec3(.012,.438,-.066);
  r.y-=.025*r.x-.026*r.z;
  float top=sdEll(r,vec3(.551,.285,.52));
  float front=sdEll(r-vec3(-.009,-.059,.243),vec3(.53,.185,.399));
  float crown=smin(top,front,.044);
  crown=max(crown,-.264-r.y+.087*r.z-.161*r.x*r.x);
  vec3 b=a-vec3(0.,.237,.307);
  b.y+=.15*b.z+.259*b.x*b.x;
  float brim=sdEll(b,vec3(.439,.037,.289));
  float band=sdEll(a-vec3(0.,.25,-.023),vec3(.476,.07,.452));
  return min(crown,min(band,brim));
}
void nearer(inout vec2 h,float d,float id){if(d<h.x)h=vec2(d,id);}
vec3 coatSpace(vec3 v){
  return vec3(v.x,v.y,v.z-.07*(v.y-1.48));
}
// 어깨에서 본 팔의 쉬는 자세 좌표. 오른팔은 거울로 같은 식을 쓴다. 들어 올림(기지개) → 앞뒤 흔들기 순서로 되돌린다.
vec3 armSpace(vec3 c){
  vec3 u=vec3(abs(c.x),c.y,c.z)-vec3(.29,2.04,0.);
  u.xy=turn2(u.xy,bpRs.x,-bpRs.y);
  vec2 sw=c.x<0.?bpArR:bpArL;
  u.yz=turn2(u.yz,sw.x,sw.y);
  return u;
}
// 팔꿈치(.165,-.40,-.04)에서 아래팔을 굽힌다
vec3 foreSpace(vec3 u){u.yz=vec2(-.40,-.04)+turn2(u.yz-vec2(-.40,-.04),bpEl.x,bpEl.y);return u;}
// 다리의 쉬는 자세 좌표(오른다리는 거울). 엉덩이에서 허벅지를, 무릎에서 정강이를 되돌린다. mt는 허벅지 좌표
vec3 legSpace(vec3 v,out vec3 mt){
  float sd=v.x<0.?-1.:1.;
  vec3 d=vec3(abs(v.x),v.y,v.z+.34*v.x*(1.-min(bpWalk,1.)))-vec3(.15,1.3,0.);
  d.yz=turn2(d.yz,bpTh.x,sd*bpTh.y);
  mt=d+vec3(.15,1.3,0.);
  vec2 kn=sd>0.?bpKL:bpKR;
  d=mt-vec3(.18,.70,.025);
  d.yz=turn2(d.yz,kn.x,-kn.y);
  return d+vec3(.18,.70,.025);
}
/* 거리 함수는 머리(얼굴·머리카락·모자, boyHead)와 몸(옷·팔·다리·트램펄린, boyBody) 둘로 나뉜다.
   지도는 둘을 따로 걷는다(머리 둘레 구에 드는 광선만 머리를 계산). dwarf()는 둘을 합친 것. q = dwLocal(p) */
vec2 boyHead(vec3 q){
  vec3 v=q-vec3(0.,uDw3.y*.42+uDw3.z,0.);
  vec2 h=vec2(8.,22.);
  vec3 up=upperSpace(v),a=headSpace(up),m=vec3(abs(a.x),a.yz);
  if(a.y>-.6){
    // 납작한 뺨과 작게 좁아지는 턱
    vec3 f=(a-vec3(0.,.034,.012))/vec3(.389,.393,.354);
    f.x*=1.-.092*f.y;
    f=abs(f);
    f*=f*sqrt(f);  /* 지수 2.5의 초타원: pow 넷 대신 제곱근 셋과 pow 하나 */
    float jaw=pow(f.x+f.y+f.z,.4);
    nearer(h,(jaw-1.)*.334,22.);
    nearer(h,sdEll(a-vec3(0.,-.107,.345),vec3(.022,.036,.032)),22.);
    nearer(h,sdEll(m-vec3(.389,-.084,-.018),vec3(.091,.116,.085)),22.);
    // 머리 윗부분과 귀 양옆으로 뾰족하게 접히는 머리
    float hair=sdEll(a-vec3(0.,.106,-.153),vec3(.445,.411,.311));
    hair=min(hair,sdEll(a-vec3(0.,.287,-.016),vec3(.458,.254,.39)));
    vec3 lock=a-vec3(-.043,.229,.326);
    lock.xy=turn2(lock.xy,.96,.28);
    hair=min(hair,sdEll(lock,vec3(.285,.08,.078)));
    lock=a-vec3(.16,.227,.303);
    lock.xy=turn2(lock.xy,.923,.385);
    hair=min(hair,sdEll(lock,vec3(.193,.09,.079)));
    lock=m-vec3(.348,.105,.167);
    lock.xy=turn2(lock.xy,.933,.36);
    hair=min(hair,sdEll(lock,vec3(.068,.168,.108)));
    vec3 tuft=m-vec3(.349,.042,-.209);
    tuft.xy=turn2(tuft.xy,.795,-.607);
    hair=min(hair,sdBox(tuft,vec3(.081,.078,.091))-.039);
    nearer(h,hair,24.);
    if(uDw3.x>.5)nearer(h,boyCap(a),21.);
  }else h.x=-.6-a.y+.14;
  return vec2(h.x*bpK,h.y);
}
vec2 boyBody(vec3 q){
  vec3 v=q-vec3(0.,uDw3.y*.42+uDw3.z,0.),m;
  vec2 h=vec2(8.,20.);
  vec3 up=upperSpace(v),c=coatSpace(up);
  float waist=max(0.,1.-14.*(v.y-1.502)*(v.y-1.502));waist*=.062*waist;  /* exp(-28y²)와 거의 같은 허리 잘록함 */
  vec3 b=c-vec3(0.,1.732,0.);
  float jacket=sdBox(b,vec3(.258-waist,.389,.137))-.072;
  jacket=max(jacket,b.y-.458+max(0.,abs(c.x)-.10)*.32);
  // 팔은 기지개 때 머리 위까지 올라가므로 몸통 구역(2.56 아래) 밖에서 잰다
  // 두 팔도 거울로 한 번만 잰다. 걸을 땐 반대쪽 팔이 다르게 흔들리므로, 늘 가운데 면 너머(|x|>.18)에 있는 그 팔까지의 거리로 걸음을 줄인다
  vec3 u=armSpace(c),f=foreSpace(u);
  float ob=abs(c.x)+.17;
  float sleeve=min(ob,min(sdCap(u,vec3(0.),vec3(.165,-.40,-.04),.107),sdCap(f,vec3(.165,-.40,-.04),vec3(.165,-.70,.11),.100)));
  nearer(h,smin(jacket,sleeve,.048),sleeve<jacket?33.:20.);
  vec3 hand=f-vec3(.165,-.895,.155);
  nearer(h,min(ob,sdEll(hand,vec3(.099,.146,.118))),38.);
  nearer(h,min(ob,sdCap(hand,vec3(-.066,.046,.057),vec3(-.074,-.012,.077),.041)),38.);
  nearer(h,min(ob,sdCap(hand,vec3(-.003,.119,-.028),vec3(-.006,.161,-.039),.092)),23.);
  if(v.y<2.56){
    nearer(h,sdCap(c,vec3(0.,2.118,0.),vec3(0.,2.394,.009),.119),22.);
    // 깃과 나비넥타이는 어느 시점에서나 보이게 별개의 입체로 둔다
    m=vec3(abs(c.x),c.y,c.z);
    vec3 collar=m-vec3(.096,2.132,.135);
    collar.xy=turn2(collar.xy,.914,.406);
    nearer(h,sdBox(collar,vec3(.059,.109,.064))-.012,23.);
    vec3 bow=m-vec3(.073,2.061,.258);
    bow.y-=.08*bow.x;
    nearer(h,sdBox(bow,vec3(.032,.042+.31*bow.x,.012))-.026,32.);
    nearer(h,sdBox(c-vec3(0.,2.061,.279),vec3(.017,.021,.018))-.016,32.);
    // 주름 잡힌 반바지와 무릎 아래 양말, 가죽 구두
    vec3 mt,ms=legSpace(v,mt);
    // 두 다리를 거울로 한 번만 잰다. 걸을 땐 두 다리 자세가 달라 가운데선 반대쪽 다리가 더 가까울 수 있으므로
    // 반대쪽 다리가 들어 있는 상자까지의 거리로 걸음을 줄인다(서 있을 땐 두 다리가 같아 필요 없다)
    float nb=max(abs(v.x)+.02,max(abs(v.z)-1.15,v.y-1.5))+9.*step(bpWalk,.001);
    nearer(h,min(nb,min(sdCap(mt,vec3(.136,1.293,0.),vec3(.18,.741,.025),.157),sdEll(mt-vec3(.174,.781,.035),vec3(.168,.167,.165)))),34.);
    nearer(h,min(nb,min(sdCap(ms,vec3(.18,.631,.024),vec3(.19,.195,.018),.091),sdCap(ms,vec3(.18,.571,.022),vec3(.18,.611,.023),.105))),36.);
    float shoe=min(sdCap(ms,vec3(.19,.191,.014),vec3(.192,.116,.036),.122),sdEll(ms-vec3(.201,.114,.13),vec3(.153,.11,.244)));
    nearer(h,min(nb,min(shoe,sdEll(ms-vec3(.201,.045,.122),vec3(.161,.046,.256)))),35.);
  }else h.x=min(h.x,v.y-2.51);
  if(uDw3.w<.5){
    vec3 r=trLocal(up);
    if(uDw3.y>.5)r=vec3(q.x,q.z,q.y-.32);
    if(uDw3.y<.5){
      r*=1.15;
      vec3 strap=vec3(abs(up.x),up.y,up.z);
      nearer(h,sdCap(strap,vec3(.255,2.133,.137),vec3(.261,2.114,-.355),.044),37.);
      nearer(h,sdCap(strap,vec3(.259,1.387,-.117),vec3(.313,1.302,-.399),.054),37.);
    }
    float rr=length(r.xy);
    float dip=uDw3.y*(uDw2.y*.16+max(0.,.12-uDw3.z)*.6)*max(0.,1.-rr*rr/.85);
    nearer(h,length(vec2(rr-.945,r.z))-.094,26.);
    nearer(h,max(rr-.925,abs(r.z+dip)-.038),25.);
    vec3 leg=vec3(abs(r.x),uDw3.y>.5?-abs(r.y):r.y,r.z);
    nearer(h,sdCap(leg,vec3(.613,-.707,-.036),vec3(.688,-.795,-.296),.043),27.);
  }
  return vec2(h.x*bpK,h.y);
}
vec2 dwarf(vec3 p){vec3 q=dwLocal(p);vec2 a=boyHead(q),b=boyBody(q);return a.x<b.x?a:b;}
// 셀 채색용 색상은 sRGB로 지정한다. 지도의 마지막 톤 매핑 직전에 광량으로 변환한다.
float lineAt(float x,float width,float aa){return 1.-smoothstep(width-aa,width+aa,abs(x));}
vec3 boyColor(vec3 p,vec3 n,vec3 rd,float id,float px){
  vec3 q=dwLocal(p),v=q-vec3(0.,uDw3.y*.42+uDw3.z,0.),up=upperSpace(v),a=headSpace(up);
  float aa=clamp(px*.56,.001,.016);
  vec3 ink=vec3(.174,.159,.196), milk=vec3(1.,.975,.917);
  vec3 vest=vec3(.208,.318,.255), blue=vec3(.235,.474,.638),color=blue;
  float face=0.,unlit=0.;
  if(id==20.){
    vec3 b=coatSpace(up);
    float r=abs(b.x);
    if(uDw3.y<.5&&uDw3.w<.5&&b.z>.03&&r>.214&&r<.307&&b.y>1.77){
      color=mix(blue,vec3(.169,.215,.276),lineAt(r-.267+.066*(b.y-2.1),.028,aa));
    }
    if(r<.307&&b.z>.142){
      // 2단 라펠의 꺾이는 선, 조끼, 셔츠 단과 단추
      float y=b.y;
      float opening=.083+.159*(y-1.35)+.5*max(0.,1.435-y);
      float seam=opening+.145*clamp((y-1.41)*1.6,0.,.7);
      seam-=.053*(1.-smoothstep(.0,.038,abs(y-1.925)));
      if(r<opening){
        color=vest;
        if(y>1.765+.8*r){
          color=milk;
          color=mix(color,vec3(.524,.448,.426),.72*lineAt(r-.016,.004,aa));
        }
        color=mix(color,ink,.72*lineAt(y-1.765-.8*r,.009,aa));
      }else if(r<seam&&y>1.41)color=vec3(.24,.524,.691);
      float edge=min(abs(r-opening),y>1.41?abs(r-seam):1.);
      color=mix(color,vec3(.087,.207,.302),lineAt(edge,.006+.21*aa,aa));
      if(length(vec2(b.x-.132,abs(y-1.472)-.092))<.033)color=ink;
    }
  }else if(id==21.){
    color=vec3(.427,.546,.636);
    float band=a.y-.024*a.x-.026*a.z;
    if(band<.267)color=vec3(.215,.315,.426);
    if(a.z>.442&&a.y<.266)color=vec3(.288,.421,.537);
    float fold=a.y-.583+.047*a.x;
    color*=1.-.37*lineAt(fold,.007,aa)*(1.-smoothstep(.015,.163,abs(a.x-.063)))*smoothstep(.16,.34,a.z);
  }else if(id==22.){
    color=vec3(.906,.708,.584);
    if(a.y>-.36){
      face=1.;
      vec2 e=vec2(abs(a.x),a.y);
      if(a.z>.178){
        vec2 f=e-vec2(.177,-.023);
        // 기지개 끝에선 눈을 질끈 감는다(눈을 위아래로 눌러 가는 선으로)
        float shut=1.-.86*smoothstep(.55,.9,bpSt);
        float eye=length(f/vec2(.071,.097*shut));
        float white=1.-smoothstep(1.-aa*11.,1.+aa*11.,eye);
        float iris=1.-smoothstep(1.-aa*11.,1.+aa*11.,length((f-vec2(-.008,-.009*shut))/vec2(.061,.087*shut)));
        color=mix(color,milk,white);
        color=mix(color,ink,max(iris,.88*lineAt(eye-1.,.055,aa*9.)));
        float brow=f.y-.127-.227*f.x+1.51*f.x*f.x;
        float mouth=a.y+.229+.52*a.x*a.x;
        float detail=lineAt(brow,.012+.3*aa,aa)*(1.-smoothstep(.05,.094,abs(f.x)));
        detail=max(detail,lineAt(mouth,.0065+.22*aa,aa)*(1.-smoothstep(.06,.093,abs(a.x))));
        detail=max(detail,lineAt(a.x+.012+.22*(a.y+.107),.0037,aa)*(1.-smoothstep(.01,.036,abs(a.y+.107))));
        color=mix(color,vec3(.22,.145,.129),detail);
        // 기지개를 켜며 하품: 입이 작게 벌어진다
        float yawn=smoothstep(.45,.85,bpSt),mo=1.-smoothstep(1.-aa*12.,1.+aa*12.,length(vec2(a.x,a.y+.236)/vec2(.03+.014*yawn,.008+.05*yawn)));
        color=mix(color,vec3(.43,.17,.16),mo*yawn);
        unlit=max(max(white,detail),mo*yawn);
        color*=1.-.10*smoothstep(.063,.194,a.y);
      }
      if(e.x>.39&&a.z>.018){
        vec2 rim=(e-vec2(.414,-.088))/vec2(.048,.077);
        if(length(rim)<1.&&length(rim-vec2(-.36,-.41))>.61)
          color=mix(color,vec3(.55,.313,.25),.78);
      }
    }else color=vec3(.67,.432,.331);
  }else if(id==33.)color=blue;
  else if(id==38.)color=vec3(.906,.708,.584);
  else if(id==23.)color=milk;
  else if(id==24.)color=vec3(.52,.421,.33);
  else if(id==32.){
    color=vec3(.665,.147,.139);
    float r=abs(v.x);
    if(r<.032)color=vec3(.55,.113,.118);
    color*=1.-.32*lineAt(v.y-2.067,.01,aa)*smoothstep(.035,.054,r)*(1.-smoothstep(.054,.092,r));
  }else if(id==34.)color=vec3(.178,.22,.303);
  else if(id==36.||id==35.){
    vec3 mt,ms=legSpace(v,mt);  /* 정강이 쉬는 자세 좌표: 발이 들려도 양말 띠·밑창·끈이 제자리에 */
    if(id==36.)color=ms.y>.545?vec3(.808,.797,.718):vec3(.93,.895,.802);
    else{
      color=ms.y<.071?ink:vec3(.389,.235,.169);
      if(ms.z>.125&&abs(ms.x-.19)<.084&&abs(abs(ms.y-.211)-.031)<.009)color=vec3(.744,.566,.364);
    }
  }else if(id==25.||id==26.){
    vec2 r=uDw3.y>.5?q.xz:trLocal(up).xy;
    float radius=length(r)*(uDw3.y>.5?1.:1.15);
    if(id==26.){
      color=vec3(.239,.572,.652);
      if(cos(12.*atan(r.x,r.y))>.98)color=vec3(.173,.314,.396);
    }else{
      color=vec3(.148,.22,.31);
      color=mix(color,vec3(.372,.566,.612),lineAt(radius-.784,.012,aa));
    }
  }else color=ink;
  float nl=dot(n,uL);
  float light=.74+.218*smoothstep(.012,.06,nl)+.06*smoothstep(.39,.91,nl);
  light=mix(light,.942+.058*smoothstep(-.14,.04,nl),face);
  vec3 c=color*mix(vec3(.912,.924,1.),vec3(1.03,1.,.983),light)*light;
  float rim=1.-smoothstep(.075,.248,dot(n,-rd));
  c=mix(c,ink,rim*.83);
  c=mix(c,color,unlit);
  return -log(max(vec3(.002),1.-pow(clamp(c,.001,.998),vec3(2.2))))/1.85;
}
`;
