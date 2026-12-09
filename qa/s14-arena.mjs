import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
const cases=[['desktop-projector',1440,810,'projector','no-preference'],['desktop-cinematic',1280,720,'cinematic','no-preference'],['mobile-projector',844,390,'projector','no-preference'],['mobile-cinematic',844,390,'cinematic','no-preference'],['desktop-reduced',1440,810,'projector','reduce'],['mobile-reduced',844,390,'cinematic','reduce']];
async function run([name,width,height,mode,reduced]){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:reduced});
 const row={name,errors:[]};page.on('pageerror',e=>row.errors.push(String(e)));page.on('requestfailed',r=>row.errors.push(r.url()));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))row.errors.push(r.url()+' '+r.status())});
 const waitSlide=async id=>{await page.waitForFunction(id=>document.querySelector('.frame')?.dataset.slide===id,id);await page.waitForFunction(()=>document.querySelector('.frame')?.dataset.motion!=='transition');};
 try{
 await page.goto('http://127.0.0.1:8765/?mode='+mode);
 await page.locator('.frame[data-display-mode="'+mode+'"]').waitFor();
 await page.keyboard.press('ArrowRight');
 await page.waitForFunction(()=>document.querySelector('.frame').dataset.openingState==='complete');
 await page.waitForFunction(()=>document.querySelector('.frame')?.dataset.motion!=='transition');
 await page.keyboard.press('End');await waitSlide('xgb');
 await page.keyboard.press('ArrowLeft');await waitSlide('rf');
 await page.keyboard.press('ArrowRight');
 const canvas=page.locator('.xgb-canvas[data-active="true"]');await canvas.waitFor();
 if(reduced==='no-preference'){
 row.timeline=await canvas.evaluate(async el=>{
 const sels=['.xgb-msg:nth-child(1)','.xgb-msg:nth-child(2)','.xgb-msg:nth-child(3)','.xgb-model-ready','.xgb-score-marker','.xgb-tick-mark:nth-last-of-type(1)','.xgb-result','.xgb-support'];
 const nodes=sels.map(s=>el.querySelector(s));const markers=[...el.querySelectorAll('.xgb-score-marker')];
 const seen=nodes.map(()=>null),markerTimes=markers.map(()=>null),captionOrder=[],samples=[];let t0=performance.now(),last=-1;
 await new Promise(resolve=>{function tick(){let t=performance.now()-t0;nodes.forEach((n,i)=>{if(n&&seen[i]===null&&Number(getComputedStyle(n).opacity)>.9)seen[i]=Math.round(t)});markers.forEach((n,i)=>{if(markerTimes[i]===null&&Number(getComputedStyle(n).opacity)>.2)markerTimes[i]=Math.round(t)});const cap=[...el.querySelectorAll('.xgb-msg')].findIndex(n=>Number(getComputedStyle(n).opacity)>.7);if(cap>=0&&cap!==last){captionOrder.push(cap);last=cap;}if(samples.length<900){samples.push({t:Math.round(t),x:markers.map(n=>n.getBoundingClientRect().x),o:markers.map(n=>Number(getComputedStyle(n).opacity))});}if(t<10000)requestAnimationFrame(tick);else resolve()}tick()});const visible=samples.filter(s=>s.o[0]>.9);return {sels,seen,markerTimes,captionOrder,samples,visibleMarkerTravel:visible.length?Math.max(...visible.map(s=>s.x[0]))-Math.min(...visible.map(s=>s.x[0])):0,visibleMarkerPositions:new Set(visible.map(s=>Math.round(s.x[0]))).size}
 });
 }else await page.waitForTimeout(250);
 row.geometry=await canvas.evaluate(el=>{
 const frame=el.closest('.frame').getBoundingClientRect(),footer=el.querySelector('.deck-bar').getBoundingClientRect();
 const sels=['.deck-title','.xgb-messages','.xgb-viz','.xgb-result','.xgb-support'];
 const rs=sels.map(s=>{const n=el.querySelector(s),r=n.getBoundingClientRect();return {s,x:r.x,y:r.y,right:r.right,bottom:r.bottom,opacity:Number(getComputedStyle(n).opacity)}});
 const hit=(a,b)=>Math.min(a.right,b.right)-Math.max(a.x,b.x)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>1;
 let overlaps=[];for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++)if(hit(rs[i],rs[j]))overlaps.push([rs[i].s,rs[j].s]);
 const overflows=[...el.querySelectorAll('.xgb-support,.xgb-support-item,.xgb-result,.xgb-result-row,.xgb-demo-note,.xgb-messages')].filter(n=>n.scrollHeight>n.clientHeight+2||n.scrollWidth>n.clientWidth+2).map(n=>n.className);
 const ticks=[...el.querySelectorAll('.xgb-tick-mark line')]; const end=ticks.at(-1).getBoundingClientRect(); const first=ticks[0].getBoundingClientRect(); const markers=[...el.querySelectorAll('.xgb-score-marker')].map(n=>{const r=n.getBoundingClientRect();return {cx:n.getAttribute('cx'),animatedCx:n.cx.animVal.value,opacity:Number(getComputedStyle(n).opacity),finalError:Math.abs(r.x+r.width/2-end.x-end.width/2),railWidth:end.x-first.x}});
 const visual=[...el.querySelectorAll('.xgb-scene01,.xgb-scene02,.xgb-scene04,.xgb-scene05,.xgb-tick-mark,.xgb-rail-segment,.xgb-model-ready,.xgb-classification')].map(n=>({class:n.getAttribute('class'),opacity:Number(getComputedStyle(n).opacity)}));
 const title=el.querySelector('.deck-title').getBoundingClientRect(); const titlePaintHits=[...el.querySelectorAll('.xgb-viz text,.xgb-viz .xgb-node,.xgb-viz .xgb-leaf,.xgb-viz .xgb-error-cell rect')].filter(n=>{let o=1;for(let p=n;p&&p!==el;p=p.parentElement)o*=Number(getComputedStyle(p).opacity);if(o<.1)return false;const r=n.getBoundingClientRect();return hit({x:title.x,y:title.y,right:title.right,bottom:title.bottom},{x:r.x,y:r.y,right:r.right,bottom:r.bottom})}).map(n=>n.textContent||n.getAttribute('class'));return {rects:rs,overlaps,overflows,titlePaintHits,footerGap:footer.top-Math.max(...rs.map(r=>r.bottom)),contained:rs.every(r=>r.x>=frame.x-1&&r.right<=frame.right+1&&r.y>=frame.y&&r.bottom<=footer.top+1),final:el.querySelector('.xgb-prediction strong').textContent,footer:el.querySelector('time').textContent,nextDisabled:el.querySelector('button[aria-label="Next slide"]').disabled,captions:[...el.querySelectorAll('.xgb-msg')].map(n=>Number(getComputedStyle(n).opacity)),markers,visual,visible:rs.every(r=>r.opacity>.95)};
 });
 await page.screenshot({path:'qa-results/'+name+'.png'});
 await page.keyboard.press('ArrowRight');if(await page.locator('.frame').getAttribute('data-slide')!=='xgb')throw Error('advanced past built deck');await page.keyboard.press('ArrowLeft');await waitSlide('rf');await page.keyboard.press('ArrowRight');await page.waitForFunction(()=>document.querySelector('.frame').dataset.slide==='xgb');
 row.replay=reduced==='reduce'||Number(await canvas.locator('.xgb-result').evaluate(n=>getComputedStyle(n).opacity))<.5;
 const g=row.geometry,t=row.timeline;
 row.checks={order:!t||(t.captionOrder.join(',')==='0,1,2'&&t.markerTimes.every((v,i)=>v!==null&&(i===0||v>=t.markerTimes[i-1]))&&t.seen[6]!==null&&t.seen[7]>=t.seen[6]),contained:g.contained,overlap:g.overlaps.filter(pair=>pair.join(',')!=='.deck-title,.xgb-viz').length===0&&g.titlePaintHits.length===0,overflow:g.overflows.length===0,final:g.final==='PORTSCAN'&&g.footer.includes('14')&&g.nextDisabled&&g.visible,caption:g.captions.filter(o=>o>.1).length===1&&g.captions[2]>.9,replay:row.replay,noErrors:!row.errors.length,markerCount:g.markers.length===1,markerFinal:g.markers.length===1&&g.markers[0].finalError<3,markerMotion:!t||(t.visibleMarkerPositions>=8&&t.visibleMarkerTravel>=g.markers[0].railWidth*.8),disclaimer:await canvas.locator('.xgb-demo-note').innerText().then(s=>/probabilit/i.test(s)&&/not/i.test(s)),reducedFinal:reduced!=='reduce'||g.visual.every(n=>n.opacity>.9)};
 row.pass=Object.values(row.checks).every(Boolean);
 }catch(e){row.pass=false;row.failure=String(e);await page.screenshot({path:'qa-results/'+name+'-failure.png'}).catch(()=>{});}
 finally{await page.close();console.log('ARENA_S14 '+JSON.stringify({...row,timeline:row.timeline?{...row.timeline,samples:undefined}:undefined}));}
 return row;
}
const results=[];for(const c of cases)results.push(await run(c));await browser.close();await writeFile('qa-results/report.json',JSON.stringify(results,null,2));if(results.some(r=>!r.pass))process.exitCode=1;
