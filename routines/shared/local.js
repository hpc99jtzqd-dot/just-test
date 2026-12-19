const get=id=>document.getElementById(id);
const day=(offset=0,time=Date.now())=>new Date(time+32400000+offset*86400000).toISOString().slice(0,10);
const pad=n=>String(n).padStart(2,'0');
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(prefix+key))??fallback}
  catch{get('error').textContent='이 기기의 기록을 읽을 수 없다.';return fallback}
}
function save(key,value){
  try{localStorage.setItem(prefix+key,JSON.stringify(value));return true}
  catch{get('error').textContent='저장하지 못했다. 창을 닫기 전에 내용을 복사해 둔다.';return false}
}
function watch(tick){
  let timer;
  function resume(){
    clearInterval(timer);
    if(!document.hidden){tick();timer=setInterval(tick,1000)}
  }
  document.addEventListener('visibilitychange',resume);
  resume();
}
