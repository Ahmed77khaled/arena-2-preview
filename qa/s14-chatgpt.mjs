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
        const nodes=[document.querySelector('.xgb-training'),document.querySelector('.xgb-baseline'),...document.querySelectorAll('.xgb-tree-card'),document.querySelector('.xgb-flow-label'),document.querySelector('.xgb-initial'),...document.querySelectorAll('.xgb-score-point'),document.querySelector('.xgb-result'),document.querySelector('.xgb-role')];
        const points=[...document.querySelectorAll('.xgb-score-point')];const marker=document.querySelector('.xgb-score-marker');const aligned=points.map(()=>null);
        const trees=[...document.querySelectorAll('.xgb-tree-glyph')],pulses=[...document.querySelectorAll('.xgb-score-pulse')],badges=[...document.querySelectorAll('.xgb-contribution')];
        const first=nodes.map(()=>null),sync=trees.map(()=>false),travel=trees.map(()=>[]),markerXs=[];
        const center=n=>{const r=n.getBoundingClientRect();return r.left+r.width/2};
        const start=performance.now();
        await new Promise(resolve=>{const tick=()=>{const t=performance.now()-start;nodes.forEach((n,i)=>{if(first[i]===null&&Number(getComputedStyle(n).opacity)>.9)first[i]=Math.round(t)});points.forEach((p,i)=>{if(aligned[i]===null&&Number(getComputedStyle(p).opacity)>.9)aligned[i]=Math.abs(center(p.querySelector('circle'))-center(marker));});
          const x=center(marker);if(Number(getComputedStyle(marker).opacity)>.9&&Number(getComputedStyle(document.querySelector('.xgb-initial')).opacity)>.9)markerXs.push(x);
          trees.forEach((tree,i)=>{const focus=getComputedStyle(tree).filter!=='none',pulse=Number(getComputedStyle(pulses[i]).opacity)>.5,badge=Number(getComputedStyle(badges[i]).opacity)>.25;if(focus&&pulse&&badge){sync[i]=true;travel[i].push(x);}});
          if(t<11000)requestAnimationFrame(tick);else resolve();};tick();});
        return {first,aligned,sync,travel:travel.map(xs=>xs.length?Math.max(...xs)-Math.min(...xs):0),markerTravel:markerXs.length?Math.max(...markerXs)-Math.min(...markerXs):0,markerPositions:new Set(markerXs.map(Math.round)).size};
      });
      assert.ok(row.timeline.first.every(t=>t!==null),'staged content never settles');
      assert.ok(row.timeline.first.every((t,i)=>i===0||t>=row.timeline.first[i-1]),'stage order');
      assert.ok(row.timeline.aligned.every(x=>x!==null&&x<4),'score marker not aligned '+JSON.stringify(row.timeline.aligned));
      assert.ok(row.timeline.sync.every(Boolean)&&row.timeline.travel.every(x=>x>5),'tree pulse and score must move together '+JSON.stringify(row.timeline));
      assert.ok(row.timeline.markerPositions>=8&&row.timeline.markerTravel>50,'visible marker did not travel');
   }else await page.waitForTimeout(150);
   row.geometry=await active.evaluate(canvas=>{
     const frame=canvas.closest('.frame').getBoundingClientRect();
     const footer=canvas.querySelector('.deck-bar').getBoundingClientRect();
     const selectors=['.deck-title','.xgb-training','.xgb-training-viz','.xgb-comparisons','.xgb-disclaimer','.xgb-role'];
     const rects=selectors.map(s=>{const el=canvas.querySelector(s),r=el.getBoundingClientRect();return {s,x:r.x,y:r.y,right:r.right,bottom:r.bottom,opacity:Number(getComputedStyle(el).opacity)}});
     const overflows=[...canvas.querySelectorAll('.xgb-result,.xgb-comparison,.xgb-role,.xgb-training,.xgb-flow-label')].filter(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2).map(e=>e.className);
     const marker=canvas.querySelector('.xgb-score-marker').getBoundingClientRect(), end=[...canvas.querySelectorAll('.xgb-score-point circle')].at(-1).getBoundingClientRect();
     const gauge=canvas.querySelector('.xgb-rail-back').getBoundingClientRect(), result=canvas.querySelector('.xgb-result').getBoundingClientRect(), sides=[...canvas.querySelectorAll('.xgb-comparison')].map(n=>n.getBoundingClientRect());
     const center=r=>r.left+r.width/2; const sideClearance=[result.left-sides[0].right,sides[1].left-result.right]; const captionOpacity=[...canvas.querySelectorAll('.xgb-story-caption span')].map(n=>Number(getComputedStyle(n).opacity));
     return {gaugeCenterError:Math.abs(center(gauge)-center(frame)),resultCenterError:Math.abs(center(result)-center(frame)),sideClearance,captionOpacity,markerFinalError:Math.abs(marker.left+marker.width/2-end.left-end.width/2),rects,footerGap:footer.top-rects.at(-1).bottom,contained:rects.every(r=>r.x>=frame.x-1&&r.right<=frame.right+1&&r.y>=frame.y&&r.bottom<=footer.top+1),verticalGaps:rects.slice(1).map((r,i)=>r.y-rects[i].bottom),overflows,allVisible:[...canvas.querySelectorAll('.xgb-stage')].every(e=>Number(getComputedStyle(e).opacity)>.95),className:canvas.querySelector('.xgb-class').textContent,footer:canvas.querySelector('time').textContent,nextDisabled:canvas.querySelector('button[aria-label="Next slide"]').disabled};
   });
   await page.screenshot({path:'qa-results/'+name+'.png'});
   assert.ok(row.geometry.markerFinalError<2,'final marker alignment');
   assert.ok(row.geometry.gaugeCenterError<2&&row.geometry.resultCenterError<2,'center alignment');
   assert.ok(row.geometry.sideClearance.every(x=>x>0),'result side clearance');
   assert.ok(row.geometry.captionOpacity[2]>.9&&row.geometry.captionOpacity.slice(0,2).every(x=>x<.1),'final caption state');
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
