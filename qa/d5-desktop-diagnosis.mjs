import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';

const variant = process.env.VARIANT;
const targets = new Set(['team', 'intro', 'objectives', 'dataset', 'features', 'imbalance']);
const ids = ['team','intro','problem','objectives','architecture','dataset','preprocessing','features','imbalance'];
const browser = await chromium.launch({ headless: true });
const browserCDP = await browser.newBrowserCDPSession();
const gpu = (await browserCDP.send('SystemInfo.getInfo')).gpu;
const variants = {
  projector: '',
  cinematic: '',
  layer: '.frame[data-display-mode="cinematic"] .focus-veil, .frame[data-display-mode="cinematic"] .slide[data-active="true"] { will-change: transform; }',
  gradient: '.frame[data-display-mode="cinematic"] { background:none } .frame[data-display-mode="cinematic"]::before { content:""; position:absolute; inset:0; z-index:-1; pointer-events:none; transform:translateZ(0); background:radial-gradient(ellipse at 76% 50%,#08243a 0%,#081523 42%,#08111f 75%,#060e1b 100%); }',
};
const order = variant === 'arena' ? ['cinematic','layer','projector','gradient','cinematic'] : ['cinematic','gradient','projector','layer','cinematic'];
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
    const mode = treatment === 'projector' ? 'projector' : 'cinematic';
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
      if(variants[treatment]) await page.addStyleTag({content:variants[treatment]});
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(()=>document.querySelector('.frame').dataset.openingState==='complete');
      for(const id of ids){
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
