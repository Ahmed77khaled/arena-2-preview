import { chromium } from 'playwright';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve, extname } from 'node:path';
const root=resolve('qa-site'), out=resolve('qa-results');
await mkdir(out,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain'};
const server=createServer(async(req,res)=>{
 try{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname); if(path.endsWith('/'))path+='index.html'; const f=resolve(root,'.'+path); if(!f.startsWith(root+'/'))throw Error('Invalid path'); const data=await readFile(f);res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'});res.end(data);}
 catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(8765,'127.0.0.1',r));
const browser=await chromium.launch({headless:true});
const cases=[],runtime=[];
const url=(v,m)=>'http://127.0.0.1:8765/arena-2-preview/'+(v==='arena'?'arena-refined/':'')+'?mode='+m;
const ids=['opening','team','intro','problem','objectives','architecture','dataset','preprocessing','features','imbalance','ml','dt','rf'];
const frame=p=>p.locator('.frame');
const state=async p=>await frame(p).getAttribute('data-slide');
async function step(p,v,target){
 await p.keyboard.press('ArrowRight');
 await p.waitForFunction(id=>document.querySelector('.frame')?.dataset.slide===id,target,{timeout:16000});
 if(v==='chatgpt'&&target==='team')await p.waitForFunction(()=>document.querySelector('.frame')?.dataset.supervision==='idle',null,{timeout:16000});
}
async function scan(p){
 return p.evaluate(()=>{
  const f=document.querySelector('.frame'),r=f.getBoundingClientRect(),s=f.querySelector('.slide[data-active="true"]');
  if(!s)return {activeCanvas:false,issues:[]};
  const issues=[];
  for(const e of s.querySelectorAll('h1,h2,h3,h4,p,li,span,strong,em,b,small,svg text')){
   const t=e.textContent.trim(); if(!t||e.children.length>2||e.closest('footer,.sr-only')||(!e.matches('svg text')&&e.closest('[aria-hidden="true"]')))continue;
   const c=getComputedStyle(e),a=e.getBoundingClientRect();
   if(c.visibility==='hidden'||c.display==='none'||+c.opacity===0||a.width<1||a.height<1)continue;
   if(a.left<r.left-2||a.right>r.right+2||a.top<r.top-2||a.bottom>r.bottom+2)issues.push({kind:'outside-frame',text:t.slice(0,80),class:e.getAttribute('class'),box:[a.x-r.x,a.y-r.y,a.width,a.height].map(Math.round)});
   if(e.clientWidth>0&&e.scrollWidth>e.clientWidth+4&&['hidden','clip'].includes(c.overflowX))issues.push({kind:'horizontal-clipping',text:t.slice(0,80),class:e.getAttribute('class')});
   if(e.clientHeight>0&&e.scrollHeight>e.clientHeight+4&&['hidden','clip'].includes(c.overflowY))issues.push({kind:'vertical-clipping',text:t.slice(0,80),class:e.getAttribute('class')});
  }
  return {activeCanvas:true,issues};
 });
}
async function staticCase(v,w,h,mode){
 const result={variant:v,viewport:[w,h],mode,slides:[],errors:[]};
 const page=await browser.newPage({viewport:{width:w,height:h},reducedMotion:'reduce'});
 page.on('pageerror',e=>result.errors.push(String(e)));
 try{
  await page.goto(url(v,mode));await frame(page).waitFor({state:'attached'});
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>document.querySelector('.frame')?.dataset.openingState==='complete');
  for(let i=0;i<ids.length;i++){
   if(i>0){
    if(v==='chatgpt'&&i===1&&w===1440&&mode==='projector'){
     await page.keyboard.press('ArrowRight');
     await page.waitForSelector('.supervision-bridge',{state:'attached'});
     await page.waitForTimeout(300);
     await page.screenshot({path:out+'/'+v+'-'+w+'-'+mode+'-01B.png'});
     await page.waitForFunction(()=>document.querySelector('.frame')?.dataset.slide==='team'&&document.querySelector('.frame')?.dataset.supervision==='idle',null,{timeout:16000});
    }else await step(page,v,ids[i]);
   }
   await page.waitForTimeout(150);
   const info=await scan(page);
   result.slides.push({id:await state(page),...info});
   await page.screenshot({path:out+'/'+v+'-'+w+'-'+mode+'-'+String(i+1).padStart(2,'0')+'.png'});
  }
  const current=await state(page);
  await page.keyboard.press('p');
  result.toggle={sameSlide:await state(page)===current,mode:await frame(page).getAttribute('data-display-mode')};
  await page.keyboard.press('p');
  result.toggle.restored=await frame(page).getAttribute('data-display-mode')===mode;
  await page.keyboard.press('ArrowLeft');
  result.back=await state(page)==='dt';
 }catch(e){result.errors.push(String(e));}finally{await page.close();}
 cases.push(result);
 console.log('STATIC',JSON.stringify({variant:v,w,h,mode,slides:result.slides.length,flags:result.slides.reduce((n,s)=>n+s.issues.length,0),errors:result.errors,toggle:result.toggle,back:result.back}));
}
async function motionCase(v){
 const result={variant:v,errors:[]};
 const page=await browser.newPage({viewport:{width:1440,height:810},reducedMotion:'no-preference'});
 page.on('pageerror',e=>result.errors.push(String(e)));
 try{
  await page.goto(url(v,'projector'));await frame(page).waitFor({state:'attached'});
  const t=Date.now();await page.keyboard.press('Space');
  await page.waitForTimeout(1000);await page.keyboard.press('p');
  result.modeDuringOpening=await frame(page).getAttribute('data-display-mode');
  result.openingStillPlaying=await frame(page).getAttribute('data-opening-state')==='playing';
  await page.waitForFunction(()=>document.querySelector('.frame')?.dataset.openingState==='complete',null,{timeout:14000});
  result.openingMs=Date.now()-t;
  await page.keyboard.press('p');const st=Date.now();await step(page,v,'team');
  await page.waitForFunction(()=>document.querySelectorAll('.team-canvas .cyber-portrait[data-complete="true"]').length===5,null,{timeout:16000});
  result.teamTotalMs=Date.now()-st;
  await page.screenshot({path:out+'/'+v+'-motion-team.png'});
  for(const id of ids.slice(2,8))await step(page,v,id);
  await page.waitForTimeout(2400);await page.keyboard.press('p');
  result.sameSlideDuringCounter=await state(page)==='preprocessing';
  await page.waitForTimeout(1500);
  result.cleanedRows=await page.locator('.preprocessing-canvas .pre-rows-value').innerText();
  await page.screenshot({path:out+'/'+v+'-motion-preprocessing.png'});
  for(const id of ids.slice(8))await step(page,v,id);
  await page.waitForTimeout(6500);await page.screenshot({path:out+'/'+v+'-motion-rf.png'});
 }catch(e){result.errors.push(String(e));}finally{await page.close();}
 runtime.push(result);console.log('MOTION',JSON.stringify(result));
}
try{
 for(const v of ['chatgpt','arena']){
  await Promise.all([[1440,810,'projector'],[1366,768,'projector'],[1920,1080,'cinematic'],[844,390,'projector']].map(([w,h,m])=>staticCase(v,w,h,m)));
 }
 await Promise.all(['chatgpt','arena'].map(motionCase));
}finally{
 await writeFile(out+'/report.json',JSON.stringify({cases,runtime},null,2));
 await browser.close();server.close();
}
const errors=cases.flatMap(c=>c.errors).concat(runtime.flatMap(c=>c.errors));
const geometryFlags=cases.reduce((n,c)=>n+c.slides.reduce((m,s)=>m+s.issues.length,0),0);
console.log('SUMMARY',JSON.stringify({cases:cases.length,slides:cases.reduce((n,c)=>n+c.slides.length,0),geometryFlags,errors:errors.length}));
if(errors.length||cases.some(c=>c.slides.length!==13||!c.toggle?.sameSlide||!c.toggle?.restored||!c.back)||runtime.some(c=>!c.openingStillPlaying||c.modeDuringOpening!=='cinematic'||!c.sameSlideDuringCounter||!c.cleanedRows?.includes('2,084,722')))process.exitCode=1;
