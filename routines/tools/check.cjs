const {chromium}=require('../../oiphorion/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch();
  try{
    for(const width of [390,1280]){
      const errors=[];
      const p=await browser.newPage({viewport:{width,height:844},timezoneId:'Asia/Seoul'});
      p.setDefaultTimeout(4000);
      p.on('pageerror',e=>errors.push(e.message));
      p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
      const at=t=>p.clock.setFixedTime(new Date(t+'+09:00'));
      await at('2026-12-19T23:55');
      const home=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
      const open=name=>p.goto(new URL(name+'/index.html',home).href);
      await p.goto(home);
      const links=await p.locator('nav a').evaluateAll(els=>els.map(e=>e.href));
      assert.equal(links.length,7);
      for(const link of [home,...links]){
        await p.goto(link);
        await p.evaluate(()=>document.fonts.ready);
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),link);
      }
      await open('yoga');
      for(const n of [1,2,17,16,14,1]){
        assert.equal(await p.textContent('#pose'),n+'번');
        await p.click('#next');await p.reload();
      }
      assert.equal(await p.textContent('#pose'),'마침');
      await open('writing');await p.fill('#title','첫 글');await p.click('#start');
      await p.fill('#text','원문');await p.click('#pause');await p.reload();
      assert.equal(await p.inputValue('#text'),'원문');
      assert.equal(await p.textContent('#pause'),'계속 쓰기');
      await p.click('#pause');await p.fill('#next','다음 문장');await p.click('#finish');
      assert.match(await p.textContent('#last'),/다음 문장/);
      await p.selectOption('#mode',{index:2});await p.click('#start');
      assert.equal(await p.inputValue('#source'),'원문');
      await p.fill('#text','필사');await p.click('#finish');
      await p.selectOption('#piece',{index:2});await p.selectOption('#mode',{index:1});await p.click('#start');
      assert.equal(await p.inputValue('#text'),'원문');
      await p.click('#mark');assert.match(await p.textContent('#delta'),/1곳/);
      await open('sleep');await p.fill('#tomorrow','도서관');
      await at('2026-12-20T00:05');await p.reload();
      assert(await p.isHidden('#countdown'));
      await p.click('#off');await at('2026-12-20T07:30');await p.reload();
      assert.equal(await p.textContent('#carry'),'도서관');await p.click('#now');
      assert.equal(await p.textContent('#week tr:first-child'),'12-2000:0507:30');
      assert.deepEqual(errors,[]);
      console.log(width,'OK');await p.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
