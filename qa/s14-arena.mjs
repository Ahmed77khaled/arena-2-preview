import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
const cases=[['desktop-projector',1440,810,'projector','no-preference'],['desktop-cinematic',1280,720,'cinematic','no-preference'],['mobile-projector',844,390,'projector','no-preference'],['mobile-cinematic',844,390,'cinematic','no-preference'],['desktop-reduced',1440,810,'projector','reduce'],['mobile-reduced',844,390,'cinematic','reduce']];
async function run([name,width,height,mode,reduced]){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:reduced});
 const row={name,errors:[]};page.on('pageerror',e=>row.errors.push(String(e)));page.on('requestfailed',r=>row.errors.push(r.url()));page.on('response',r=>{if(r.status()>=400&& !r.url().endsWith('/favicon.ico'))row.errors.push(r.url()+' '+r.status())});
 try{
 await page.goto('http://127.0.0.1:8765/?mode='+mode);
 await page.locator('.frame[data-display-mode="'+mode+'"]').waitFor();
 await page.keyboard.press('ArrowRight');
 await page.waitForFunction(()=>document.querySelector('.frame').dataset.openingState==='complete');
 await page.keyboard.press('End');await page.waitForFunction(()=>document.querySelector('.frame').dataset.slide==='xgb');
 await page.keyboard.press('ArrowLeft');await page.waitForFunction(()=>document.querySelector('.frame').dataset.slide==='rf');
 await page.waitForFunction(()=>document.querySelector('.frame').dataset.motion!=='transition');
 await page.keyboard.press('ArrowRight');await page.waitForFunction(()=>document.querySelector('.frame').dataset.slide==='xgb');
 const canvas=page.locator('.xgb-canvas[data-active="true"]');await canvas.waitFor();
 if(reduced==='no-preference'){
 row.timeline=await canvas.evaluate(async el=>{
 const nodes=[el.querySelector('.xgb-initial-card'),...el.querySelectorAll('.xgb-score-step .xgb-tree-card,.xgb-score-step .xgb-accum-card'),el.querySelector('.xgb-result'),el.querySelector('.xgb-role')];
 const seen=nodes.map(()=>null);let t0=performance.now();await new Promise(resolve=>{function tick(){let t=performance.now()-t0;nodes.forEach((n,i)=>{if(seen[i]===null&&Number(getComputedStyle(n).opacity)>.9)seen[i]=Math.round(t)});if(t<8500)requestAnimationFrame(tick);else resolve()}tick()});return seen
 });
 }else await page.waitForTimeout(150);
 row.geometry=await canvas.evaluate(el=>{
 const frame=el.closest('.frame').getBoundingClientRect(),footer=el.querySelector('.deck-bar').getBoundingClientRect();
 const sels=['.deck-title','.xgb-narration','.xgb-scores','.xgb-result','.xgb-rail','.xgb-advantages','.xgb-limitations','.xgb-role'];
 const rs=sels.map(s=>{const n=el.querySelector(s),r=n.getBoundingClientRect();return {s,x:r.x,y:r.y,right:r.right,bottom:r.bottom,opacity:Number(getComputedStyle(n).opacity)}});
 const hit=(a,b)=>Math.min(a.right,b.right)-Math.max(a.x,b.x)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>1;
 let overlaps=[];for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++)if(hit(rs[i],rs[j]))overlaps.push([rs[i].s,rs[j].s]);
 const overflows=[...el.querySelectorAll('.xgb-role,.xgb-rail,.xgb-comparison,.xgb-score-card,.xgb-cap:last-child')].filter(n=>n.scrollHeight>n.clientHeight+2||n.scrollWidth>n.clientWidth+2).map(n=>n.className);
 return {rects:rs,overlaps,overflows,footerGap:footer.top-Math.max(...rs.map(r=>r.bottom)),contained:rs.every(r=>r.x>=frame.x-1&&r.right<=frame.right+1&&r.y>=frame.y&&r.bottom<=footer.top+1),final:el.querySelector('.xgb-prediction strong').textContent,footer:el.querySelector('time').textContent,nextDisabled:el.querySelector('button[aria-label="Next slide"]').disabled,captions:[...el.querySelectorAll('.xgb-cap')].map(n=>Number(getComputedStyle(n).opacity)),scores:[...el.querySelectorAll('.xgb-score-card strong')].map(n=>n.textContent),visible:rs.every(r=>r.opacity>.95)};
 });
 await page.screenshot({path:'qa-results/'+name+'.png'});
 await page.keyboard.press('ArrowRight');assert.equal(await page.locator('.frame').getAttribute('data-slide'),'xgb');await page.keyboard.press('ArrowLeft');await page.waitForFunction(()=>document.querySelector('.frame').dataset.slide==='rf');await page.keyboard.press('ArrowRight');await page.waitForFunction(()=>document.querySelector('.frame').dataset.slide==='xgb');
 row.replay=reduced==='reduce'||Number(await canvas.locator('.xgb-result').evaluate(n=>getComputedStyle(n).opacity))<.5;
 row.checks={order:!row.timeline||row.timeline.every((t,i)=>t!==null&&(i===0||t>=row.timeline[i-1])),contained:row.geometry.contained,overlap:row.geometry.overlaps.length===0,overflow:row.geometry.overflows.length===0,final:row.geometry.final==='PORTSCAN'&&row.geometry.footer.includes('14')&&row.geometry.nextDisabled&&row.geometry.visible,caption:row.geometry.captions.filter(o=>o>.1).length===1,replay:row.replay,noErrors:!row.errors.length};
 row.pass=Object.values(row.checks).every(Boolean);
 }catch(e){row.pass=false;row.failure=String(e);await page.screenshot({path:'qa-results/'+name+'-failure.png'}).catch(()=>{});}
 finally{await page.close();console.log('ARENA_S14 '+JSON.stringify(row));}
 return row;
}
const results=await Promise.all(cases.map(run));await browser.close();await writeFile('qa-results/report.json',JSON.stringify(results,null,2));if(results.some(r=>!r.pass))process.exitCode=1;
