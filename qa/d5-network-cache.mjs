import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';

const variant = process.env.VARIANT;
const targets = new Set(['team', 'intro', 'objectives', 'dataset', 'features', 'imbalance']);
const ids = ['team','intro','problem','objectives','architecture','dataset','preprocessing','features','imbalance'];
const browser = await chromium.launch({ headless: true });
const browserCDP = await browser.newBrowserCDPSession();
const gpu = (await browserCDP.send('SystemInfo.getInfo')).gpu;
const order=variant==='arena'?['original','pattern','svg-image','original']:['original','svg-image','pattern','original'];
// All treatments preserve the original moving network, live packets and star/mesh transforms.
async function cacheNodes(page,treatment) {
  return page.evaluate(async treatment=>{
    const ns='http://www.w3.org/2000/svg', mesh=document.querySelector('.network-mesh');
    const first=mesh.querySelector(':scope > g > circle[filter="url(#blur)"]');
    if(!first) throw Error('Missing mesh glow');
    const groups=[...mesh.children].filter(g=>g.querySelector(':scope > circle[filter="url(#blur)"]'));
    if(groups.length!==78)throw Error('Unexpected mesh node count '+groups.length);
    const parent=groups[0].parentNode;
    const circles=groups.flatMap(g=>[...g.querySelectorAll('circle')].map(c=>c.cloneNode(true)));
    let replacement;
    if(treatment==='pattern'){
      const pattern=document.createElementNS(ns,'pattern');
      const id='d5-qa-node-pattern';pattern.setAttribute('id',id);pattern.setAttribute('patternUnits','userSpaceOnUse');
      for(const [k,v] of Object.entries({x:'540',y:'0',width:'1000',height:'810',viewBox:'540 0 1000 810'}))pattern.setAttribute(k,v);
      pattern.append(...circles);document.querySelector('.network-layer svg defs').append(pattern);
      replacement=document.createElementNS(ns,'rect');
      for(const [k,v] of Object.entries({x:'540',y:'0',width:'1000',height:'810',fill:'url(#'+id+')'}))replacement.setAttribute(k,v);
    } else {
      const svg=document.createElementNS(ns,'svg');
      for(const [k,v] of Object.entries({width:'1000',height:'810',viewBox:'540 0 1000 810'}))svg.setAttribute(k,v);
      const defs=document.createElementNS(ns,'defs');defs.append(document.querySelector('.network-layer #blur').cloneNode(true));
      svg.append(defs,...circles);
      const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
      const img=new Image();img.src=url;await img.decode();
      replacement=document.createElementNS(ns,'image');
      for(const [k,v] of Object.entries({x:'540',y:'0',width:'1000',height:'810',href:url}))replacement.setAttribute(k,v);
    }
    parent.insertBefore(replacement,groups[0]);groups.forEach(g=>g.remove());
    return groups.length;
  },treatment);
}
const output = { variant, chromium:browser.version(), gpu:gpu.devices.map(d=>d.deviceString), order, traversals:[] };
async function sample(page, ms) {
  return page.evaluate(async ms => {
    const deltas = [];
    await new Promise(done => requestAnimationFrame(start => {
      let last = start;
      function tick(now) {
        deltas.push(now-last);
        last = now;
        if(now-start<ms) requestAnimationFrame(tick); else done();
      }
      requestAnimationFrame(tick);
    }));
    const sorted = [...deltas].sort((a,b)=>a-b);
    return { frames:deltas.length, hz:1000*deltas.length/deltas.reduce((a,b)=>a+b),
      p95:sorted[Math.floor((sorted.length-1)*.95)], over50:deltas.filter(x=>x>50).length };
  }, ms);
}
try {
  for (const treatment of order) {
    const mode = 'cinematic';
    const page = await browser.newPage({viewport:{width:1440,height:810},reducedMotion:'no-preference'});
    const row = {treatment, slides:[], errors:[]};
    output.traversals.push(row);
    page.on('pageerror', e => row.errors.push(String(e)));
    page.on('requestfailed', r => row.errors.push(r.url()));
    page.on('response', r => {if(r.status() >= 400) row.errors.push(r.url()+' '+r.status());});
    try {
      const subpath = variant === 'arena' ? 'arena-refined/' : '';
      await page.goto('http://127.0.0.1:8765/arena-2-preview/'+subpath+'?mode='+mode);
      await page.locator('.frame[data-display-mode="'+mode+'"]').waitFor();

      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(()=>document.querySelector('.frame').dataset.openingState==='complete');
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      if(treatment!=='original') {
        // Deterministic SVG/CSS clocks at the same frozen pose for pixel parity.
        await page.evaluate(()=>{const n=document.querySelector('.network-layer svg');n.pauseAnimations();n.setCurrentTime(16);window.__d5Running=document.querySelector('.frame').getAnimations({subtree:true}).filter(a=>a.playState==='running');window.__d5Running.forEach(a=>a.pause());});
        const base='qa-results/'+variant+'-'+treatment;
        await page.screenshot({path:base+'-before.png'});
        await cacheNodes(page,treatment);
        await page.waitForTimeout(120);
        await page.screenshot({path:base+'-after.png'});
        await page.evaluate(()=>{const n=document.querySelector('.network-layer svg');n.unpauseAnimations();window.__d5Running.forEach(a=>a.play());});
      }
      for(const id of ids){
        await page.waitForTimeout(120);
        console.log('D5_STEP',treatment,id,await page.locator('.frame').getAttribute('data-slide'));
        await page.keyboard.press('ArrowRight');
        await page.waitForFunction(id=>document.querySelector('.frame').dataset.slide===id,id,{timeout:25000});
        if(targets.has(id)) {
          const entry = await sample(page, 4000);
          row.slides.push({id, entry, settled:await sample(page, 1800)});
        }
        await page.waitForFunction(()=>{const f=document.querySelector('.frame');return f.dataset.motion!=='transition'&&f.dataset.supervision!=='active';});
      }
    } finally { await page.close(); }
    console.log('D5_DIAG '+JSON.stringify(row));
  }
} finally {
  await browser.close();
  await writeFile('qa-results/diagnosis.json',JSON.stringify(output,null,2));
}
if(output.traversals.length!==order.length || output.traversals.some(r=>r.errors.length||r.slides.length!==targets.size)) process.exitCode=1;
