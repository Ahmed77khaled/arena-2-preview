import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
const profiles=[
 ['desktop-projector',1440,810,'projector','no-preference'],
 ['desktop-cinematic',1280,720,'cinematic','no-preference'],
 ['mobile-projector',844,390,'projector','no-preference'],
 ['mobile-cinematic',844,390,'cinematic','no-preference'],
 ['desktop-reduced',1440,810,'projector','reduce'],
 ['mobile-reduced',844,390,'cinematic','reduce']
];
const deck=['opening','team','intro','problem','objectives','architecture','dataset','preprocessing','features','imbalance','ml','dt','rf','xgb'];
const browser=await chromium.launch({headless:true});
const results=[];
for(const [name,width,height,mode,reduced] of profiles){
 const page=await browser.newPage({viewport:{width,height},reducedMotion:reduced});
 await page.bringToFront();
 page.setDefaultTimeout(60000);
 const errors=[];const rows=[];let phase='initial';
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('requestfailed',r=>errors.push(r.url()));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())});
 const frame=page.locator('.frame');
 async function move(target){
   for(let i=0;i<15;i++){
     const cur=await frame.getAttribute('data-slide');
     if(cur===target)return;
     const next=deck[deck.indexOf(cur)+(deck.indexOf(target)>deck.indexOf(cur)?1:-1)];
     await page.waitForFunction(()=>document.querySelector('.frame').dataset.motion!=='transition');
     await page.keyboard.press(deck.indexOf(target)>deck.indexOf(cur)?'ArrowRight':'ArrowLeft');
     await page.waitForFunction(id=>document.querySelector('.frame').dataset.slide===id,next,{timeout:45000});
   }
   throw Error('navigation to '+target);
 }
 try{
  phase='load';await page.goto('http://127.0.0.1:8765/?mode='+mode,{waitUntil:'load'});
  phase='mode';await page.locator('.frame[data-display-mode="'+mode+'"]').waitFor();
  phase='opening start';await page.keyboard.press('ArrowRight');
  await page.waitForFunction(()=>['playing','complete'].includes(document.querySelector('.frame').dataset.openingState),null,{timeout:60000});
  phase='opening complete';await page.waitForFunction(()=>document.querySelector('.frame').dataset.openingState==='complete',null,{timeout:90000});
  phase='end navigation';await page.keyboard.press('End');
  await page.waitForFunction(()=>document.querySelector('.frame').dataset.slide==='xgb',null,{timeout:60000});
  console.log('D49_READY '+name);
  for(const id of ['dt','ml','features','objectives']){
   phase='slide '+id;const row={name,id,issues:[]};rows.push(row);
   try{
    await move(id);
    const active=page.locator('.'+id+'-canvas[data-active="true"]');
    await active.waitFor();
    await page.waitForFunction(()=>document.querySelector('.frame').dataset.motion!=='transition');
    await page.waitForTimeout(reduced==='reduce'?250: id==='dt'?11000:6500);
    row.measure=await active.evaluate((canvas,id)=>{
     const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height}};
     const el=s=>canvas.querySelector(s),r=s=>rect(el(s));
     const frame=rect(canvas.closest('.frame')),footer=r('.deck-bar');
     const common={frame,footer,title:r('.deck-title'),footerText:el('time').textContent};
     const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.x,b.x)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>1;
     if(id==='features'){
       const heading=r('.fx-group-heading'),legend=r('.fx-legend'),policy=r('.fx-policy');
       const range=document.createRange();range.selectNodeContents(el('.fx-policy'));const text=rect(range);
       const hr=document.createRange();hr.selectNodeContents(el('.fx-group-heading'));const headingText=rect(hr);
       const svg=el('.fx-viz'),m=svg.getScreenCTM(),center=new DOMPoint(944,430).matrixTransform(m),scale=Math.hypot(m.a,m.b),radius=192*scale;
       const donut={x:center.x-radius,right:center.x+radius,y:center.y-radius,bottom:center.y+radius};
       const label=r('.fx-center');const centerError=Math.abs(label.x+label.w/2-center.x);const panel=r('.fx-panel-x');const entries=[...canvas.querySelectorAll('.fx-gpos')].map(rect);
       return {...common,heading,headingText,legend,policy,text,donut,panel,entries,centerError,headingGap:Math.min(donut.y,legend.y)-headingText.bottom,donutLegendGap:legend.x-donut.right,donutPanelGap:donut.x-panel.right,policyExtra:policy.w-text.w,policyCenterError:Math.abs((policy.x+policy.right-frame.x-frame.right)/2),policyFooterGap:footer.y-policy.bottom,headingOverlap:overlap(headingText,donut)||entries.some(e=>overlap(headingText,e)),overflow:[...canvas.querySelectorAll('.fx-policy,.fx-gpos')].filter(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2).map(e=>e.className)};
     }
     if(id==='objectives'){
       const box=r('.obj-takeaway'),range=document.createRange();
       range.selectNodeContents(el('.obj-takeaway strong'));const text=rect(range);
       const stageBottom=Math.max(...[...canvas.querySelectorAll('.obj-copy')].map(e=>rect(e).bottom));
       return {...common,box,text,stageBottom,boxExtra:box.w-text.w,boxCenterError:Math.abs((box.x+box.right-frame.x-frame.right)/2),stageGap:box.y-stageBottom,footerGap:footer.y-box.bottom,overflow:[...canvas.querySelectorAll('.obj-takeaway')].filter(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2).map(e=>e.className)};
     }
     if(id==='ml'){
       const wires=[...canvas.querySelectorAll('.ml-b-wire')].map(e=>({kind:e.dataset.kind,width:parseFloat(getComputedStyle(e).strokeWidth),opacity:+getComputedStyle(e).opacity}));
       return {...common,wires,testLabel:el('.ml-b-split[data-kind="test"]').textContent,trainLabel:el('.ml-b-split[data-kind="train"]').textContent,summary:r('.ml-summary-band'),overflow:[...canvas.querySelectorAll('.ml-b-box,.ml-question')].filter(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2).map(e=>e.className)};
     }
     const cards=['.dt-advantages','.dt-limitations'].map(s=>({s,...r(s)}));
     const paths=[...canvas.querySelectorAll('.dt-branch,.dt-route-path')];
     const nodes=[...canvas.querySelectorAll('.dt-node circle')];
     const collisions=[];
     for(const card of cards){
       for(const path of paths){
         const len=path.getTotalLength(),mat=path.getScreenCTM();
         const sw=parseFloat(getComputedStyle(path).strokeWidth)*Math.hypot(mat.a,mat.b)/2;
         for(let i=0;i<=200;i++){
           const pt=path.getPointAtLength(len*i/200).matrixTransform(mat);
           if(pt.x>=card.x-sw&&pt.x<=card.right+sw&&pt.y>=card.y-sw&&pt.y<=card.bottom+sw){collisions.push({card:card.s,path:path.getAttribute('d')});break}
         }
       }
       for(const n of nodes)if(overlap(card,rect(n)))collisions.push({card:card.s,node:n.getAttribute('cx')});
     }
     const callouts=[...canvas.querySelectorAll('.dt-callout,.dt-class,.dt-question')].map(rect);
     return {...common,cards,collisions,calloutOverlap:cards.some(c=>callouts.some(x=>overlap(c,x))),overflow:[...canvas.querySelectorAll('.dt-comparison')].filter(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2).map(e=>e.className)};
    },id);
    const m=row.measure;const check=(ok,label)=>{if(!ok)row.issues.push(label)};
    check(m.title.bottom<m.footer.y,'title/footer');
    if(id==='features'){
     check(!m.headingOverlap,'heading overlaps chart/legend');
     check(m.centerError<2,'84 label center alignment');
     check(m.donutLegendGap>=0&&m.donutPanelGap>=0,'donut lateral clearance');
     check(m.policyCenterError<2&&m.policyExtra>=0&&m.policyExtra<40,'compact centered policy');
     check(m.policyFooterGap>=0,'policy footer clearance');
    }else if(id==='objectives'){
     check(m.boxCenterError<2&&m.boxExtra>=0&&m.boxExtra<45,'compact centered objective takeaway');
     check(m.stageGap>=0&&m.footerGap>=0,'objective stage/footer clearance');
    }else if(id==='ml'){
     check(m.wires.filter(w=>w.kind==='train'||w.kind==='test').every(w=>w.width===5&&w.opacity>.95),'equal visible 5px train/test wires');
     check(m.testLabel.includes('20% TEST')&&m.trainLabel.includes('80% TRAIN'),'split labels');
    }else{
     check(Math.abs(m.cards[0].y-m.cards[1].y)<1,'comparison cards equal top');
     check(m.collisions.length===0,'comparison cards overlap branches/nodes');
     check(!m.calloutOverlap,'comparison cards overlap another label');
     check(m.cards.every(c=>c.x>=m.frame.x&&c.right<=m.frame.right&&c.bottom<m.footer.y),'comparison containment');
    }
    check(m.overflow.length===0,'text clipping '+m.overflow.join(','));
    await page.screenshot({path:'qa-results/'+name+'-'+id+'.png'});
    row.pass=row.issues.length===0;
   }catch(e){row.pass=false;row.issues.push(String(e));await page.screenshot({path:'qa-results/'+name+'-'+id+'-failure.png'}).catch(()=>{})}
  }
 }catch(e){const diagnostic=await frame.evaluate(f=>({dataset:{...f.dataset},visibility:document.visibilityState,focus:document.hasFocus()})).catch(()=>null);rows.push({name,phase,diagnostic,pass:false,issues:[String(e)]});await page.screenshot({path:'qa-results/'+name+'-setup-failure.png'}).catch(()=>{})}
 finally{await page.close()}
 results.push({name,errors,rows});
}
await browser.close();
await writeFile('qa-results/report.json',JSON.stringify(results,null,2));
for(const p of results)for(const r of p.rows)console.log('D49_QA '+JSON.stringify({...r,errors:p.errors}));
if(results.some(p=>p.errors.length||p.rows.length!==4||p.rows.some(r=>!r.pass)))process.exitCode=1;
