/* Rendering-only scene descriptors. No dates, records or progression rules. */
const MAP_SCENES = {
  dayHeight(x,z){return .8*Math.sin(x*.045)+.55*Math.cos(z*.06);},
  // 앞의 dayConifers 그루는 층층 침엽수(사진 6), 나머지는 줄기가 보이는 활엽수(사진 7).
  // 침엽수는 큰길 가장자리 4~6 거리에 붙여 시점에서 길 양옆이 닫히게 한다. 셰이더 배열 한도 16그루.
  // 어느 장소의 카메라에서도 다음 장소 표지까지의 시선을 수관이 막지 않게 놓는다(1·2·4·6번은 그래서 옮겼다).
  dayConifers:7,
  // 오른쪽 들판의 붉은 지붕 외딴집 [x, z, 돌린 각도]. 오전 장면 화면 오른쪽 지평선 근처(거리 약 77), 길·나무에서 40 넘게 떨어진 빈 평지.
  house:[41,90,-1.55],
  // 하늘 끝까지 닿는 거대한 나무 [x, z]. 취미 장면 화면 왼쪽 평원(거리 약 77), 길·나무에서 45 넘게 떨어진 곳.
  giant:[-62,-76],
  dayTrees:[[-16,43,3.7],[15.5,41.2,3.9],[31.9,34.6,3.6],[46,22,3.8],[8,13.1,3.3],[29,-14,3.5],[-4.5,-13.9,3.6],
            [-38,31,3.8],[-18,23,3.6],[14,21,3.3],[43,31,3.9],[-9,1,3.5],[23,43,3.0],[36,9,3.1],[7,-17,3.3],[-8,29,2.6]],
  // 카메라에서 소년(발·가슴·모자 세 점)까지의 시선을 수관이 막으면 false. hero는 가슴 높이 점이다.
  // 침엽수는 아랫단이 넓은 원뿔이라 활엽수와 다른 구 묶음으로 잰다.
  treeClear(tree,ro,hero,ground,conifer){
    const [x,z,s]=tree,g=ground(x,z);
    // 활엽수는 나무마다 돌아가 있으므로(셰이더 leafyT) 돌림과 무관한 축 위의 구로 잰다
    const crowns=conifer?[[0,1.7,0,1.8],[0,3.4,0,1.4],[0,4.9,0,1.0]]:[[0,3.25,0,2.15],[0,4.25,0,1.5]];
    return [-1.5,0,1.8].every(dy=>{
      const v=[hero[0]-ro[0],hero[1]+dy-ro[1],hero[2]-ro[2]],len=v.reduce((sum,c)=>sum+c*c,0)||1;
      return crowns.every(([cx,cy,cz,r])=>{
        const c=[x+cx*s,g+cy*s,z+cz*s],d=c.map((n,i)=>n-ro[i]),t=Math.max(0,Math.min(1,d.reduce((a,n,i)=>a+n*v[i],0)/len));
        return Math.hypot(...d.map((n,i)=>n-v[i]*t))>r*s+2.;
      });
    });
  },
  camera(id,nodes,ground,aspect){
    const zone=['dawn','morning','minimum'].includes(id)?0:['lunch','afternoon','evening'].includes(id)?1:2;
    const [x,z]=nodes[id];
    const next={dawn:'morning',morning:'lunch',lunch:'afternoon',afternoon:'evening',evening:'hobby',hobby:'closing',closing:'camp',camp:'sunday',minimum:'closing',sunday:'sunday'}[id];
    const q=nodes[next],dx=q[0]-x,dz=q[1]-z,len=Math.hypot(dx,dz)||1;
    const vx=id==='sunday'?0:dx/len,vz=id==='sunday'?-1:dz/len;
    // Each arrival has a stable viewpoint. Never reuse another place's camera
    // merely because both places happen to belong to the same narrative zone.
    const ro=[x-vx*17+vz*5,ground(x,z)+5.6,z-vz*17-vx*5],ta=[x+vx*15,ground(x,z)+2.7,z+vz*15];
    return {ro,ta,fl:aspect<.85?1.2:1.65,zone};
  },
  labels(points,width,height,blocks=[],route=[]){
    // Place nearest first. Avoid the route, the boy at a stop, and both panels.
    const placed=[],w=width<600?106:116,h=32;
    const crosses=(x,y,a,b)=>a<x+w+4&&a>x-4&&b<y+h+4&&b>y-4;
    // 표지와 길 사이의 선분도 자리를 차지한다. 기존 선 위에 새 표지를 덮거나
    // 새 선을 다른 표지 안으로 통과시키지 않도록 두 방향을 함께 검사한다.
    function through(x,y,ax,ay,bx,by){
      const dx=bx-ax,dy=by-ay;
      if(Math.max(ax,bx)<x-4||Math.min(ax,bx)>x+w+4||
         Math.max(ay,by)<y-4||Math.min(ay,by)>y+h+4)return false;
      return Math.abs(dx*(y+h/2-ay)-dy*(x+w/2-ax)) <=
        Math.abs(dx)*(h/2+4)+Math.abs(dy)*(w/2+4);
    }
    function intersect(a,b,c,d){
      const side=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
      return side(a,b,c)*side(a,b,d)<0 && side(c,d,a)*side(c,d,b)<0;
    }
    return points.map(([px,py],i)=>{
      let best=null;
      for(let y=10;y<=height-h-8;y+=10)for(let x=8;x<=width-w-8;x+=10){
        const dx=x+w/2-px,dy=y+h/2-py;
        let cost=dx*dx+dy*dy+(i===0&&dy>0?12000:0);
        if(best&&cost>=best.cost)continue;
        if(placed.some(b=>x<b.x+w+6&&x+w+6>b.x&&y<b.y+h+6&&y+h+6>b.y))continue;
        if(blocks.some(b=>x<b.r&&x+w>b.l&&y<b.b&&y+h>b.t))cost+=1e7;
        if(points.some(([a,b])=>a>x-18&&a<x+w+18&&b>y-34&&b<y+h+24))cost+=1e6;
        if(best&&cost>=best.cost)continue;
        if(placed.some((b,j)=>through(x,y,points[j][0],points[j][1],b.x+w/2,b.y+h/2)||
          through(b.x,b.y,px,py,x+w/2,y+h/2)||
          intersect(points[i],[x+w/2,y+h/2],points[j],[b.x+w/2,b.y+h/2])))cost+=1e5;
        if(route.some(([a,b])=>crosses(x,y,a,b)))cost+=12000;
        if(!best||cost<best.cost)best={x,y,w,h,cost};
      }
      if(!best)best={x:8,y:8+i*(h+4),w,h};
      placed.push(best);return best;
    });
  },
  // Equal arc-length sections; terrain construction anchors remain untouched.
  sections(path,count=6){
    const lengths=[0];for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
    const at=t=>{const d=t*lengths[lengths.length-1];let i=1;while(i<lengths.length-1&&lengths[i]<d)i++;const f=(d-lengths[i-1])/(lengths[i]-lengths[i-1]);return path[i].map((v,k)=>path[i-1][k]+(v-path[i-1][k])*f);};
    return Array.from({length:count},(_,i)=>({center:at((i+.5)/count),points:Array.from({length:25},(_,j)=>at((i+j/24)/count))}));
  }
};
