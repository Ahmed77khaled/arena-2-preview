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
   if([1,4,8,10,12].includes(i)){
    info.review=await page.evaluate(()=>{
     const a=document.querySelector('.slide[data-active="true"]'), f=document.querySelector('.frame');
     const q=s=>a.querySelector(s), box=e=>e?.getBoundingClientRect();
     const cards=[...a.querySelectorAll('.obj-copy')], count=q('.fx-center strong > span');
     const portraits=[...a.querySelectorAll('.cyber-portrait')];
     const summary=q('.ml-summary-band'), footer=q('.deck-bar');
     const narrator=q('.rf-narration'), subtitle=q('.deck-subtitle');
     const rects=[...a.querySelectorAll('.rf-pill text')];
     return {objectiveGaps:cards.slice(1).map((el,j)=>Math.round(box(el).left-box(cards[j]).right)),
       objectiveClearance:cards.length?Math.round(box(q('.obj-takeaway')).top-Math.max(...cards.map(e=>box(e).bottom))):null,
       countFont:count?parseFloat(getComputedStyle(count).fontSize):null,
       countInherits:count?getComputedStyle(count).fontSize===getComputedStyle(count.parentElement).fontSize:null,
       portraitTextGaps:portraits.map(e=>Math.round(box(e.closest('li').querySelector('.member-body')).left-box(e).right)),
       mlFooterClearance:summary&&footer?Math.round(box(footer).top-Math.max(box(q('.ml-summary-copy')).bottom,box(q('.ml-question')).bottom)):null,
       rfSubtitleClearance:narrator&&subtitle?Math.round(box(narrator).top-box(subtitle).bottom):null,
       rfPillClearance:rects.map(e=>Math.round(box(e.parentElement.querySelector('rect')).right-box(e).right))};
    });
    console.log('REVIEW',JSON.stringify({variant:v,w,h,mode,slide:ids[i],...info.review}));
   }
   if(i===8||i===10){
    info.analytical=await page.evaluate(()=>{
      const f=document.querySelector('.frame'),a=document.querySelector('.slide[data-active="true"]'),rect=e=>e.getBoundingClientRect();
      const contains=(outer,inner,tol=3)=>inner.left>=outer.left-tol&&inner.right<=outer.right+tol&&inner.top>=outer.top-tol&&inner.bottom<=outer.bottom+tol;
      const overlap=(a,b)=>a.left<b.right-2&&a.right>b.left+2&&a.top<b.bottom-2&&a.bottom>b.top+2;
      const node=rect(f.querySelector('.ffnode-pos'));
      if(f.dataset.slide==='features'){
        const panels=[...a.querySelectorAll('.fx-panel')],target=rect(a.querySelector('.fx-panel-target'));
        const segments=[...a.querySelectorAll('.fx-seg')],legend=[...a.querySelectorAll('.fx-gpos')];
        const chart=rect(a.querySelector('.fx-center')),policy=rect(a.querySelector('.fx-policy'));
        return {panels:panels.length,targetNodeContained:contains(target,node),noNodeOnChart:!overlap(chart,node),noOldTargetPath:+getComputedStyle(f.querySelector('.ffpath')).opacity===0,segments:segments.length,groupSum:legend.reduce((n,e)=>n+Number(e.querySelector('b').textContent),0),excluded:a.querySelectorAll('.fx-panel-excluded li').length,policyClear:policy.bottom<=rect(a.querySelector('.deck-bar')).top+2,panelTextFits:panels.every(e=>e.scrollHeight<=e.clientHeight+3&&e.scrollWidth<=e.clientWidth+3)};
      }
      const boxes=[...a.querySelectorAll('.ml-b-box')], models=[...a.querySelectorAll('.ml-b-model')];
      return {stages:a.querySelectorAll('.ml-stage-heading').length,models:models.length,boxes:boxes.length,dataNodeContained:contains(rect(a.querySelector('.ml-b-dataset')),node),testWires:a.querySelectorAll('.ml-b-wire[data-kind="test"]').length,trainWires:a.querySelectorAll('.ml-b-wire[data-kind="train"]').length,allWiresVisible:[...a.querySelectorAll('.ml-b-wire')].every(e=>+getComputedStyle(e).opacity>.99),counts:[...a.querySelectorAll('.ml-b-dataset>strong,.ml-b-split>strong')].map(e=>e.textContent),boxesDisjoint:boxes.every((e,i)=>boxes.slice(i+1).every(o=>!overlap(rect(e),rect(o)))),boxTextFits:boxes.every(e=>e.scrollHeight<=e.clientHeight+3&&e.scrollWidth<=e.clientWidth+3)};
    });
    console.log('ANALYTICAL',JSON.stringify({variant:v,w,h,mode,slide:ids[i],...info.analytical}));
   }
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
  await step(page,v,'intro');
  const scanState=()=>page.evaluate(()=>{
    const q=s=>document.querySelector(s), beam=q('.ml-scan');
    const anim=beam.getAnimations().find(a=>a.animationName==='intro-scan-pass');
    const matrix=new DOMMatrix(getComputedStyle(beam).transform);
    return {x:matrix.m41,opacity:+getComputedStyle(beam).opacity,
      forward:+getComputedStyle(q('.ml-trail-forward')).opacity,
      reverse:+getComputedStyle(q('.ml-trail-reverse')).opacity,
      complete:+getComputedStyle(q('.intro-slide .scan-complete')).opacity,
      rate:anim?.playbackRate??null,iterations:anim?.effect.getTiming().iterations??null,
      playState:anim?.playState??null};
  });
  await page.waitForFunction(()=>{const b=document.querySelector('.ml-scan');const a=b?.getAnimations().find(x=>x.animationName==='intro-scan-pass');return a&&a.currentTime>5000&&a.currentTime<6400;},null,{timeout:20000});
  result.scanForward=await scanState();
  await page.screenshot({path:out+'/'+v+'-intro-scan-forward.png'});
  await page.waitForFunction(()=>{const b=document.querySelector('.ml-scan');const a=b?.getAnimations().find(x=>x.animationName==='intro-scan-pass');return a&&a.currentTime>7900&&a.currentTime<9300;},null,{timeout:15000});
  result.scanReverse=await scanState();
  await page.screenshot({path:out+'/'+v+'-intro-scan-reverse.png'});
  await page.waitForFunction(()=>+getComputedStyle(document.querySelector('.intro-slide .scan-complete')).opacity>.99,null,{timeout:12000});
  result.scanFinished=await scanState();
  await page.waitForTimeout(1200);
  result.scanStaysHidden=(await scanState()).opacity<.01;
  await page.screenshot({path:out+'/'+v+'-intro-scan-complete.png'});
  await step(page,v,'problem');
  await page.waitForTimeout(4000);
  result.problemCounters=await page.locator('.problem-slide .stat-value').allTextContents();
  result.problemPacketRate=await page.evaluate(()=>document.querySelector('.pk-problem').getAnimations().find(a=>a.animationName==='pk-move')?.playbackRate);
  result.attackCenterError=await page.evaluate(()=>{const n=document.querySelector('.traffic-panel.hostile .stat-value > span'),p=n.parentElement.parentElement;const a=n.getBoundingClientRect(),b=p.getBoundingClientRect();return Math.abs((a.left+a.right-b.left-b.right)/2);});
  await step(page,v,'objectives');
  await page.waitForTimeout(350);
  result.objectivesRate=await page.evaluate(()=>document.querySelector('.obj-stage').getAnimations().find(a=>a.animationName==='reveal-in')?.playbackRate);
  await page.waitForTimeout(4100);
  await page.evaluate(()=>{
    window.__morphFrames=[];
    const start=performance.now(), f=document.querySelector('.frame');
    const sample=t=>{
      const dot=document.querySelectorAll('.arch-handoff-dot')[1];
      const layer=document.querySelector('.journey-layer');
      const transform=getComputedStyle(dot).transform;
      window.__morphFrames.push({ms:t-start,slide:f.dataset.slide,motion:f.dataset.motion,x:transform==='none'?null:new DOMMatrix(transform).m41,opacity:+getComputedStyle(dot).opacity,legacyHidden:getComputedStyle(layer).display==='none'});
      if(t-start<2400)requestAnimationFrame(sample);
    };requestAnimationFrame(sample);
  });
  await step(page,v,'architecture');
  await page.waitForTimeout(250);
  result.architectureRate=await page.evaluate(()=>document.querySelector('.arch-flow-card').getAnimations().find(a=>a.animationName==='reveal-in')?.playbackRate);
  result.handoffRate=await page.evaluate(()=>document.querySelector('.arch-handoff-dot').getAnimations().find(a=>a.animationName==='arch-handoff-travel')?.playbackRate);
  await page.waitForFunction(()=>document.querySelector('.frame').dataset.motion==='focus',null,{timeout:6000});
  result.morphAttribute=await frame(page).getAttribute('data-architecture-morph');
  await page.waitForTimeout(1000);
  const morphFrames=await page.evaluate(()=>window.__morphFrames);
  const activeMorph=morphFrames.filter(x=>x.slide==='architecture'&&x.motion==='transition');
  const visible=activeMorph.filter(x=>x.opacity>.05&&x.x!==null);
  const gaps=activeMorph.slice(1).map((x,i)=>x.ms-activeMorph[i].ms).sort((a,b)=>a-b);
  result.morph={durationMs:activeMorph.length?Math.round(activeMorph.at(-1).ms-activeMorph[0].ms):null,frames:activeMorph.length,p95FrameMs:gaps.length?Math.round(gaps[Math.floor((gaps.length-1)*.95)]):null,legacyHidden:activeMorph.every(x=>x.legacyHidden),nodeTravel:visible.length?Math.round(Math.max(...visible.map(x=>x.x))-Math.min(...visible.map(x=>x.x))):0};
  await page.waitForFunction(()=>{const c=[...document.querySelectorAll('.arch-flow-card')];return c.length===9&&c.every(x=>+getComputedStyle(x).opacity>.99);},null,{timeout:12000});
  result.architecture=await page.evaluate(()=>{
    const cards=[...document.querySelectorAll('.arch-flow-card')], arrows=[...document.querySelectorAll('.arch-arrow')],wires=[...document.querySelectorAll('.arch-wire')];
    return {cards:cards.length,lanes:document.querySelectorAll('.arch-flow-lane').length,arrows:arrows.filter(e=>+getComputedStyle(e).opacity>.99).length,wires:wires.filter(e=>+getComputedStyle(e).opacity>.99).length,
      hiddenHandoff:[...document.querySelectorAll('.arch-handoff-dot')].every(e=>+getComputedStyle(e).opacity<.01),
      order:cards.map(e=>e.querySelector('em').textContent),textFits:cards.every(e=>e.scrollWidth<=e.clientWidth+2&&e.scrollHeight<=e.clientHeight+2)};
  });
  await page.screenshot({path:out+'/'+v+'-architecture-complete.png'});
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(()=>document.querySelector('.frame').dataset.slide==='objectives'&&document.querySelector('.frame').dataset.architectureMorph==='true');
  await page.waitForFunction(()=>document.querySelector('.frame').dataset.motion==='focus',null,{timeout:6000});
  result.reverseMorph=true;
  await step(page,v,'architecture');
  await page.waitForFunction(()=>document.querySelector('.frame').dataset.motion==='focus',null,{timeout:6000});
  await step(page,v,'dataset');
  result.morphScope=await frame(page).getAttribute('data-architecture-morph')==='false';
  await step(page,v,'preprocessing');
  const row=page.locator('.preprocessing-canvas .pre-rows-value');
  const samples=await page.evaluate(async()=>{
   const node=document.querySelector('.preprocessing-canvas .pre-rows-value');
   const math=document.querySelector('.preprocessing-canvas .pre-math');
   const tag=document.querySelector('.preprocessing-canvas .pre-tag');
   const start=performance.now(), points=[];
   while(performance.now()-start<6100){
    points.push({ms:Math.round(performance.now()-start),rows:Number(node.textContent.replace(/,/g,'')),equationOpacity:Number(getComputedStyle(math).opacity),tagOpacity:Number(getComputedStyle(tag).opacity),connections:[...document.querySelectorAll('.pre-connector')].map(e=>+getComputedStyle(e).opacity),stepOpacity:[...document.querySelectorAll('.pre-step')].map(e=>+getComputedStyle(e).opacity)});
    await new Promise(r=>setTimeout(r,50));
   }
   return points;
  });
  result.samples=samples;
  result.connectorOrder=samples.every(x=>x.connections.length===5&&x.stepOpacity.length===6&&x.connections.every((op,i)=>op<.05||x.stepOpacity[i+1]>.05));
  result.connectorComplete=samples.at(-1).connections.every(x=>x>.99);
  const first=samples.find(x=>x.rows<2099976), intermediate=samples.find(x=>x.rows===2084723), final=samples.find(x=>x.rows===2084722);
  result.countdownMs=intermediate&&first?intermediate.ms-first.ms:null;
  result.intermediateHoldMs=final&&intermediate?final.ms-intermediate.ms:null;
  result.monotonic=samples.every((x,i)=>!i||x.rows<=samples[i-1].rows);
  result.equationAfterFinal=!!final&&samples.every(x=>x.ms>=final.ms||x.equationOpacity<0.05);
  result.tagAfterFinal=!!final&&samples.every(x=>x.ms>=final.ms||x.tagOpacity<0.05);
  await page.keyboard.press('p');
  result.sameSlideDuringCounter=await state(page)==='preprocessing';
  result.cleanedRows=await row.innerText();
  await page.screenshot({path:out+'/'+v+'-motion-preprocessing.png'});
  await step(page,v,'features');
  await page.waitForFunction(()=>[...document.querySelectorAll('.fx-gpos b')].reduce((n,e)=>n+Number(e.textContent),0)===84,null,{timeout:12000});
  await page.waitForTimeout(1000);
  await page.screenshot({path:out+'/'+v+'-features-complete.png'});
  await step(page,v,'imbalance');
  await page.waitForTimeout(1600);
  result.imbalanceAnchor=await page.evaluate(()=>{const m=new DOMMatrix(getComputedStyle(document.querySelector('.ffnode-pos')).transform);return [Math.round(m.m41),Math.round(m.m42)];});
  await step(page,v,'ml');
  await page.waitForFunction(()=>[...document.querySelectorAll('.ml-b-wire')].every(e=>+getComputedStyle(e).opacity>.99),null,{timeout:12000});
  await page.waitForTimeout(1000);
  result.mlCounts=await page.locator('.ml-b-dataset>strong,.ml-b-split>strong').allTextContents();
  await page.screenshot({path:out+'/'+v+'-ml-complete.png'});
  for(const id of ids.slice(11))await step(page,v,id);
  await page.waitForTimeout(6500);await page.screenshot({path:out+'/'+v+'-motion-rf.png'});
 }catch(e){result.errors.push(String(e));}finally{await page.close();}
 runtime.push(result);console.log('MOTION',JSON.stringify({...result,samples:undefined}));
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
const analyticalFlags=cases.flatMap(c=>c.slides.filter(s=>s.analytical).filter(s=>{const a=s.analytical;return s.id==='features'?a.panels!==3||!a.targetNodeContained||!a.noNodeOnChart||!a.noOldTargetPath||a.segments!==9||a.groupSum!==84||a.excluded!==6||!a.policyClear||!a.panelTextFits:a.stages!==3||a.models!==3||!a.dataNodeContained||!a.boxesDisjoint||!a.boxTextFits||!a.allWiresVisible||a.counts.join('|')!=='2,084,722|1,667,777|416,945';}));
console.log('ANALYTICAL_FLAGS',JSON.stringify(analyticalFlags));
if(analyticalFlags.length||errors.length||cases.some(c=>c.slides.length!==13||!c.toggle?.sameSlide||!c.toggle?.restored||!c.back)||runtime.some(c=>!(c.attackCenterError<2)||c.objectivesRate!==1.35||c.architectureRate!==1.35||c.handoffRate!==1.5||c.imbalanceAnchor?.join(',')!=='-131,-331'||c.mlCounts?.join('|')!=='2,084,722|1,667,777|416,945'||c.morphAttribute!=='true'||!c.reverseMorph||!c.morphScope||!c.morph?.legacyHidden||!(c.morph.durationMs>=1400&&c.morph.durationMs<=2400)||c.morph.nodeTravel<30||c.architecture?.cards!==9||c.architecture?.lanes!==3||c.architecture?.arrows!==8||c.architecture?.wires!==8||!c.architecture?.hiddenHandoff||!c.architecture?.textFits||!c.connectorOrder||!c.connectorComplete||!c.scanForward||c.scanForward.rate!==.75||c.scanForward.iterations!==1||c.scanForward.forward<.95||c.scanForward.reverse>.05||!c.scanReverse||c.scanReverse.reverse<.95||c.scanReverse.forward>.05||!c.scanFinished||c.scanFinished.opacity>.01||c.scanFinished.complete<.99||!c.scanStaysHidden||c.problemPacketRate!==.75||!c.problemCounters?.some(s=>s.includes('75.3'))||!c.problemCounters?.some(s=>s.includes('26'))||!c.openingStillPlaying||c.modeDuringOpening!=='cinematic'||!c.sameSlideDuringCounter||!c.cleanedRows?.includes('2,084,722')||!c.monotonic||!c.equationAfterFinal||!c.tagAfterFinal||!(c.countdownMs>=1500&&c.countdownMs<=2200)||!(c.intermediateHoldMs>=450&&c.intermediateHoldMs<=1000)))process.exitCode=1;
