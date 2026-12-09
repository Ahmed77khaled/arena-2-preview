import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
const results=[];
for(const [name,width,height,mode,reduced] of [
  ['desktop-projector',1440,810,'projector','no-preference'],
  ['desktop-cinematic',1280,720,'cinematic','no-preference'],
  ['mobile-projector',844,390,'projector','no-preference'],
  ['mobile-cinematic',844,390,'cinematic','no-preference'],
  ['desktop-reduced',1440,810,'projector','reduce'],
  ['mobile-reduced',844,390,'cinematic','reduce']
]){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:reduced});
 const errors=[];const row={name,errors};results.push(row);
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('requestfailed',r=>errors.push(r.url()));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())});
 try{
   await page.goto('http://127.0.0.1:8765/?mode='+mode);
   await page.locator('.frame[data-display-mode="'+mode+'"]').waitFor();
   await page.keyboard.press('ArrowRight');
   await page.waitForFunction(()=>document.querySelector('.frame').dataset.openingState==='complete');
   await page.keyboard.press('End');
   await page.waitForFunction(()=>document.querySelector('.frame').dataset.slide==='xgb');
   await page.keyboard.press('ArrowLeft');
   await page.waitForFunction(()=>document.querySelector('.frame').dataset.slide==='rf');
   await page.waitForFunction(()=>document.querySelector('.frame').dataset.motion!=='transition');
   await page.keyboard.press('ArrowRight');
   await page.waitForFunction(()=>document.querySelector('.frame').dataset.slide==='xgb');
   const active=page.locator('.xgb-canvas[data-active="true"]');
   await active.waitFor();
   if(reduced==='no-preference'){
      row.timeline=await page.evaluate(async()=>{
        const nodes=[document.querySelector('.xgb-training'),...document.querySelectorAll('.xgb-training-viz .xgb-stage'),document.querySelector('.xgb-flow-label'),document.querySelector('.xgb-initial'),...document.querySelectorAll('.xgb-score-point'),document.querySelector('.xgb-result'),document.querySelector('.xgb-role')];
        const points=[...document.querySelectorAll('.xgb-score-point')]; const marker=document.querySelector('.xgb-score-marker'); const aligned=points.map(()=>null);
        const first=nodes.map(()=>null);const start=performance.now();
        await new Promise(resolve=>{const tick=()=>{const t=performance.now()-start;nodes.forEach((n,i)=>{if(first[i]===null&&Number(getComputedStyle(n).opacity)>.9)first[i]=Math.round(t)});points.forEach((p,i)=>{if(aligned[i]===null&&Number(getComputedStyle(p).opacity)>.9){const a=p.getBoundingClientRect(),b=marker.getBoundingClientRect();aligned[i]=Math.abs((a.left+a.width/2)-(b.left+b.width/2));}});if(t<10000)requestAnimationFrame(tick);else resolve()};tick()});
        return {first,aligned};
      });
      assert.ok(row.timeline.first.every(t=>t!==null),'staged content never settles');
      assert.ok(row.timeline.first.every((t,i)=>i===0||t>=row.timeline.first[i-1]),'stage order');
      assert.ok(row.timeline.aligned.every(x=>x!==null&&x<4),'score marker not aligned '+JSON.stringify(row.timeline.aligned));
   }else await page.waitForTimeout(150);
   row.geometry=await active.evaluate(canvas=>{
     const frame=canvas.closest('.frame').getBoundingClientRect();
     const footer=canvas.querySelector('.deck-bar').getBoundingClientRect();
     const selectors=['.deck-title','.xgb-training','.xgb-training-viz','.xgb-flow-label','.xgb-flow','.xgb-disclaimer','.xgb-comparisons','.xgb-role'];
     const rects=selectors.map(s=>{const el=canvas.querySelector(s),r=el.getBoundingClientRect();return {s,x:r.x,y:r.y,right:r.right,bottom:r.bottom,opacity:Number(getComputedStyle(el).opacity)}});
     const overflows=[...canvas.querySelectorAll('.xgb-result,.xgb-comparison,.xgb-role,.xgb-training,.xgb-flow-label')].filter(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2).map(e=>e.className);
     const marker=canvas.querySelector('.xgb-score-marker').getBoundingClientRect(), end=canvas.querySelector('.xgb-score-point:last-of-type').getBoundingClientRect();
     return {markerFinalError:Math.abs(marker.left+marker.width/2-end.left-end.width/2),rects,footerGap:footer.top-rects.at(-1).bottom,contained:rects.every(r=>r.x>=frame.x-1&&r.right<=frame.right+1&&r.y>=frame.y&&r.bottom<=footer.top+1),verticalGaps:rects.slice(1).map((r,i)=>r.y-rects[i].bottom),overflows,allVisible:[...canvas.querySelectorAll('.xgb-stage')].every(e=>Number(getComputedStyle(e).opacity)>.95),className:canvas.querySelector('.xgb-class').textContent,footer:canvas.querySelector('time').textContent,nextDisabled:canvas.querySelector('button[aria-label="Next slide"]').disabled};
   });
   await page.screenshot({path:'qa-results/'+name+'.png'});
   assert.ok(row.geometry.markerFinalError<2,'final marker alignment');
   assert.ok(row.geometry.contained,'content outside frame/footer');
   assert.ok(row.geometry.verticalGaps.every(g=>g>=-1),'vertical overlap '+JSON.stringify(row.geometry.verticalGaps));
   assert.ok(row.geometry.overflows.length===0,'overflow '+row.geometry.overflows);
   assert.ok(row.geometry.allVisible&&row.geometry.className==='PORTSCAN'&&row.geometry.nextDisabled&&row.geometry.footer.includes('14'),'final state');
   await page.keyboard.press('ArrowRight');
   assert.equal(await page.locator('.frame').getAttribute('data-slide'),'xgb');
   await page.keyboard.press('ArrowLeft');
   await page.waitForFunction(()=>document.querySelector('.frame').dataset.slide==='rf');
   await page.keyboard.press('ArrowRight');
   await page.waitForFunction(()=>document.querySelector('.frame').dataset.slide==='xgb');
   if(reduced==='no-preference')assert.ok(Number(await active.locator('.xgb-result').evaluate(el=>getComputedStyle(el).opacity))<.5,'replay not reset');
   assert.equal(errors.length,0);
   row.pass=true;
 }catch(e){row.pass=false;row.failure=String(e);await page.screenshot({path:'qa-results/'+name+'-failure.png'}).catch(()=>{});}
 finally{await page.close();console.log('S14_QA '+JSON.stringify(row))}
}
await browser.close();
await writeFile('qa-results/report.json',JSON.stringify(results,null,2));
if(results.some(r=>!r.pass))process.exitCode=1;
