#!/usr/bin/env node
/* Wine Atlas feedback check: every tab against every request the owner has made (rules.js).

   Usage (from anywhere; needs Node and Playwright, which the cloud container has):
     node build/check/check_feedback.js                 every tab in index.html, plus any built page not in it yet
     node build/check/check_feedback.js piedmont        only these tab keys (or page files: piedmont.html)
     node build/check/check_feedback.js --dir /tmp/out  check pages built into another folder
                                                        (python3 build/build_rel.py /tmp/out first)
     node build/check/check_feedback.js --quick         skip the slow per-view label pass (F09)
   Writes build/check/report.md and report.json next to this file (or under --dir's build/check
   when --out is given: --out <folder>). Exit code 0 = everything passes, 1 = a rule failed.

   Tabs are found on their own: every key in index.html's PAGES, and every *.html at the top of
   the atlas folder that is not in PAGES yet (checked in a stand-in shell, and failed on F19 until
   it is added). Each page's family is detected from what the page defines (see rules.js), so a
   new region tab built from the Bordeaux page's code gets every region rule automatically. */
const fs=require('fs'), path=require('path');
const {chromium}=require('playwright');
const RULES=require('./rules.js'), MERGED_OK=RULES.MERGED_OK;
const serve=require('./serve.js');

const args=process.argv.slice(2);
const opt=k=>{ const i=args.indexOf(k); if(i<0) return null; const v=args[i+1]; args.splice(i,2); return v; };
const flag=k=>{ const i=args.indexOf(k); if(i<0) return false; args.splice(i,1); return true; };
const ATLAS=path.resolve(opt('--dir')||path.join(__dirname,'..','..'));
const SRC=path.resolve(__dirname,'..','..');            /* the wine-atlas folder holding build/ and handoff/ */
const OUT=path.resolve(opt('--out')||__dirname);
const JOBS=Math.max(1,parseInt(opt('--jobs')||process.env.CHECK_JOBS||'3',10)||3);
const QUICK=flag('--quick');
const want=args.map(a=>a.replace(/\.html$/,''));

const index=fs.readFileSync(path.join(ATLAS,'index.html'),'utf8');
const objOf=name=>{ const m=index.match(new RegExp('const '+name+'=\\{([^}]*)\\}')); const o={};
  if(m) m[1].replace(/([a-z_]+):"([^"]*)"/g,(_,k,v)=>{ o[k]=v; }); return o; };
const PAGES=objOf('PAGES'), TITLE=objOf('TITLE');
const NAV=[...index.matchAll(/data-tab="([a-z_]+)"/g)].map(m=>m[1]);
/* CC-014: the tabs that keep a top-bar button (TOP in build_rel.py); every other tab is reached from the Old World pane */
const TOPBAR=(()=>{ const m=index.match(/const TOP=(\[[^\]]*\])/); try{ return m?JSON.parse(m[1]):NAV; }catch(e){ return NAV; } })();
const tabs=Object.keys(PAGES).map(k=>({key:k,file:PAGES[k],inShell:true}));
fs.readdirSync(ATLAS).filter(f=>f.endsWith('.html')&&f!=='index.html'&&!Object.values(PAGES).includes(f)&&!(RULES.RETIRED||{})[f])
  .forEach(f=>tabs.push({key:f.replace(/\.html$/,''),file:f,inShell:false}));
const todo=want.length?tabs.filter(t=>want.includes(t.key)):tabs;
if(want.length&&!todo.length){ console.error('No such tab or page: '+want.join(', ')); process.exit(2); }

const PRIMER=fs.existsSync(path.join(SRC,'handoff/PRIMER.md'))?fs.readFileSync(path.join(SRC,'handoff/PRIMER.md'),'utf8'):'';
const BUILD_REL=fs.existsSync(path.join(SRC,'build/build_rel.py'))?fs.readFileSync(path.join(SRC,'build/build_rel.py'),'utf8'):'';

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const results=[];   /* {tab, rule, status: pass|fail|n/a, detail} */
const put=(tab,rule,ok,detail)=>results.push({tab,rule,status:ok===null?'n/a':ok?'pass':'fail',detail:detail||''});

/* records every word lettered on a canvas (the base map's town names), in CSS pixels of the canvas */
const CANVAS_HOOK=`(()=>{ const P=CanvasRenderingContext2D.prototype, f=P.fillText; window.__cvText=[];
  P.fillText=function(t,x,y){ try{ const m=this.getTransform(), cv=this.canvas, sx=1, sy=1;
    const fs=parseFloat((this.font.match(/([\\d.]+)px/)||[])[1]||10), w=this.measureText(t).width;
    const px=(m.a*x+m.c*y+m.e)*sx, py=(m.b*x+m.d*y+m.f)*sy, k=Math.hypot(m.a,m.b)*sx;
    const al=this.textAlign, x0=al==='center'?px-w*k/2:(al==='right'||al==='end')?px-w*k:px;
    window.__cvText.push({t:String(t),cv,x0,y0:py-fs*k*0.8,x1:x0+w*k,y1:py+fs*k*0.2,size:fs*k,at:performance.now()}); }catch(e){}
    return f.apply(this,arguments); };
  /* a clear of the whole canvas wipes what was lettered on it (CC-003: the base map letters its
     town names again when the page labels move), so those words are no longer on screen */
  const cr=P.clearRect; P.clearRect=function(x,y,w,h){ try{ const m=this.getTransform(), cv=this.canvas;
    if(m.a===1&&m.d===1&&!m.b&&!m.c&&!m.e&&!m.f&&x<=0&&y<=0&&x+w>=cv.width&&y+h>=cv.height) window.__cvText=window.__cvText.filter(e=>e.cv!==cv); }catch(e){}
    return cr.apply(this,arguments); }; })();`;

async function openTab(ctx,tab,hash){
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{ if(m.type()==='error'&&!/Failed to load resource|ERR_|fonts\.g/i.test(m.text())) errs.push('console.error: '+m.text()); });
  const url=tab.inShell?`http://atlas.local/index.html#tab=${tab.key}${hash||''}`
    :`http://atlas.local/__shell__.html?page=${encodeURIComponent(tab.file+(hash?'#'+hash.slice(1):''))}&key=${tab.key}`;
  await p.goto(url,{waitUntil:'load'});
  let fr=null;
  for(let i=0;i<80&&!fr;i++){ const h=await p.$(`iframe#f-${tab.key}`); if(h){ const f=await h.contentFrame(); if(f&&f.url().includes(tab.file)) fr=f; } if(!fr) await sleep(150); }
  if(!fr) return {p,fr:null,errs};
  try{ await fr.waitForLoadState('load',{timeout:60000}); }catch(e){}
  await sleep(1800);
  return {p,fr,errs};
}
const frameBox=async(p,key)=>{ const h=await p.$(`iframe#f-${key}`); return h?await h.boundingBox():{x:0,y:0}; };

/* ---------- in-page helpers, injected into each frame ---------- */
const HELPERS=`window.__ck={
  vis(el){ if(!el||!el.getBoundingClientRect) return false; const r=el.getBoundingClientRect(); if(r.width<1||r.height<1) return false;
    if(el.checkVisibility&&!el.checkVisibility({opacityProperty:true,visibilityProperty:true})) return false; return true; },
  svgOf(){ return (typeof svgMap!=="undefined"&&svgMap)||document.querySelector("svg#map")||document.querySelector("#map svg")||document.querySelector("svg"); },
  /* the map-unit rectangle actually on screen: the viewBox widened to the element's shape (preserveAspectRatio meet) */
  visible(){ const s=this.svgOf(), r=s.getBoundingClientRect(), v=(s.getAttribute("viewBox")||"0 0 1 1").split(/[ ,]+/).map(Number);
    const par=(s.getAttribute("preserveAspectRatio")||"xMidYMid meet");
    if(par==="none") return v;
    const ea=r.width/r.height, va=v[2]/v[3]; let w=v[2],h=v[3];
    if(par.includes("slice")){ if(ea>va) h=w/ea; else w=h*ea; } else { if(ea>va) w=h*ea; else h=w/ea; }
    return [v[0]+v[2]/2-w/2, v[1]+v[3]/2-h/2, w, h]; },
  /* labels on screen: SVG text in the map plus base-map names lettered on the visible canvas since t0 */
  labels(t0){ const s=this.svgOf(), R=s.getBoundingClientRect(), out=[];
    s.querySelectorAll("text").forEach(t=>{ if(!this.vis(t)||!t.textContent.trim()) return; const b=t.getBoundingClientRect();
      if(b.right<R.left||b.left>R.right||b.bottom<R.top||b.top>R.bottom) return;
      const m=t.getScreenCTM(), size=parseFloat(getComputedStyle(t).fontSize)*(m?Math.hypot(m.a,m.b):1);
      out.push({t:t.textContent.trim().slice(0,40),kind:"map",x0:b.left,y0:b.top,x1:b.right,y1:b.bottom,size}); });
    const seen=new Set();
    (window.__cvText||[]).filter(e=>e.at>=t0&&e.cv.isConnected&&getComputedStyle(e.cv).display!=="none").forEach(e=>{
      const cr=e.cv.getBoundingClientRect(), kx=cr.width/e.cv.width, ky=cr.height/e.cv.height; const k=e.t+"|"+Math.round(e.x0)+"|"+Math.round(e.y0); if(seen.has(k)) return; seen.add(k);
      const b={x0:cr.left+e.x0*kx,y0:cr.top+e.y0*ky,x1:cr.left+e.x1*kx,y1:cr.top+e.y1*ky};
      if(b.x1<R.left||b.x0>R.right||b.y1<R.top||b.y0>R.bottom) return;
      out.push({t:e.t.slice(0,40),kind:"town",...b,size:e.size*ky}); });
    return out; },
  overlaps(L){ const bad=[];
    for(let i=0;i<L.length;i++) for(let j=i+1;j<L.length;j++){ const a=L[i], b=L[j];
      const ix=Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0), iy=Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0); if(ix<=0||iy<=0) continue;
      const sm=Math.min((a.x1-a.x0)*(a.y1-a.y0),(b.x1-b.x0)*(b.y1-b.y0)); if(sm>0&&ix*iy/sm>0.3&&a.t!==b.t) bad.push(a.t+" / "+b.t); }
    return bad; },
  /* Old World: its script is wrapped in a function, so drive it through its own hooks */
  sel(k){ if(k) window.__openPlace("rg",k); else { const z=document.getElementById("zhome"); if(z) z.click(); } },
  /* a screen point where this element is the top thing under the mouse */
  hitPoint(el){ const e=el.getBoundingClientRect(), m=this.svgOf().getBoundingClientRect();
    const r={left:Math.max(e.left,m.left,0),top:Math.max(e.top,m.top,0),right:Math.min(e.right,m.right,innerWidth),bottom:Math.min(e.bottom,m.bottom,innerHeight)};
    if(r.right-r.left<2||r.bottom-r.top<2) return null;
    /* appellation areas can be sparse patches of vineyard: sample about every 12 px (at most 60 × 60 points) */
    const nx=Math.min(60,Math.max(9,Math.round((r.right-r.left)/12))), ny=Math.min(60,Math.max(9,Math.round((r.bottom-r.top)/12)));
    for(let gy=1;gy<ny;gy++) for(let gx=1;gx<nx;gx++){ const x=r.left+(r.right-r.left)*gx/nx, y=r.top+(r.bottom-r.top)*gy/ny; const h=document.elementFromPoint(x,y); if(h&&(h===el||el.contains(h))) return {x,y}; }
    return null; }
};`;

async function family(fr){
  return fr.evaluate(()=>{
    if(typeof infoCh==="function"&&typeof infoApp==="function"&&typeof CH!=="undefined"&&typeof APPS!=="undefined"&&typeof S!=="undefined") return "region";
    if(typeof infoClimat0==="function"&&typeof openDom==="function"&&typeof mapSites!=="undefined") return "burgundy";
    if(window.FRR&&window.FRG&&typeof window.__openPlace==="function"&&document.querySelector("svg#map")) return "overview";
    if(!document.querySelector("svg")) return "list";
    return "unknown"; });
}

/* ---------- views for the fill and label checks ---------- */
async function settle(fr,ms){ await sleep(ms||900); }
async function wheelOut(p,fr,key){ const off=await frameBox(p,key);
  const r=await fr.evaluate(()=>{ const s=__ck.svgOf(); s.scrollIntoView({block:"center"}); const b=s.getBoundingClientRect(); return {x:b.left+b.width/2,y:b.top+b.height/2}; });
  await sleep(300); await p.mouse.move(off.x+r.x,off.y+r.y); for(let i=0;i<30;i++){ await p.mouse.wheel(0,600); await sleep(50); } await settle(fr,1200); }
async function drag(p,fr,key,dx,dy){ const off=await frameBox(p,key);
  const r=await fr.evaluate(()=>{ const b=__ck.svgOf().getBoundingClientRect(); return {x:b.left+b.width/2,y:b.top+b.height/2,w:b.width,h:b.height}; });
  const x=off.x+r.x, y=off.y+r.y; await p.mouse.move(x,y); await p.mouse.down();
  for(let i=1;i<=12;i++){ await p.mouse.move(x+dx*r.w*i/12*0.45,y+dy*r.h*i/12*0.45); await sleep(25); }
  await p.mouse.up(); await settle(fr,900); }
async function goHomeView(fr,fam){ await fr.evaluate(f=>{ try{
  if(f==="region"&&typeof goHome==="function") goHome();
  else if(f==="overview") __ck.sel(null);
  else if(f==="burgundy"&&typeof setVB==="function"&&typeof regionHome==="function") setVB(regionHome(),false);
  }catch(e){} },fam); await settle(fr,1000); }

async function checkFill(t,p,fr,fam,label){
  const pane=await fr.evaluate(()=>{ const s=__ck.svgOf(), par=s.parentElement, a=s.getBoundingClientRect(), b=par.getBoundingClientRect();
    const cs=getComputedStyle(par), bw=parseFloat(cs.borderLeftWidth)+parseFloat(cs.borderRightWidth), bh=parseFloat(cs.borderTopWidth)+parseFloat(cs.borderBottomWidth);
    return {gapW:Math.round(b.width-bw-a.width), gapH:Math.round(b.height-bh-a.height),
      cover:(typeof OSMB!=="undefined")?(OSMB.C||"none"):(window.FRG&&FRG.base)?(FRG.base.cover||"none"):null}; });
  const fails=[];
  if(Math.abs(pane.gapW)>2||Math.abs(pane.gapH)>2) fails.push(`map is ${pane.gapW}×${pane.gapH} px smaller than its pane`);
  const L=label?label+': ':'';
  if(pane.cover===null){ put(t.key,'F02',!fails.length,L+(fails.join('; ')||'map fills its pane (no base map data on this page)')); return; }
  if(pane.cover==="none"){ fails.push('base map has no cover box (OSMB.C, or FRG.base.cover on Old World), so the view is not kept inside the base-map data'); put(t.key,'F02',false,L+fails.join('; ')); return; }
  const C=pane.cover; /* [x0,y0,x1,y1] */
  const views=[];
  const look=async name=>{ const v=await fr.evaluate(()=>__ck.visible()); const tol=Math.max(v[2],v[3])*0.004;
    const out=[C[0]-v[0],v[0]+v[2]-C[2],C[1]-v[1],v[1]+v[3]-C[3]].map(x=>x>tol?x:0);
    if(out.some(x=>x>0)){ const pct=Math.round(100*Math.max(out[0]+out[1],0)/v[2]+100*Math.max(out[2]+out[3],0)/v[3]); views.push(`${name}: ${pct||1}% of the view is past the base map`); } };
  await goHomeView(fr,fam); await look('home');
  await wheelOut(p,fr,t.key); await look('zoomed out');
  for(const [n,dx,dy] of [['panned to the west edge',1,0],['east',-1,0],['north',0,1],['south',0,-1]]){
    for(let i=0;i<4;i++) await drag(p,fr,t.key,dx,dy); await look(n); await goHomeView(fr,fam); await wheelOut(p,fr,t.key); }
  fails.push(...views);
  put(t.key,'F02',!fails.length,(label?label+': ':'')+(fails.join('; ')||'fills the pane; base map covers home, zoomed-out and all four edges'));
}

const MINPX=5, MAXPX=26;
async function checkLabels(t,p,fr,fam){
  if(QUICK){ put(t.key,'F09',null,'skipped (--quick)'); return; }
  const views=[['home',null]];
  const extra=await fr.evaluate(f=>{
    if(f==="region") return REG.map(r=>["region "+r[1],["reg",r[0]]]).concat(APPS.map((a,i)=>["appellation "+a.n,["app",i]]));
    if(f==="burgundy") return (typeof DATA!=="undefined"?DATA.slice(0,12):[]).map(d=>["village "+d.n,["vil",d.s,d.n]]);
    if(f==="overview"){ const R=window.FRR; return Object.keys(R).filter((k,i)=>i%6===0).map(k=>["region "+R[k].name,["ow",k]]); }
    return []; },fam);
  views.push(...extra);
  const small=[], big=[], ovl=[];
  for(const [name,how] of views){
    const t0=await fr.evaluate(([f,h])=>{ const t0=performance.now(); try{
      if(!h){ if(f==="region") goHome(); else if(f==="overview") __ck.sel(null); else if(typeof setVB==="function") setVB(regionHome(),false); }
      else if(h[0]==="reg") openReg(h[1],false); else if(h[0]==="app") openApp(h[1],false);
      else if(h[0]==="vil") window.__openPlace("v",h[1],h[2]); else if(h[0]==="ow") __ck.sel(h[1]);
    }catch(e){} return t0; },[fam,how]);
    await sleep(1500);
    const L=await fr.evaluate(t0=>__ck.labels(t0-5),t0);
    /* font size on screen. Bordeaux's labels are the reference the owner accepted (C035 sized the Rhône to them): towns
       up to about 20 px, page labels up to about 24 px. The Rhône bug was about five times that. */
    L.forEach(l=>{ if(l.size<MINPX) small.push(`${l.t} (${l.size.toFixed(1)} px, ${name})`); if(l.size>MAXPX) big.push(`${l.t} (${l.size.toFixed(0)} px, ${name})`); });
    const o=await fr.evaluate(L=>__ck.overlaps(L),L); o.forEach(x=>ovl.push(`${x} (${name})`));
  }
  const fails=[]; const cut=(a,n)=>a.slice(0,n).join('; ')+(a.length>n?` … and ${a.length-n} more`:'');
  if(big.length) fails.push(`${big.length} label(s) too big: ${cut(big,4)}`);
  if(small.length) fails.push(`${small.length} label(s) too small: ${cut(small,4)}`);
  if(ovl.length) fails.push(`${ovl.length} overlapping pair(s): ${cut(ovl,5)}`);
  put(t.key,'F09',!fails.length,fails.join(' | ')||`${views.length} views: sizes ${MINPX}-${MAXPX} px, no overlaps`);
}

/* ---------- region family ---------- */
async function checkRegion(t,p,fr){
  /* F01 list row opens drawer, F10 drawer back button */
  const dw=await fr.evaluate(async()=>{ const b=document.querySelector("#clist [data-go]"); if(!b) return {err:"no list rows (#clist [data-go])"};
    const nm=CH[+b.dataset.go].n; b.click(); await new Promise(r=>setTimeout(r,400));
    const d=document.getElementById("cdrawer"), body=document.getElementById("dwBody");
    const r={open:!!(d&&d.classList.contains("open")), head:body&&body.querySelector("h3")?body.querySelector("h3").textContent:"", nm, bk:!!(body&&body.querySelector(".bk-btn"))};
    if(typeof closeDrawer==="function") closeDrawer(); return r; });
  if(dw.err) put(t.key,'F01',false,dw.err);
  else put(t.key,'F01',dw.open&&dw.head.includes(dw.nm),dw.open?`row "${dw.nm}" opened the drawer`+(dw.head.includes(dw.nm)?'':' but with the wrong panel'):`row "${dw.nm}" did not open the drawer`);

  /* every producer panel */
  const pr=await fr.evaluate(()=>{ try{ localStorage.setItem("atlas-ws-auction","0"); }catch(e){} if(typeof setWsAuctionB==="function") setWsAuctionB(false,true);
    const o={n:CH.length,noBk:[],gv:0,noWs:[],badWs:[],noCt:[],tier:0,price:0,bottles:0,sch:0,grid:0,noSch:[],prof:0,box:0,copy:0,merged:[]};
    CH.forEach((c,ci)=>{ infoCh(ci); const m=mapInfo, f=m.firstElementChild;
      if(!(f&&f.classList.contains("bk-btn"))&&!m.querySelector(":scope > .bk-btn")) o.noBk.push(c.n);
      if(c.w&&c.w.gv){ o.gv++; const a=m.querySelector("a.wl-ws"); if(!a) o.noWs.push(c.n); else if(!/wine-searcher\.com\/find\/[^/]+\/1\/usa-ca\/-\/ndpe$/.test(a.href)) o.badWs.push(c.n+": "+a.href.split("/find/")[1]);
        if(!m.querySelector("a.wl-ct[href*='cellartracker.com']")) o.noCt.push(c.n);
        if(m.querySelector(".sch")) o.sch++; else o.noSch.push(c.n); if(m.querySelector("ul.scores li, ul.wsc li")) o.grid++; }
      if(m.querySelector(".tier")||[...m.querySelectorAll(".badge")].some(b=>b.textContent.trim())) o.tier++; if(/\$\s?\d/.test(m.textContent)) o.price++; if(/bottles/i.test(m.textContent)) o.bottles++;
      if(m.querySelector(".tp-y")&&/\d\s?m\b/.test(m.querySelector(".tp-y").textContent)) o.prof++;
      if(/copy link/i.test(m.textContent)) o.copy++;
      if(/\s&\s/.test(c.n)&&!/^(Domaine|Maison|Cave|Vignobles?)\s+[A-ZÉÈ][\p{L}'-]+\s+&\s+[A-ZÉÈ][\p{L}'-]+\s+\S/u.test(c.n)&&!/(P[èe]re|Fils|Fr[èe]res|Filles?|Cie|Enfants)\s*&|&\s*(Fils|Filles?|Fr[èe]res|Cie|Enfants|Figli|Figlio|Hijos|Hermanos)/.test(c.n)) o.merged.push(c.n); });
    return o; });
  const list=(a,n)=>a.slice(0,n||5).join(', ')+(a.length>(n||5)?` and ${a.length-(n||5)} more`:'');
  put(t.key,'F10',!pr.noBk.length&&dw.bk!==false,pr.noBk.length?`${pr.noBk.length} of ${pr.n} producer panels have no back button: ${list(pr.noBk)}`:(dw.bk?`all ${pr.n} producer panels and the drawer have one`:'drawer has no back button'));
  const mg=pr.merged.filter(n=>!MERGED_OK[n]);
  put(t.key,'F03',!mg.length,mg.length?`merged entries: ${list(mg)}`:`no merged entries${pr.merged.length?` (kept on purpose: ${pr.merged.join(', ')})`:''}`);
  const f6=[]; if(pr.noWs.length) f6.push(`no WS link: ${list(pr.noWs)}`); if(pr.noCt.length) f6.push(`no CT link: ${list(pr.noCt)}`);
  if(pr.tier<pr.n*0.5) f6.push(`tier on only ${pr.tier} of ${pr.n}`); if(pr.price<pr.gv*0.5) f6.push(`price on only ${pr.price} of ${pr.gv}`); if(pr.bottles<pr.n*0.5) f6.push(`bottles on only ${pr.bottles} of ${pr.n}`);
  put(t.key,'F06',!f6.length&&pr.gv>0,f6.join('; ')||(pr.gv?`${pr.gv} top wines with WS and CT; tier ${pr.tier}, price ${pr.price}, bottles ${pr.bottles} of ${pr.n}`:'no producer has a top wine'));
  put(t.key,'F05',!pr.noSch.length&&pr.grid>0,pr.grid===0?'no producer panel has scores by vintage (ul.scores or ul.wsc)':pr.noSch.length?`${pr.noSch.length} panels have no scores section: ${list(pr.noSch)}`:`${pr.grid} of ${pr.gv} top wines have a vintage grid; the rest say none are published`);
  put(t.key,'F17',pr.prof>0,pr.prof?`${pr.prof} producer panels have a profile with a metres scale`:'no producer panel has a slope profile with a metres scale (.tp-y)');
  put(t.key,'F13',!pr.copy&&!(await fr.evaluate(()=>/copy link/i.test(document.body.innerText))),pr.copy?'a panel offers "Copy link"':'no "Copy link"');

  /* F04: WS link pattern and auction toggle */
  const ws=await fr.evaluate(async()=>{ const ci=CH.findIndex(c=>c.w&&c.w.gv); if(ci<0) return {err:"no producer with a top wine"};
    infoCh(ci); const a=()=>mapInfo.querySelector("a.wl-ws"), box=mapInfo.querySelector("input[data-wsauct]");
    const r={off:a()&&a().href, box:!!box};
    if(box){ box.click(); await new Promise(r=>setTimeout(r,50)); r.on=a().href; try{ r.ls=localStorage.getItem("atlas-ws-auction"); }catch(e){}
      box.click(); await new Promise(r=>setTimeout(r,50)); r.back=a().href; try{ r.ls2=localStorage.getItem("atlas-ws-auction"); }catch(e){} }
    return r; });
  if(ws.err) put(t.key,'F04',false,ws.err);
  else { const f=[]; if(pr.badWs.length) f.push(`wrong WS settings: ${list(pr.badWs,3)}`); if(!ws.box) f.push('no auction checkbox (input[data-wsauct])');
    else { if(!/\/1\/usa-ca\/-\/ndtpe$/.test(ws.on||'')) f.push('ticking auctions does not switch the link to ndtpe'); if(ws.ls!=='1'||ws.ls2!=='0') f.push('the choice is not saved in localStorage atlas-ws-auction'); if(!/\/ndpe$/.test(ws.back||'')) f.push('unticking does not switch back'); }
    put(t.key,'F04',!f.length,f.join('; ')||`all ${pr.gv} WS links are /1/usa-ca/-/ndpe; the shared auction box switches them`); }

  /* appellation panels: F10 back buttons, F08 grapes and styles */
  const ap=await fr.evaluate(()=>{ const o={n:APPS.length,multi:REG.length>1,noBk:[],noG:[],noS:[],cols:{g:{},s:{}}};
    APPS.forEach((a,ai)=>{ infoApp(ai); const m=mapInfo;
      if(o.multi&&!m.querySelector(":scope > .bk-btn")) o.noBk.push(a.n);
      const g=m.querySelectorAll("[data-gcol]"), s=m.querySelectorAll("[data-wstyle]"); if(!g.length) o.noG.push(a.n); if(!s.length) o.noS.push(a.n);
      const col=e=>{ const c=getComputedStyle(e); return c.backgroundColor+"|"+c.borderColor+"|"+c.color; };
      g.forEach(e=>{ (o.cols.g[e.dataset.gcol]=o.cols.g[e.dataset.gcol]||new Set()).add(col(e)); });
      s.forEach(e=>{ (o.cols.s[e.dataset.wstyle]=o.cols.s[e.dataset.wstyle]||new Set()).add(col(e)); }); });
    const flat=x=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,[...v]])); o.cols={g:flat(o.cols.g),s:flat(o.cols.s)}; return o; });
  if(!ap.multi) put(t.key,'F10',null,'(appellations) single-region page, no wider level to go back to');
  else put(t.key,'F10',!ap.noBk.length,ap.noBk.length?`(appellations) ${ap.noBk.length} of ${ap.n} have no back button: ${list(ap.noBk)}`:`(appellations) all ${ap.n} have a back button`);
  { const f=[]; if(ap.noG.length) f.push(`${ap.noG.length} of ${ap.n} appellations show no grape chips${ap.noG.length<ap.n?': '+list(ap.noG):''}`); if(ap.noS.length) f.push(`${ap.noS.length} of ${ap.n} show no style chips${ap.noS.length<ap.n?': '+list(ap.noS):''}`);
    const same=(o,a,b)=>o[a]&&o[b]&&o[a].some(x=>o[b].includes(x));
    if(same(ap.cols.s,'r','w')||same(ap.cols.s,'r','p')||same(ap.cols.s,'w','p')) f.push('red, white and rosé style chips are not coloured apart');
    if(same(ap.cols.g,'r','w')) f.push('red and white grape chips are not coloured apart');
    put(t.key,'F08',!f.length,f.join('; ')||`all ${ap.n} appellations show colour-coded grapes and styles`); }

  /* F20 producers in several appellations */
  const mu=await fr.evaluate(async()=>{ const many=CH.map((c,i)=>[c,i]).filter(([c])=>(c.apps||[]).filter(x=>x[0]>=0&&x[1]>0).length>1);
    if(!many.length) return {none:true};
    const o={n:many.length,noList:[],noTw:[],stay:null};
    many.forEach(([c,ci])=>{ infoCh(ci); if(!mapInfo.querySelector("li[data-pinapp]")) o.noList.push(c.n); if(!mapInfo.querySelector("dl.tw")) o.noTw.push(c.n); });
    const [c,ci]=many[0], other=c.apps.map(x=>x[0]).find(a=>a>=0&&a!==c.a);
    openApp(other,false); await new Promise(r=>setTimeout(r,300)); pin(ci,false); await new Promise(r=>setTimeout(r,300));
    const sub=mapInfo.querySelector(".sub"), cur=mapInfo.querySelector("li[data-pinapp].cur");
    o.stay={name:c.n,app:APPS[other].n,ok:S.app===other&&!!sub&&sub.textContent.startsWith(APPS[other].n)&&!!cur&&cur.dataset.pinapp.endsWith("~"+other)};
    return o; });
  if(mu.none) put(t.key,'F20',null,'no producer has vines in more than one appellation');
  else { const f=[]; if(mu.noList.length) f.push(`${mu.noList.length} of ${mu.n} multi-appellation producers have no appellation list: ${list(mu.noList)}`);
    if(mu.noTw.length) f.push(`${mu.noTw.length} of ${mu.n} have no top wines by appellation: ${list(mu.noTw)}`);
    if(!mu.stay.ok) f.push(`${mu.stay.name} opened from ${mu.stay.app} does not stay in ${mu.stay.app}`);
    put(t.key,'F20',!f.length,f.join('; ')||`${mu.n} multi-appellation producers list their appellations and top wines; ${mu.stay.name} stays in ${mu.stay.app}`); }
  /* F44 (CW-018): Piedmont draws every official cru (MGA), lists the full count per village, and a cru opens its own panel */
  const cr44=await fr.evaluate(async()=>{ if(typeof MGA==="undefined") return {none:true};
    const o={n:MGA.mga.length,vm:Object.values(MGA.vm).reduce((s,v)=>s+v.length,0),bad:[]}, w=ms=>new Promise(r=>setTimeout(r,ms));
    const unmapped=Object.entries(MGA.vm).flatMap(([k,v])=>v.filter(n=>cruIdx(n,k)<0).map(n=>k+":"+n)); if(unmapped.length) o.bad.push(`village list names with no outline: ${unmapped.slice(0,5).join(", ")}`);
    const k="b-barolo", ai=APPS.findIndex(a=>a.k===k); if(ai<0){ o.bad.push("no Barolo village (b-barolo)"); return o; }
    openApp(ai,false); await w(500);
    const want=MGA.mga.filter(m=>m[1].includes(k)).length, shown=__ck.svgOf().querySelectorAll(".cru.show").length;
    if(shown!==want) o.bad.push(`Barolo village shows ${shown} cru outlines, wants ${want}`);
    const chips=mapInfo.querySelectorAll(".tags.crus b.mg[data-cru]"); if(chips.length!==MGA.vm[k].length) o.bad.push(`Barolo panel lists ${chips.length} crus, wants ${MGA.vm[k].length}`);
    if(!mapInfo.querySelector(".tags.crus b.mg.kn")) o.bad.push("no best-known cru in bold (b.cr44.kn)");
    const chip=[...chips].find(b=>/^Cannubi$/.test(b.textContent))||chips[0];
    if(chip){ const nm=chip.textContent; chip.click(); await w(400); const h=mapInfo.querySelector("h3");
      if(!(h&&h.textContent===nm&&S.cru===+chip.dataset.cru)) o.bad.push(`clicking the ${nm} chip did not open its cru panel`);
      if(!__ck.svgOf().querySelector(`.cru.csel[data-cru="${chip.dataset.cru}"]`)) o.bad.push(`${nm} is not highlighted on the map (.cru.csel)`); }
    const ci=CH.findIndex(c=>c.crus.some(x=>MGA.mga.some(m=>cruKey(m[0])===cruKey(x[0])&&m[1].some(kk=>(c.apps||[]).some(a=>a[0]>=0&&APPS[a[0]]&&APPS[a[0]].k===kk)||APPS[c.a].k===kk))));
    if(ci>=0){ pin(ci,false); await w(400); if(S.cru!==null) o.bad.push("picking a producer did not clear the cru selection");
      if(!__ck.svgOf().querySelector(".cru.pick")) o.bad.push(`picking ${CH[ci].n} highlights none of its crus (.cru.pick)`); o.pick=CH[ci].n; }
    if(typeof goHome==="function") goHome(); return o; });
  if(cr44.none) put(t.key,'F44',null,'no cru (MGA) layer on this page');
  else put(t.key,'F44',!cr44.bad.length&&cr44.n>=241,cr44.bad.join('; ')||(cr44.n<241?`only ${cr44.n} crus drawn, wants 241`:`${cr44.n} crus drawn (${cr44.vm} village listings); Barolo village shows and lists all its crus; a cru chip opens its panel; ${cr44.pick} highlights its crus`));

  /* F14 no selection box; F15 hover names; F16 grey but clickable */
  const off=await frameBox(p,t.key);
  const hv=await fr.evaluate(async()=>{ const ai=APPS.findIndex((a,i)=>CH.some(c=>c.np&&c.a===i)); if(ai<0) return {err:"no appellation with plots"};
    openApp(ai,false); await new Promise(r=>setTimeout(r,900)); __ck.svgOf().scrollIntoView({block:"center"}); await new Promise(r=>setTimeout(r,300));
    const box=!!document.querySelector("#selBox,.selbox");
    const plots=[...__ck.svgOf().querySelectorAll(".chp:not(.off)")].filter(e=>__ck.vis(e)).sort((a,b)=>{ const A=a.getBoundingClientRect(),B=b.getBoundingClientRect(); return B.width*B.height-A.width*A.height; });
    let hp=null, ch=null; for(const e of plots.slice(0,30)){ hp=__ck.hitPoint(e); if(hp){ ch=CH[+e.dataset.ch]; break; } }
    /* an appellation far from the others (Muscadet) may have no neighbour on screen even zoomed out: try a few */
    let dims=[], cp=null, target=null, wideVB=null, ai16=ai, pe=null;
    const cands=APPS.map((a,i)=>i).filter(i=>CH.some(c=>c.np&&c.a===i)).slice(0,8);
    for(const a of cands){ if(a!==ai){ openApp(a,false); await new Promise(r=>setTimeout(r,700)); }
      const d=[...__ck.svgOf().querySelectorAll(".aoc.dim")].filter(e=>+e.dataset.app!==a&&__ck.vis(e)); if(!dims.length){ dims=d; pe=d[0]?getComputedStyle(d[0]).pointerEvents:null; }
      /* a grey region area (.rga) counts too: C020 asked to click "a different region/appellation" */
      const others=d.concat([...__ck.svgOf().querySelectorAll(".rga:not(.cur)")].filter(e=>__ck.vis(e)));
      const findCp=()=>{ for(const e of others){ cp=__ck.hitPoint(e); if(cp){ target=e.dataset.app!==undefined?+e.dataset.app:"reg:"+e.dataset.reg; return; } } };
      findCp();
      for(let z=0;z<3&&!cp&&others.length;z++){ const v=vbCur.slice(); applyVB([v[0]-v[2],v[1]-v[3],v[2]*3,v[3]*3]); await new Promise(r=>setTimeout(r,400)); findCp(); }
      if(cp){ ai16=a; wideVB=vbCur.slice(); dims=d; break; } }
    return {ai,ai16,box,hp,name:ch?ch.n:null,lab:ch?(ch.lab||""):"",dims:dims.length,cp,target,wideVB,pe}; });
  if(hv.err==="no appellation with plots"){ put(t.key,'F15',null,'no producer plots on this page'); put(t.key,'F16',null,'no producer plots on this page'); }
  else if(hv.err){ put(t.key,'F15',false,hv.err); put(t.key,'F16',false,hv.err); }
  else {
    const sb=await fr.evaluate(()=>{ const ci=CH.findIndex(c=>c.np); if(ci>=0) pin(ci,false); return !!document.querySelector("#selBox,.selbox"); });
    put(t.key,'F14',!hv.box&&!sb,(hv.box||sb)?'a box is drawn round the selection (#selBox/.selbox)':'no selection box');
    await fr.evaluate(ai=>{ openApp(ai,false); },hv.ai); await sleep(700);
    if(!hv.hp) put(t.key,'F15',false,'could not find a producer plot to hover');
    else { await p.mouse.move(off.x+hv.hp.x,off.y+hv.hp.y); await sleep(250); await p.mouse.move(off.x+hv.hp.x+1,off.y+hv.hp.y+1); await sleep(300);
      const tip=await fr.evaluate(()=>{ const t=document.querySelector(".maptip"); return t&&!t.hidden?t.textContent:""; });
      const short=s=>s.replace(/^(Château|Domaine|Clos)\s+/i,'').split(/[ ,]/)[0].toLowerCase();
      put(t.key,'F15',!!tip&&tip.toLowerCase().includes(short(hv.name)),tip?`hovering ${hv.name}'s plot shows "${tip.slice(0,60)}"`:`hovering ${hv.name}'s plot shows no tooltip`); }
    if(!hv.dims) put(t.key,'F16',false,'other appellations are not greyed out (.aoc.dim) inside an appellation');
    else if(!hv.cp) put(t.key,'F16',false,`other appellations are grey but none can be clicked (pointer-events ${hv.pe})`);
    else { await fr.evaluate(([ai,v])=>{ openApp(ai,false); applyVB(v); vbCur=v; },[hv.ai16,hv.wideVB]); await sleep(500); await p.mouse.click(off.x+hv.cp.x,off.y+hv.cp.y); await sleep(700); const now=await fr.evaluate(()=>[S.app,S.reg]);
      const ok=typeof hv.target==="number"?now[0]===hv.target:(now[0]!==hv.ai16&&("reg:"+now[1])===hv.target);
      put(t.key,'F16',ok,ok?`${hv.dims} grey appellations; clicking a grey ${typeof hv.target==="number"?"appellation":"region"} opened it`:`clicking a grey area did not open it (now ${now}, wanted ${hv.target})`); }
  }
}

/* ---------- Burgundy / Chablis ---------- */
async function checkBurgundy(t,p,fr){
  const r=await fr.evaluate(async()=>{ const o={};
    const row=[...document.querySelectorAll("main [data-dom], .cards [data-dom], [data-dom]")].find(e=>!e.closest("#drawer")&&!e.closest(".mapinfo")&&__ck.vis(e));
    if(row){ row.click(); await new Promise(r=>setTimeout(r,400)); const d=document.getElementById("drawer"); o.dwOpen=d&&d.classList.contains("open"); o.dwName=row.dataset.dom;
      const body=document.getElementById("dwBody"); o.dwBk=!!body.querySelector(".bk-btn");
      try{ localStorage.setItem("atlas-ws-auction","0"); }catch(e){} if(typeof setWsAuction==="function") setWsAuction(false);
      const a=body.querySelector("a.wl-ws"); o.ws=a&&a.href; const box=body.querySelector("input[data-wsauct]")||document.querySelector("input[data-wsauct]"); o.box=!!box;
      if(box&&a){ box.click(); await new Promise(r=>setTimeout(r,50)); o.wsOn=body.querySelector("a.wl-ws").href; try{ o.ls=localStorage.getItem("atlas-ws-auction"); }catch(e){} box.click(); await new Promise(r=>setTimeout(r,50)); o.wsOff=body.querySelector("a.wl-ws").href; }
      if(typeof closeDom==="function") closeDom(); }
    else o.noRow=true;
    /* a pinned climat: back button and slope profile */
    const idx=(typeof XIDX!=="undefined"?null:null);
    const d=(typeof DATA!=="undefined")?DATA.find(x=>x.c&&x.c.length):null;
    o.copy=/copy link/i.test(document.body.innerText);
    o.op=typeof window.__openPlace==="function";
    return o; });
  put(t.key,'F01',!r.noRow&&r.dwOpen,r.noRow?'no producer rows ([data-dom]) found':r.dwOpen?`"${r.dwName}" opened the domaine drawer`:`"${r.dwName}" did not open the drawer`);
  { const f=[]; if(!r.ws) f.push('no Wine-Searcher link in the domaine drawer'); else if(!/\/1\/usa-ca\/-\/ndpe$/.test(r.ws)) f.push('WS link is '+r.ws.split('/find/')[1]);
    if(!r.box) f.push('no auction checkbox'); else if(r.ws&&(!/ndtpe$/.test(r.wsOn||'')||r.ls!=='1'||!/ndpe$/.test(r.wsOff||''))) f.push('auction box does not switch the links or is not saved');
    put(t.key,'F04',!f.length,f.join('; ')||'WS links /1/usa-ca/-/ndpe; auction box switches them and is shared'); }
  put(t.key,'F13',!r.copy,r.copy?'"Copy link" is on the page':'no "Copy link"');
  /* climat pinned through a deep link */
  const idx=JSON.parse(fs.readFileSync(path.join(SRC,'build',`idx_${t.key}.json`),'utf8')).filter(x=>x[0]==='c').slice(0,6);
  const c=await fr.evaluate(async L=>{ const o={tried:0,bk:0,prof:0,pinned:0,names:[]};
    for(const [k,s,n] of L){ o.tried++; window.__openPlace(k,s,n); await new Promise(r=>setTimeout(r,900));
      if(typeof pinned!=="undefined"&&pinned!==null) o.pinned++;
      const m=document.getElementById("mapInfo")||document.querySelector(".mapinfo"); if(!m) continue;
      if(m.querySelector(".bk-btn")) o.bk++; else o.names.push(n);
      if([...m.querySelectorAll(".tp-y")].some(e=>/\d\s?m\b/.test(e.textContent))) o.prof++; }
    return o; },idx);
  put(t.key,'F10',c.bk===c.tried&&r.dwBk,`${c.bk} of ${c.tried} pinned climats have a back button${c.names.length?' (missing: '+c.names.slice(0,3).join(', ')+')':''}; domaine drawer ${r.dwBk?'has':'has no'} back button`);
  put(t.key,'F17',c.prof>0,c.prof?`${c.prof} of ${c.tried} climat panels show a profile with a metres scale`:'no climat panel shows a slope profile with metres');
  put(t.key,'F18',r.op&&c.pinned>0,r.op?`__openPlace pinned ${c.pinned} of ${c.tried} climats`:'no __openPlace');
  /* F20: domaines listed in several appellations */
  const ma=await fr.evaluate(async()=>{ if(typeof domIndex==="undefined") return {err:"no domIndex"};
    const names=Object.keys(domIndex).filter(n=>new Set(domIndex[n].map(d=>d.s)).size>1).slice(0,8); const o={n:names.length,bad:[]};
    for(const n of names){ openDom(n,null); await new Promise(r=>setTimeout(r,120)); const b=document.getElementById("dwBody");
      const v=b.querySelectorAll(".dw-vills button"); if(v.length<2||!b.querySelector("dl.tw")) o.bad.push(n); }
    if(typeof closeDom==="function") closeDom(); return o; });
  if(ma.err) put(t.key,'F20',false,ma.err);
  else if(!ma.n) put(t.key,'F20',null,'no domaine is listed in more than one appellation');
  else put(t.key,'F20',!ma.bad.length,ma.bad.length?`${ma.bad.length} of ${ma.n} multi-appellation domaines lack the appellation list (.dw-vills buttons) or top wines (dl.tw): ${ma.bad.slice(0,4).join(', ')}`:`${ma.n} multi-appellation domaines list their appellations and top wines`);
}

/* ---------- Old World ---------- */
async function checkOverview(t,p,fr){
  const r=await fr.evaluate(async()=>{ const o={}, R=window.FRR, select=k=>__ck.sel(k);
    const b=document.getElementById("borders"); o.border=!!(b&&(b.getAttribute("d")||"").length>500&&getComputedStyle(b).stroke!=="none"&&parseFloat(getComputedStyle(b).strokeWidth)>0);
    o.links={}; Object.keys(R).forEach(k=>{ if(R[k].tab) (o.links[R[k].tab]=o.links[R[k].tab]||[]).push(k); });
    o.go={}; for(const tab of Object.keys(o.links)){ const k=o.links[tab][0]; select(k); await new Promise(r=>setTimeout(r,60)); o.go[tab]=!!document.getElementById("go"); }
    o.chipBad=[]; o.nG=0; o.leg=true;
    for(const k of Object.keys(R)){ select(k); const f=R[k]; const chips=[...document.querySelectorAll(".tags b")].filter(e=>/\bg[wrb]\b/.test(e.className)); o.nG+=chips.length;
      if((f.grapes||[]).length&&chips.length<f.grapes.length) o.chipBad.push(f.name); }
    o.leg=!!document.body.innerHTML.match(/gleg|class="leg/); select(null);
    o.op=typeof window.__openPlace==="function"||/place=/.test(document.documentElement.innerHTML);
    return o; });
  /* F21: region list as a left pane, collapsible by country */
  const nv=await fr.evaluate(async()=>{ const o={}, nav=document.getElementById("rnav"), map=document.getElementById("wrap")||document.querySelector("svg").parentElement;
    if(!nav) return {err:'no left region pane (#rnav)'};
    const a=nav.getBoundingClientRect(), b=map.getBoundingClientRect(); o.left=a.width>0&&a.right<=b.left+2;
    o.secs=[...nav.querySelectorAll(".cty-h")].map(h=>h.dataset.c); o.fold=[];
    for(const h of nav.querySelectorAll(".cty-h")){ const ul=document.getElementById(h.getAttribute("aria-controls")), was=h.getAttribute("aria-expanded")==="true";
      if(!was) h.click(); await new Promise(r=>setTimeout(r,30)); const shown=ul.offsetHeight>0; h.click(); await new Promise(r=>setTimeout(r,30)); const hid=ul.offsetHeight===0;
      if(was) h.click(); if(!(shown&&hid)) o.fold.push(h.dataset.c); }
    const have=new Set([...nav.querySelectorAll("[data-k]")].map(e=>e.dataset.k)); o.miss=Object.keys(window.FRR).filter(k=>!have.has(k)); __ck.sel(null); return o; });
  if(nv.err) put(t.key,'F21',false,nv.err);
  else { const f=[]; if(!nv.left) f.push('the region pane is not on the left of the map'); ['fr','es','it'].forEach(c=>{ if(!nv.secs.includes(c)) f.push('no '+c+' section'); });
    if(nv.fold.length) f.push('sections that do not fold: '+nv.fold.join(', ')); if(nv.miss.length) f.push(`${nv.miss.length} regions missing from the pane: ${nv.miss.slice(0,4).join(', ')}`);
    put(t.key,'F21',!f.length,f.join('; ')||`left pane with ${nv.secs.length} collapsible country sections listing every region`); }
  /* F22: the Regions button opens the pane with a real click (desktop and phone widths), the hide button closes it */
  { const vs=p.viewportSize(), bad=[];
    const st=()=>fr.evaluate(()=>{ const n=document.getElementById("rnav"), w=document.getElementById("wrap"); if(!n) return null; const a=n.getBoundingClientRect();
      return {closed:document.getElementById("body").classList.contains("nv-closed"), shown:a.right>4&&a.width>100}; });
    for(const [w,h,name] of [[1400,900,'desktop'],[760,900,'phone width']]){
      await p.setViewportSize({width:w,height:h}); await p.waitForTimeout(250);
      let s0=await st(); if(!s0){ bad.push('no #rnav'); break; }
      if(!s0.closed){ await fr.locator('#nvx').click({timeout:3000}).catch(()=>bad.push(name+': hide button not clickable')); await p.waitForTimeout(350); s0=await st(); if(!s0.closed) bad.push(name+': hide button does not close the pane'); }
      await fr.locator('#nvopen').click({timeout:3000}).catch(()=>bad.push(name+': Regions button not clickable')); await p.waitForTimeout(350);
      const s1=await st(); if(s1.closed||!s1.shown) bad.push(name+': Regions button does not open the pane');
      if(w<820&&!s1.closed){ await fr.locator('#nvx').click({timeout:3000}).catch(()=>{}); await p.waitForTimeout(300); } }
    await p.setViewportSize(vs); await p.waitForTimeout(250);
    put(t.key,'F22',!bad.length,bad.join('; ')||'Regions button opens the pane and the hide button closes it, at desktop and phone widths'); }
  /* F29 (CC-014, CC-041): the fixed top tabs; every other tab is reached from the pane's "own tab" group */
  { const bad=[], want=['oldworld','california','cellar','wines'], base=want.join(',');
    if(JSON.stringify(NAV)!==JSON.stringify(want)) bad.push('top bar is ['+NAV.join(', ')+'], want ['+want.join(', ')+']');
    const q=await fr.evaluate(()=>{ const R=window.FRR, L=document.getElementById("rlist"); if(!L) return {err:'no #rlist'};
      const kids=[...L.children], o={groups:kids.filter(e=>e.classList.contains("grp-h")).map(e=>e.dataset.g), bad:[]};
      let g=null; kids.forEach(e=>{ if(e.classList.contains("grp-h")) g=e.dataset.g; else if(e.classList.contains("cty-sec")){ if(e.dataset.g!==g) o.bad.push('section '+e.dataset.c+' sits under the wrong group');
        e.querySelectorAll(".chip[data-k]").forEach(c=>{ const k=c.dataset.k, tb=c.parentElement.querySelector(".tb[data-open]");
          if(g==="tab"&&!tb) o.bad.push(R[k].name+' has no TAB button'); if(g==="map"&&tb) o.bad.push(R[k].name+' is map-only but has a TAB button'); }); } });
      o.tabbed=[...L.querySelectorAll('.cty-sec[data-g="tab"] .tb[data-open]')].map(b=>({k:b.dataset.open,tab:R[b.dataset.open].tab}));
      return o; });
    if(q.err) bad.push(q.err);
    else { if(q.groups.join()!=='tab,map') bad.push('groups are ['+q.groups.join(', ')+'], want own-tab first, then map-only');
      bad.push(...q.bad);
      const reach=new Set(q.tabbed.map(x=>x.tab)); Object.keys(PAGES).filter(k=>!want.includes(k)).forEach(k=>{ if(!reach.has(k)) bad.push('tab '+k+' is not reachable from the Old World pane'); });
      /* the name selects the region here; the TAB button opens the tab */
      const one=q.tabbed[0];
      /* F21/F22 above may leave the pane hidden or a section folded: show them first */
      await fr.evaluate(()=>{ const b=document.getElementById("body"); if(b.classList.contains("nv-closed")) document.getElementById("nvopen").click();
        document.querySelectorAll('#rlist .cty-h[data-g="tab"][aria-expanded="false"]').forEach(h=>h.click()); }); await p.waitForTimeout(500);
      if(one){ await fr.locator('#rlist .cty-sec[data-g="tab"] .chip[data-k="'+one.k+'"]').click({timeout:3000}).catch(()=>bad.push('name not clickable'));
        await p.waitForTimeout(500);
        const s1=await fr.evaluate(k=>({pane:document.getElementById("pane").classList.contains("open"),h:(document.querySelector("#pane h2")||{}).textContent,want:window.FRR[k].name}),one.k);
        if(!s1.pane||s1.h!==s1.want) bad.push('clicking the name '+s1.want+' does not open its overview pane');
        if(!/tab=oldworld/.test(await p.evaluate(()=>location.hash))) bad.push('clicking a name left the Old World tab');
        if(t.inShell){ await fr.locator('#rlist .tb[data-open="'+one.k+'"]').click({timeout:3000}).catch(()=>bad.push('TAB button not clickable'));
          await p.waitForTimeout(1500);
          const s2=await p.evaluate(tab=>{ const f=document.getElementById("f-"+tab), sel=document.querySelector('nav [aria-selected="true"]');
            return {hash:location.hash, shown:!!f&&!f.hidden, sel:sel&&sel.dataset.tab, x:!!document.querySelector('nav [data-close="'+tab+'"]'),
              order:[...document.querySelectorAll("nav button[data-tab]")].map(b=>b.dataset.tab).join(","), topX:["oldworld","california","cellar","wines"].filter(t=>document.querySelector('nav [data-close="'+t+'"]')) }; },one.tab);
          if(!new RegExp('tab='+one.tab+'\\b').test(s2.hash)||!s2.shown) bad.push('TAB button for '+one.k+' does not open the '+one.tab+' tab');
          else { if(s2.sel!==one.tab) bad.push('the opened '+one.tab+' tab is not added to the top bar as the selected tab');
            if(!s2.x) bad.push('the opened '+one.tab+' tab has no close button'); }
          if(s2.topX.length) bad.push('the base tabs can be closed: '+s2.topX.join(', '));
          if(s2.order!=='oldworld,california,'+one.tab+',cellar,wines') bad.push('top bar order is ['+s2.order+'], want the opened tab just before My Cellar');
          /* CC-018: closing it goes back to Old World with only the fixed tabs */
          if(s2.x){ await p.locator('nav [data-close="'+one.tab+'"]').click({timeout:3000}).catch(()=>bad.push('close button not clickable')); await p.waitForTimeout(500);
            const s3=await p.evaluate(()=>({nav:[...document.querySelectorAll("nav button[data-tab]")].map(b=>b.dataset.tab).join(","), hash:location.hash}));
            if(s3.nav!==base||!/tab=oldworld/.test(s3.hash)) bad.push('closing the tab leaves ['+s3.nav+'] at '+s3.hash+', want the fixed tabs on Old World'); }
          /* a fresh load starts with only the fixed tabs, even after a region tab was the last one open */
          await p.evaluate(()=>{ try{ localStorage.setItem("wine-atlas-tab","california"); }catch(e){} });
          { const q2=await p.context().newPage(); await q2.goto('http://atlas.local/index.html',{waitUntil:'load'}); await q2.waitForTimeout(800);
            const n2=await q2.evaluate(()=>[...document.querySelectorAll("nav button[data-tab]")].map(b=>b.dataset.tab).join(","));
            if(n2!==base) bad.push('a fresh load starts with ['+n2+'], want only the fixed tabs'); await q2.close(); }
          await p.evaluate(()=>document.getElementById("t-oldworld").click()); await p.waitForTimeout(400); } } }
    put(t.key,'F29',!bad.length,bad.slice(0,6).join('; ')||`top bar ${NAV.join(', ')}; pane groups own-tab (${q.tabbed.length} regions, every other tab reachable) then map-only; name opens the overview, TAB opens the tab as a closable top tab, close returns to the fixed tabs, a fresh load has only those`); }
  put(t.key,'F11',r.border,r.border?'national borders drawn (#borders)':'no national border line (#borders) drawn');
  const tabsHere=Object.keys(PAGES).filter(k=>!['oldworld','wines','cellar','california'].includes(k));   /* list tabs are not regions, and California is not in the Old World (F52) */
  const notLinked=tabsHere.filter(k=>!r.links[k]), dead=Object.keys(r.links).filter(k=>!PAGES[k]);
  const noBtn=Object.keys(r.links).filter(k=>PAGES[k]&&!r.go[k]);
  const f=[]; if(notLinked.length) f.push(`tabs with no Old World link: ${notLinked.join(', ')}`); if(noBtn.length) f.push(`no "Open the tab" button for: ${noBtn.join(', ')}`);
  put(t.key,'F12',!f.length,(f.join('; ')||`all ${tabsHere.length} region tabs linked`)+(dead.length?` (links waiting for tabs not built yet: ${dead.join(', ')})`:''));
  /* F52 (CC-041): California has a tab of its own in the top bar and the Old World map stays as it was: the same three
     countries, nothing American on it, and a line that says where the California bottles went (F49 counts the markers) */
  { const bad=[]; if(!PAGES.california||!NAV.includes('california')) bad.push('California has no button in the top bar');
    const q=await fr.evaluate(()=>{ const R=window.FRR||{}; return {n:Object.keys(R).length, cty:[...new Set([...document.querySelectorAll('#rlist .cty-sec')].map(e=>e.dataset.c))].sort().join(','), us:Object.keys(R).filter(k=>/californ|napa|sonoma|\bUSA?\b/i.test(k+' '+R[k].name+' '+(R[k].tab||'')))}; });
    if(q.n!==53) bad.push(`the Old World map has ${q.n} regions, want the 53 it had before California`);
    if(q.us.length) bad.push('on the Old World map: '+q.us.join(', '));
    if(t.inShell&&PAGES.california){ const vp=p.viewportSize(); for(const w of [1400,390,320]){ await p.setViewportSize({width:w,height:844}); await p.waitForTimeout(150);
        const m=await p.evaluate(()=>{ const n=document.querySelector('nav'), b=document.getElementById('t-california'); if(!b) return null; b.scrollIntoView({inline:'nearest',block:'nearest'}); const r=b.getBoundingClientRect(), q=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2); return {hit:q===b||b.contains(q), page:document.documentElement.scrollWidth>innerWidth+1}; });
        if(!m||!m.hit) bad.push('the California button cannot be reached at '+w+' px'); if(m&&m.page) bad.push('the top bar makes the page scroll sideways at '+w+' px'); }
      await p.setViewportSize(vp); await p.waitForTimeout(200); }
    put(t.key,'F52',!bad.length,bad.join('; ')||`California has its own top-bar button at every width; the Old World map keeps its ${q.n} regions in ${q.cty}, none of them in California`); }
  put(t.key,'F07',!r.chipBad.length&&r.nG>0&&r.leg,r.chipBad.length?`uncoloured grape chips in ${r.chipBad.slice(0,5).join(', ')}`:`${r.nG} grape chips coloured white/red/both${r.leg?' with a legend':' but no legend'}`);
}

/* F48 (CC-036): picking and moving on the map, with a real mouse where it matters. The scroll test sends
   its own wheel events inside the page, so their timing does not depend on how busy the machine is. */
async function checkNav(t,p,fr,fam){
  const bad=[], note=[], off=await frameBox(p,t.key), W=ms=>sleep(ms);
  await fr.evaluate(fam=>{ const s=__ck.svgOf(); s.scrollIntoView({block:"center"});
    window.__nv={ s,
      vb:()=>s.getAttribute("viewBox").split(/[ ,]+/).map(Number),
      home:()=>{ if(fam==="region") goHome(); else if(fam==="burgundy") resetMap(); else { document.getElementById("px").click(); document.getElementById("zhome").click(); } },
      state:()=>fam==="region"?[S.reg,S.app,S.sel].join("/"):fam==="burgundy"?[mapView,vilPin,pinned,plotPin].join("/"):((s.querySelector(".rg.sel")||{dataset:{}}).dataset.k||""),
      sel:fam==="region"?".rga,.aoc,.chp,[data-vs],.cru,.la,.lr":fam==="burgundy"?"[data-ri],[data-pi],[data-vi],.rlab":"[data-k]",
      areas:()=>[...s.querySelectorAll(fam==="region"?(S.reg===null?".rga":".aoc:not(.dim):not(.on)"):fam==="burgundy"?".extent":".rg")].filter(e=>__ck.vis(e)),
      /* the topmost element inside the visible part of the map */
      top(x,y){ const h=document.elementFromPoint(x,y); return h&&s.contains(h)?h:null; },
      bare(x,y,r){ for(let q=0;q<=r;q+=3) for(let i=0;i<16;i++){ const h=this.top(x+Math.cos(i*Math.PI/8)*q,y+Math.sin(i*Math.PI/8)*q); if(!h||h.closest(this.sel)) return false; } return true; } }; },fam);
  await W(400);
  const vb=()=>fr.evaluate(()=>__nv.vb()), st=()=>fr.evaluate(()=>__nv.state()), home=async()=>{ await fr.evaluate(()=>__nv.home()); await rest(); };
  /* until the view has been still for a quarter of a second, however slow the machine */
  const rest=async()=>{ await W(450); let a=await vb(), n=0; for(let i=0;i<40&&n<3;i++){ await W(90); const b=await vb(); n=b.every((q,k)=>q===a[k])?n+1:0; a=b; } };
  const at=(x,y)=>p.mouse.move(off.x+x,off.y+y);
  const same=(a,b)=>a.every((q,i)=>Math.abs(q-b[i])<=Math.max(a[2],a[3])*.004);
  await home();
  const h0=await vb();

  /* the largest area on show, by a point on it */
  const spot=()=>fr.evaluate(()=>{ const L=__nv.areas().map(e=>({e,r:e.getBoundingClientRect()})).sort((a,b)=>b.r.width*b.r.height-a.r.width*a.r.height);
    for(const {e} of L.slice(0,12)){ const q=__ck.hitPoint(e); if(q) return q; } return null; });
  const q=await spot();
  if(!q){ put(t.key,'F48',false,'no area to click on the opening view'); return; }

  /* 1 a wobbly click picks */
  const s0=await st();
  await at(q.x-2,q.y); await at(q.x,q.y); await p.mouse.down(); await at(q.x+3,q.y+1); await at(q.x+3,q.y+3); await p.mouse.up(); await rest();
  const s1=await st(), v1=await vb();
  if(s1===s0) bad.push('a click that wobbled 4 px picked nothing');

  /* 2 a double click ends where a single click does */
  await home(); await at(q.x,q.y); await p.mouse.dblclick(off.x+q.x,off.y+q.y); await rest();
  const s2=await st(), v2=await vb();
  if(s2!==s1||(fam!=='overview'&&!same(v1,v2))) bad.push(`a double click went somewhere else than a click (${s1} / ${s2})`);

  /* 3 the tail of a trackpad scroll, still arriving after the click, leaves the flight alone */
  await home(); await W(300);
  await fr.evaluate(async([x,y])=>{ const s=__nv.s, tk=()=>new Promise(r=>setTimeout(r,16)), T=document.elementFromPoint(x,y), o={bubbles:true,cancelable:true,composed:true,clientX:x,clientY:y};
    const wh=d=>T.dispatchEvent(new WheelEvent("wheel",{...o,deltaY:d,deltaMode:0}));
    /* a scroll that hardly moves the map, then a click while it dies away, then its tail */
    for(const d of [2,-2,3,-3]){ wh(d); await tk(); }
    const pe=(n,b)=>T.dispatchEvent(new PointerEvent(n,{...o,pointerId:91,pointerType:"mouse",button:0,buttons:b,isPrimary:true}));
    pe("pointerdown",1); wh(-3); pe("pointerup",0);
    for(let d=9;d>.4;d*=.93){ wh(-d); await tk(); } },[q.x,q.y]);
  await rest();
  const s3=await st(), v3=await vb();
  if(s3!==s1) bad.push(`a click while a scroll died away picked ${s3||'nothing'}, not ${s1}`);
  else if(!same(fam==='overview'?h0:v1,v3)) bad.push('the tail of a scroll moved the map after a click');

  /* 4 one wheel event cannot jump the map, and the point under the mouse stays put */
  await home(); const v4=await vb();
  await at(q.x,q.y); await W(500); await p.mouse.wheel(0,-1500); await rest();
  const v5=await vb(), z=v4[2]/v5[2];
  if(!(z>1.02&&z<1.4)) bad.push(`one wheel event zoomed ${z.toFixed(2)}x (want 1.02 to 1.4)`);

  /* 5 a drag moves the map as far as the mouse, with no jump at the start */
  await fr.evaluate(()=>{ const b=document.getElementById("zin"); b.click(); }); await rest();
  const d0=await vb(), px=await fr.evaluate(()=>{ const r=__nv.s.getBoundingClientRect(), v=__nv.vb(); return Math.max(v[2]/r.width,v[3]/r.height); });
  await at(q.x,q.y); await p.mouse.down(); await at(q.x+4,q.y); await W(60); const d1=await vb();
  await at(q.x+8,q.y); await W(60); const d2=await vb();
  for(let i=1;i<=6;i++){ await at(q.x+8+i*10,q.y); await W(20); } await W(120); const d3=await vb(); await p.mouse.up(); await W(300);
  if(Math.abs(d1[0]-d0[0])>px*.6) bad.push('the map moved under a 4 px press');
  if(Math.abs(d2[0]-d0[0])>px*3) bad.push(`the map jumped ${(Math.abs(d2[0]-d0[0])/px).toFixed(1)} px when the drag began`);
  const went=(d0[0]-d3[0])/px; if(Math.abs(went-60)>4) bad.push(`a 60 px drag moved the map ${went.toFixed(0)} px`);

  /* 6 a click on bare ground leaves the camera where it is */
  await home(); await fr.evaluate(()=>document.getElementById("zin").click()); await rest();
  const g=await fr.evaluate(()=>{ const r=__nv.s.getBoundingClientRect(); for(let y=Math.max(r.top,0)+12;y<Math.min(r.bottom,innerHeight)-12;y+=14) for(let x=r.left+12;x<r.right-60;x+=14) if(__nv.bare(x,y,18)) return {x,y}; return null; });
  if(!g) note.push('no bare ground on show to click');
  else { const a=await vb(); await at(g.x,g.y); await p.mouse.down(); await p.mouse.up(); await rest(); if(!same(a,await vb())) bad.push('a click on bare ground moved the camera'); }

  /* 7 a near miss: a bare point 5 px from an area */
  await home();
  const n=await fr.evaluate(()=>{ const r=__nv.s.getBoundingClientRect(), y0=Math.max(r.top,0)+8, y1=Math.min(r.bottom,innerHeight)-8;
    for(let y=y0;y<y1;y+=5) for(let x=r.left+8;x<r.right-60;x+=5) if(__nv.bare(x,y,3)){ const hit=[0,1,2,3,4,5,6,7].some(i=>{ const h=__nv.top(x+Math.cos(i*Math.PI/4)*5,y+Math.sin(i*Math.PI/4)*5); return h&&h.closest(__nv.sel)&&!h.closest("text"); }); if(hit) return {x,y}; } return null; });
  if(!n) note.push('no gap beside an area to try'); else { const b=await st(); await at(n.x,n.y); await p.mouse.down(); await p.mouse.up(); await rest(); if(await st()===b) bad.push('a click 5 px beside an area picked nothing'); }

  /* 8 the way out */
  const btn=await fr.evaluate(()=>["zin","zout",document.getElementById("zall")?"zall":"zhome"].filter(i=>!document.getElementById(i)));
  if(btn.length) bad.push('missing map buttons: '+btn.join(', '));
  await fr.evaluate(()=>(document.getElementById("zall")||document.getElementById("zhome")).click()); await rest();
  if(!same(h0,await vb())) bad.push('the All button does not go back to the opening view');

  /* 9 Burgundy and Chablis: on the opening view villages answer, hover says which, and a click opens that one */
  if(fam==='burgundy'){
    await home();
    const L=await fr.evaluate(()=>{ const M=svgMap.getBoundingClientRect(), v=vbCur, k=Math.min(M.width/v[2],M.height/v[3]), hd=document.querySelector(".controls")?document.querySelector(".controls").getBoundingClientRect().bottom:0;
      /* a climat of each village, the biggest: what used to answer in the village's place */
      const best={}; RF.forEach((f,i)=>{ const g=svgMap.querySelector('g.cellg[data-ri="'+i+'"]'); if(!g) return; const r=g.getBoundingClientRect(), a=r.width*r.height, s=Math.sqrt(a); if(s>=16) return; if(!best[f.v]||a>best[f.v].a) best[f.v]={a,g}; });
      return Object.entries(best).map(([v,o])=>{ const q=__ck.hitPoint(o.g); const r=o.g.getBoundingClientRect(); return {v:+v,n:mapSites[v].n,x:q?q.x:r.left+r.width/2,y:q?q.y:r.top+r.height/2}; }).filter(q=>q.y>hd+4&&q.y<innerHeight-8&&svgMap.contains(document.elementFromPoint(q.x,q.y))); });
    let ok=0; const miss=[];
    for(const o of L){ await fr.evaluate(()=>{ resetMap(); setVB(HOME.slice(),false); }); await W(40);
      await at(o.x-4,o.y); await at(o.x,o.y); await W(90);
      const tip=await fr.evaluate(()=>{ const m=document.querySelector(".maptip"); return m&&!m.hidden&&m.querySelector("b")?m.querySelector("b").textContent:""; });
      await p.mouse.down(); await p.mouse.up(); await W(300); for(let i=0;i<12;i++){ if(await fr.evaluate(()=>mapView!==null&&vbCur[2]<HOME[2]*.7)) break; await W(90); }
      const r=await fr.evaluate(()=>[mapView,vilPin,vbCur[2]<HOME[2]*.7,mapView===null?"":mapSites[mapView].n.replace(" & Flagey-Échezeaux","")]);
      if(r[1]&&r[2]&&r[3]===tip) ok++; else miss.push(`${o.n} (hover "${tip}", opened "${r[3]}")`); }
    if(miss.length) bad.push(`${miss.length} of ${L.length} villages do not open as hovered: ${miss.slice(0,4).join('; ')}`); else note.push(`${ok} of ${L.length} villages on show open with one click on the opening view`);
    await home(); }
  await p.mouse.move(2,2); await fr.evaluate(()=>{ __nv.home(); }); await W(600);
  put(t.key,'F48',!bad.length,bad.join('; ')||'steady: wobbly, near-miss and double clicks pick once, scroll tail ignored, wheel and drag do not jump, bare ground leaves the camera'+(note.length?' ('+note.join('; ')+')':''));
}

/* ---------- tab loading in the shell (F45, CC-032) ---------- */
/* The owner (17 Dec): the Burgundy tab, opened from the Old World map on claude.ai, now and then stayed blank or
   went back to the Old World map. Each way it can go wrong is staged here: the tab's file comes back as the tab bar
   page once, a tab's file comes back empty, and the viewer hands back an old #hash. */
async function checkTabLoad(browser,t){
  if(!PAGES.burgundy||!PAGES.chablis){ put(t.key,'F45',null,'needs the Burgundy and Chablis tabs'); return; }
  const ctx=await browser.newContext({viewport:{width:1300,height:850}}); await serve(ctx,ATLAS,Object.keys(PAGES));
  const bad=[]; let wrongOnce=true, chablisEmpty=true;
  /* CC-033: the real Burgundy page also asks for an image that never arrives, so its "load" event never fires
     (on claude.ai the panel stayed on "Loading Burgundy…" over a page that was already there) */
  await ctx.route('**/__never__.png',()=>{});
  await ctx.route('**/burgundy.html',r=>{ if(!wrongOnce){ const b=fs.readFileSync(path.join(ATLAS,'burgundy.html'),'utf8'), i=b.lastIndexOf('</body>');
      return r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:i>0?b.slice(0,i)+'<img src="__never__.png" alt="" width="1" height="1">'+b.slice(i):b}); }
    wrongOnce=false;
    r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:fs.readFileSync(path.join(ATLAS,'index.html'))}); });
  await ctx.route('**/chablis.html',r=>chablisEmpty?r.fulfill({status:502,contentType:'text/html',body:''}):r.fallback());
  /* CC-033: the owner's iPhone showed the Old World page inside the Burgundy tab (Safari putting a restored page
     into the wrong unnamed frame). Staged below as the new Jura frame being pointed at oldworld.html */

  const p=await ctx.newPage();
  const st=()=>p.evaluate(()=>{ const l=document.getElementById('loading'), sel=document.querySelector('nav [aria-selected="true"]');
    const fr=k=>{ const f=document.getElementById('f-'+k); if(!f) return null; let nested=null; try{ nested=!!f.contentDocument.querySelector('nav [data-tab="oldworld"]'); }catch(e){}
      return {loaded:!!f.dataset.loaded, hidden:f.hidden, nested}; };
    return {hash:location.hash, cur:sel&&sel.dataset.tab, load:l&&!l.hidden?l.textContent:'', retry:!!document.querySelector('#loading [data-retry]'), burgundy:fr('burgundy'), chablis:fr('chablis')}; });
  const until=async(fn,ms)=>{ for(let i=0;i<ms/150;i++){ const s=await st(); if(fn(s)) return s; await sleep(150); } return st(); };
  try{
    await p.goto('http://atlas.local/index.html#tab=oldworld',{waitUntil:'load'});
    let ow=null; for(let i=0;i<60&&!ow;i++){ ow=p.frames().find(f=>/\/oldworld\.html/.test(f.url())); if(!ow) await sleep(150); }
    await ow.waitForLoadState('load'); await sleep(600);
    /* pick Burgundy on the map (the shell writes #tab=oldworld&place=rg~burgundy~…), then open its tab */
    await ow.evaluate(()=>document.querySelector('.chip[data-k="burgundy"]').click()); await sleep(300);
    const owHash=await p.evaluate(()=>location.hash);
    await ow.evaluate(()=>document.querySelector('.tb[data-open="burgundy"]').click());
    const s0=await st();
    if(!/Loading Burgundy/.test(s0.load)) bad.push(`no "Loading Burgundy…" while the tab loads (got "${s0.load}")`);
    const t1=Date.now(), s1=await until(s=>s.burgundy&&s.burgundy.loaded,30000);
    if(s1.burgundy&&s1.burgundy.loaded&&Date.now()-t1>12000) bad.push(`the loading panel took ${Math.round((Date.now()-t1)/1000)} s to clear (it should clear once the page is read in, not wait for every image)`);
    if(!s1.burgundy||!s1.burgundy.loaded) bad.push('Burgundy never loaded after its file first came back as the tab bar page');
    else if(s1.burgundy.nested) bad.push('the Burgundy tab shows the tab bar and Old World map inside itself');
    if(s1.cur!=='burgundy') bad.push(`front tab is ${s1.cur}, want burgundy`);
    if(s1.load) bad.push(`loading panel still showing: "${s1.load}"`);
    /* the viewer hands back the hash written while Burgundy was picked on the map: stay on Burgundy */
    if(/place=rg~burgundy/.test(owHash)){ await p.evaluate(h=>{ location.hash=h; },owHash); await sleep(500);
      const s2=await st(); if(s2.cur!=='burgundy'||!/^#tab=burgundy/.test(s2.hash)) bad.push(`an echo of ${owHash} switched to ${s2.cur} (${s2.hash})`); }
    else bad.push(`picking Burgundy on the map did not write place=rg~burgundy (${owHash})`);
    /* a tab whose file comes back empty says so and offers Try again, which then loads it */
    await p.evaluate(()=>window.__showTab('chablis'));
    const s3=await until(s=>s.retry,8000);
    if(!s3.retry||!/did not load/.test(s3.load)) bad.push(`an empty Chablis page shows "${s3.load}" with${s3.retry?'':' no'} Try again button`);
    else { chablisEmpty=false; await p.click('#loading [data-retry]');
      const s4=await until(s=>s.chablis&&s.chablis.loaded,30000);
      if(!s4.chablis||!s4.chablis.loaded||s4.load) bad.push('Try again did not load Chablis'); }
    if(PAGES.jura){ await p.evaluate(()=>{ window.__showTab('jura'); document.getElementById('f-jura').src='oldworld.html'; });
      let s5=null; for(let i=0;i<200;i++){ s5=await p.evaluate(()=>{ const f=document.getElementById('f-jura'); let path=null; try{ path=f.contentWindow.location.pathname; }catch(e){}
          return {loaded:!!(f&&f.dataset.loaded), path, name:f&&f.name}; }); if(s5.loaded) break; await sleep(150); }
      if(!s5.loaded) bad.push('Jura never loaded after its frame first landed on the Old World page');
      else if(!/\/jura\.html$/.test(s5.path||'')) bad.push(`the Jura tab shows ${s5.path}`);
      if(!/^wa-jura/.test(s5.name||'')) bad.push(`tab frames need a name of their own (got "${s5.name}")`); }
  } finally { await ctx.close(); }
  put(t.key,'F45',!bad.length,bad.join('; ')||'Loading <tab>… shown until the tab is read in (not held by an image that never arrives); a tab whose frame came back with the tab bar page or another tab page is loaded again, each frame named; an empty one offers Try again; an echoed old #hash does not switch tabs');
}

/* ---------- deep links & shell lifecycle (F18, F37) ---------- */
async function checkDeepLink(ctx,t,fam){
  if(fam==='burgundy'){
    const idx=JSON.parse(fs.readFileSync(path.join(SRC,'build',`idx_${t.key}.json`),'utf8')).filter(x=>x[0]==='c');
    const [k,sl,nm]=idx[0];
    const o=await openTab(ctx,t,`&place=${k}~${encodeURIComponent(sl)}~${encodeURIComponent(nm)}`);
    if(!o.fr){ put(t.key,'F37',false,'fresh deep-link page did not load'); return; }
    await sleep(1200);
    const st=await o.p.evaluate(key=>{
      const d=document.getElementById('d-'+key), x=d&&d.querySelector('.tx');
      return {hash:location.hash, dRole:d&&d.getAttribute('role'), txTab:x?x.tabIndex:null, loading:(l=>!!l&&!l.hidden)(document.getElementById('loading'))};
    },t.key);
    const pinOk=await o.fr.evaluate(()=>typeof pinned!=='undefined'&&pinned!==null);
    const bad=[];
    if(!pinOk) bad.push(`fresh #place=${k}~${sl}~${nm} did not pin climat`);
    if(!st.hash.includes('place=c~')) bad.push(`location.hash lost place= (${st.hash})`);
    if(t.inShell&&(st.dRole!=='presentation'||st.txTab!==-1)) bad.push(`.dtab role=${st.dRole}, .tx tabIndex=${st.txTab}`);
    if(st.loading) bad.push('#loading still showing');
    put(t.key,'F37',!bad.length,bad.join('; ')||`fresh #place=c~${sl}~${nm} pinned & preserved in hash; .dtab ARIA clean`);
    /* F47 desktop part (AG-002): on multi-worker desktop, if the first rescuing worker dies mid-rescue,
       fallback() must immediately fail over to a surviving sibling worker without waiting 4 s or hanging */
    let f47Desk=null;
    if(fam==='region'||fam==='burgundy'){
      f47Desk=await o.fr.evaluate(async()=>{
        if(!window.__osmStats||!window.__osmFallback||window.__osmStats().workers<2) return null;
        const t0=performance.now();
        window.__osmFallback({failFirst:true});
        for(let i=0;i<20;i++){ await new Promise(r=>setTimeout(r,120)); if(window.__osmMode()==='page') break; }
        const ms=Math.round(performance.now()-t0), mode=window.__osmMode(), L=typeof OSMB!=='undefined'&&!!OSMB.L;
        if(mode==='page'){ try{ window.__osmRefresh(true); }catch(e){} await new Promise(r=>setTimeout(r,400)); }
        return {ok:mode==='page'&&L&&ms<3000&&window.__osmStats().canvasMB>0, mode, L, ms, mb:window.__osmStats().canvasMB};
      }).catch(()=>({ok:false,err:'desktop failFirst check crashed'}));
    }
    await o.p.close();
    return;
  }
  let hash=null;
  if(fam==='region') hash='ap';
  else if(fam==='overview') hash='rg';
  else return;
  const probe=await openTab(ctx,t);
  const info=await probe.fr.evaluate(f=>{
    if(f!=='region'){ const k=Object.keys(FRR)[0]; return {ap:[k,FRR[k].name], multi:null}; }
    const many=CH.map((c,i)=>[c,i]).filter(([c])=>(c.apps||[]).filter(x=>x[0]>=0&&x[1]>0).length>1);
    let chTest=null;
    if(many.length){
      const [c,ci]=many[0], ai=c.apps.map(x=>x[0]).find(a=>a>=0&&a!==c.a);
      if(ai!==undefined&&APPS[ai]) chTest={ci,ai,slug:APPS[ai].k,name:c.n,secondary:true};
    }
    if(!chTest&&CH.length){ const c=CH[0]; chTest={ci:0,ai:c.a,slug:APPS[c.a].k,name:c.n,secondary:false}; }
    return {ap:[APPS[0].k,APPS[0].n], chTest};
  },fam);
  await probe.p.close();

  const o=await openTab(ctx,t,`&place=${hash}~${encodeURIComponent(info.ap[0])}~${encodeURIComponent(info.ap[1])}`);
  if(!o.fr){ put(t.key,'F18',false,'page did not load'); put(t.key,'F37',false,'page did not load'); return; }
  await sleep(1200);
  const ok=await o.fr.evaluate(f=>f==="region"?S.app===0:(document.querySelector("svg#map").classList.contains("has-sel")&&document.body.innerText.includes(FRR[Object.keys(FRR)[0]].name)),fam);
  put(t.key,'F18',ok,ok?`#place=${hash}~${info.ap[0]} opened ${info.ap[1]}`:`#place=${hash}~${info.ap[0]} did not open ${info.ap[1]}`);

  const f37=[];
  if(fam==='overview'&&t.inShell){
    /* Rapid tab switch: switch away to wines and immediately back to already-loaded oldworld; #loading must be gone */
    const sw=await o.p.evaluate(async()=>{
      const h0=location.hash;
      window.__showTab('wines');
      window.__showTab('oldworld');
      await new Promise(r=>setTimeout(r,150));
      return {h0, loading:(l=>!!l&&!l.hidden)(document.getElementById('loading'))};
    });
    if(!sw.h0.includes('place=rg~')) f37.push(`overview hash dropped place= (${sw.h0})`);
    if(sw.loading) f37.push('#loading still showing after rapid tab switch');
    put(t.key,'F37',!f37.length,f37.join('; ')||'overview deep-link hash preserved and #loading cleared across rapid tab switch');
    /* F47 desktop part (AG-002): on multi-worker desktop, if the first rescuing worker dies mid-rescue,
       fallback() must immediately fail over to a surviving sibling worker without waiting 4 s or hanging */
    let f47Desk=null;
    if(fam==='region'||fam==='burgundy'){
      f47Desk=await o.fr.evaluate(async()=>{
        if(!window.__osmStats||!window.__osmFallback||window.__osmStats().workers<2) return null;
        const t0=performance.now();
        window.__osmFallback({failFirst:true});
        for(let i=0;i<20;i++){ await new Promise(r=>setTimeout(r,120)); if(window.__osmMode()==='page') break; }
        const ms=Math.round(performance.now()-t0), mode=window.__osmMode(), L=typeof OSMB!=='undefined'&&!!OSMB.L;
        if(mode==='page'){ try{ window.__osmRefresh(true); }catch(e){} await new Promise(r=>setTimeout(r,400)); }
        return {ok:mode==='page'&&L&&ms<3000&&window.__osmStats().canvasMB>0, mode, L, ms, mb:window.__osmStats().canvasMB};
      }).catch(()=>({ok:false,err:'desktop failFirst check crashed'}));
    }
    await o.p.close();
    return;
  }
  await o.p.close();

  if(fam==='region'&&info.chTest){
    const ct=info.chTest;
    const o2=await openTab(ctx,t,`&place=ch~${encodeURIComponent(ct.slug)}~${encodeURIComponent(ct.name)}`);
    if(!o2.fr){ put(t.key,'F37',false,'producer deep link did not load'); return; }
    await sleep(1300);
    const st=await o2.p.evaluate(key=>{
      const d=document.getElementById('d-'+key), x=d&&d.querySelector('.tx');
      return {hash:decodeURIComponent(location.hash), dRole:d&&d.getAttribute('role'), txTab:x?x.tabIndex:null, loading:(l=>!!l&&!l.hidden)(document.getElementById('loading'))};
    },t.key);
    const r2=await o2.fr.evaluate(()=>({sel:S.sel, app:S.app, slug:S.app!==null&&APPS[S.app]?APPS[S.app].k:null}));
    if(r2.sel!==ct.ci||r2.app!==ct.ai) f37.push(`wanted ci=${ct.ci} in ai=${ct.ai} (${ct.slug}), got ci=${r2.sel} in ai=${r2.app} (${r2.slug})`);
    if(!st.hash.includes(`place=ch~${ct.slug}~`)) f37.push(`location.hash overwrote appellation slug (${st.hash}, wanted ch~${ct.slug}~)`);
    if(t.inShell&&!TOPBAR.includes(t.key)&&(st.dRole!=='presentation'||st.txTab!==-1)) f37.push(`.dtab role=${st.dRole}, .tx tabIndex=${st.txTab}`);
    if(st.loading) f37.push('#loading still showing');
    put(t.key,'F37',!f37.length,f37.join('; ')||`#place=ch~${ct.slug}~${ct.name} (${ct.secondary?'secondary':'home'} appellation) preserved in hash; .dtab ARIA clean`);
    await o2.p.close();
  }
}

/* ---------- My Cellar: critics' scores on the list, notes in a pane (F23) ---------- */
/* The cellar rows come from the artifact's db, which the checker does not have: a mock db built from
   data/cellar-export.json stands in as window.claude (the page reaches it through the shell, as on
   claude.ai), in its own browser context so no other page sees it. */
async function checkCellar(browser,t,fr){
  const has=await fr.evaluate(()=>!!document.getElementById('critics-data'));
  if(!has){ put(t.key,'F23',null,'not the My Cellar page (no critics data)'); return; }
  const exp=path.join(SRC,'data/cellar-export.json');
  if(!fs.existsSync(exp)){ put(t.key,'F23',false,'data/cellar-export.json is missing, so the cellar rows cannot be mocked'); return; }
  const cols=JSON.parse(fs.readFileSync(exp,'utf8')).collections;
  const ctx=await browser.newContext({viewport:{width:1100,height:900}}); await serve(ctx,ATLAS,Object.keys(PAGES));
  await ctx.addInitScript(c=>{ const snap=n=>({docs:(c[n]||[]).map(d=>({id:d.id,data:()=>d.data}))});
    const db={collection:n=>({onSnapshot:(ok)=>{ setTimeout(()=>ok(snap(n)),50); return ()=>{}; },doc:()=>({set:async()=>{}})})};
    window.claude={use:async k=>k==='db'?db:k==='user'?{isOwner:async()=>false}:null}; },cols);
  const o=await openTab(ctx,t); const f=[];
  try{
    if(!o.fr){ put(t.key,'F23',false,'page did not load with the mock db'); return; }
    await sleep(800);
    const r=await o.fr.evaluate(async()=>{ const CR=JSON.parse(document.getElementById('critics-data').textContent||'null');
      const btns=[...document.querySelectorAll('.crbtn')], withSc=btns.filter(b=>!b.classList.contains('none'));
      const rows=document.querySelectorAll('.vin.sub2').length;
      const out={cr:!!(CR&&CR.wines), nW:CR&&CR.wines?Object.keys(CR.wines).length:0, btns:btns.length, sc:withSc.length, rows};
      out.nofive=btns.filter(x=>/none of the five/i.test(x.textContent)||x.querySelector('.sc.dim')).length;
      out.keyRows=withSc.filter(x=>x.querySelector('.sc.key')).length; out.keyOk=withSc.every(x=>[...x.querySelectorAll('.sc.key')].every(k=>getComputedStyle(k).borderColor!==getComputedStyle(x.querySelector('.sc:not(.key)')||k).borderColor||!x.querySelector('.sc:not(.key)')));
      out.otherOnly=withSc.filter(x=>!x.querySelector('.sc.key')).length;
      const b=withSc[0]; if(!b) return out;
      out.chips=[...b.querySelectorAll('.sc')].map(x=>x.textContent.trim()).slice(0,6);
      b.click(); await new Promise(r=>setTimeout(r,300));
      const pane=document.getElementById('cpane'), vis=pane&&getComputedStyle(pane).display!=='none'&&pane.getBoundingClientRect().width>0&&!pane.hidden;
      out.open=!!vis; out.sum=!!(pane&&pane.querySelector('.csum')&&pane.querySelector('.csum').textContent.trim()); out.cards=pane?pane.querySelectorAll('.crv').length:0;
      document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await new Promise(r=>setTimeout(r,300));
      out.closed=!!pane&&pane.hidden;
      const nb=btns.find(x=>x.classList.contains('none'));
      if(nb){ nb.click(); await new Promise(r=>setTimeout(r,300)); out.noneTxt=!!(pane.querySelector('.cnone')&&pane.querySelector('.cnone').textContent.trim()); document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); }
      return out; });
    if(!r.cr) f.push('no critics data embedded in #critics-data (build with tabs/build.js)');
    if(!r.rows) f.push('no vintage rows rendered from the mock db');
    else if(r.btns<r.rows) f.push(`${r.rows-r.btns} of ${r.rows} vintage rows have no score line (.crbtn)`);
    if(!r.sc) f.push('no row shows a critic\'s score');
    else { if(!r.open) f.push('clicking a score line did not open the notes pane'); if(!r.sum) f.push('the pane has no summary'); if(!r.cards) f.push('the pane has no review cards'); if(!r.closed) f.push('Escape did not close the pane'); }
    if(r.noneTxt===false) f.push('a wine without scores opens a pane with no reason given');
    /* F24 (CC-008, CC-010): no grape line on the list; the vintage opens the pane, which starts with the grapes */
    const g=await o.fr.evaluate(async()=>{ const BL=JSON.parse(document.getElementById('blends-data')?.textContent||'null');
      const rows=document.querySelectorAll('.vin.sub2').length, btns=[...document.querySelectorAll('.vbtn')], lines=document.querySelectorAll('.vin.blend').length;
      const out={bl:!!(BL&&BL.wines), rows, btns:btns.length, lines};
      const pane=document.getElementById('cpane'); let pct=0, tagged=0, firstOpen=null;
      for(const b of btns.slice(0,12)){ b.click(); await new Promise(r=>setTimeout(r,120));
        const sec=pane.querySelector('.pgr'), open=!pane.hidden;
        if(firstOpen===null) firstOpen={open, first:pane.querySelector('#cpb')?.firstElementChild?.classList.contains('pgr')||false, crit:!!pane.querySelector('.pch'), txt:sec?sec.textContent.replace(/\s+/g,' ').trim().slice(0,90):''};
        if(sec&&sec.querySelector('.bk')) tagged++; if(sec&&[...sec.querySelectorAll('.grl b')].some(x=>/%$/.test(x.textContent))) pct++;
        document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await new Promise(r=>setTimeout(r,60)); }
      out.tried=Math.min(12,btns.length); out.tagged=tagged; out.pct=pct; out.firstOpen=firstOpen; out.closed=pane.hidden; return out; });
    const ids=new Set(cols.cellar.map(d=>String(d.data.iWine))), g2=[];
    let missing=[]; try{ const BLf=JSON.parse(fs.readFileSync(path.join(SRC,'tabs/cellar-blends.json'),'utf8')).wines; missing=[...ids].filter(i=>!BLf[i]); }catch(e){ g2.push('tabs/cellar-blends.json is missing or unreadable'); }
    if(!g.bl) g2.push('no blend data embedded in #blends-data (build with tabs/build.js)');
    if(g.lines) g2.push(`${g.lines} grape lines are back on the list rows (the owner wants them in the pane only)`);
    if(g.btns<g.rows) g2.push(`${g.rows-g.btns} of ${g.rows} vintage rows have no clickable vintage (.vbtn)`);
    const fo=g.firstOpen||{};
    if(!fo.open) g2.push('clicking a vintage did not open the detail pane');
    else { if(!fo.first) g2.push('the pane does not start with the grapes section (.pgr)'); if(!fo.crit) g2.push('the pane has no Critics heading after the grapes'); }
    if(g.tagged<g.tried) g2.push(`${g.tried-g.tagged} of ${g.tried} panes have no tag saying what the grape figures are`);
    if(!g.pct) g2.push('no pane shows a grape percentage');
    if(!g.closed) g2.push('Escape did not close the pane');
    if(missing.length) g2.push(`${missing.length} cellar wines have no entry in tabs/cellar-blends.json (iWine ${missing.slice(0,5).join(', ')}${missing.length>5?'…':''})`);
    put(t.key,'F24',!g2.length,g2.join('; ')||`no grape lines on the list; ${g.btns} of ${g.rows} vintages open the pane; ${g.pct} of ${g.tried} panes tried show %, all tagged; first: ${fo.txt}`);
    /* F26 (CC-012): no "None of the five" placeholder; the five named critics stay highlighted */
    { const f26=[]; if(r.nofive) f26.push(`${r.nofive} score lines still show a "None of the five" placeholder`);
      if(!r.keyRows) f26.push('no row highlights the five named critics (.sc.key)'); else if(!r.keyOk) f26.push('the five named critics are not styled apart from the others');
      put(t.key,'F26',!f26.length,f26.join('; ')||`no placeholder chip; ${r.keyRows} rows highlight the five named critics; ${r.otherOnly} rows show only other critics, with no placeholder`); }
    /* F27 (CC-013): three views from the selector: producer > cuvée > vintage (default), producer > vintage > cuvée, cuvée > vintage */
    { const v=await o.fr.evaluate(async()=>{ const out={btns:[...document.querySelectorAll('#viewbar [data-view]')].map(b=>b.dataset.view)};
        const cnt=()=>({cards:document.querySelectorAll('.wine').length,prod:document.querySelectorAll('.wine.prod').length,gc:document.querySelectorAll('.grp.gc').length,gy:document.querySelectorAll('.grp.gy').length,
          rows:document.querySelectorAll('.vin.sub2').length,vb:document.querySelectorAll('.vbtn').length,mk:document.querySelectorAll('.vin.sub2 .mk').length,cr:document.querySelectorAll('.crbtn').length,
          pressed:(document.querySelector('#viewbar [aria-pressed="true"]')||{}).dataset?.view||''});
        out.def=cnt();
        for(const k of ['pvc','cv','pcv']){ const b=document.querySelector('#viewbar [data-view="'+k+'"]'); if(!b) continue; b.click(); await new Promise(r=>setTimeout(r,150)); out[k]=cnt();
          if(k==='pvc'){ const y=document.querySelector('.grp.gy .vbtn'); out.pvcLead=y?y.classList.contains('cv'):false; } }
        try{ out.saved=JSON.parse(sessionStorage.getItem('cellar-flt')||'{}').view; }catch(e){}
        return out; });
      const f27=[], N=cols.cellar.length, prods=new Set(cols.cellar.map(d=>d.data.producer||d.data.wine)).size, wines=new Set(cols.cellar.map(d=>d.data.wine)).size;
      ['pcv','pvc','cv'].forEach(k=>{ if(!v.btns.includes(k)) f27.push('no "'+k+'" button in the view selector'); });
      if(v.def.pressed!=='pcv'||!v.def.prod) f27.push('the default view is not Producer > Cuvée > Vintage');
      for(const k of ['pcv','pvc','cv']){ const x=v[k]; if(!x) continue;
        if(x.pressed!==k) f27.push(k+': its selector button is not marked pressed');
        if(x.rows!==N||x.vb!==N||x.mk!==N||x.cr!==N) f27.push(`${k}: ${x.rows} rows, ${x.vb} vintage buttons, ${x.mk} market prices, ${x.cr} score lines for ${N} cellar rows`); }
      if(v.pcv&&(v.pcv.prod!==prods||v.pcv.gc!==wines)) f27.push(`pcv: ${v.pcv.prod} producer cards and ${v.pcv.gc} cuvée sections for ${prods} producers and ${wines} wines`);
      if(v.pvc&&(v.pvc.prod!==prods||!v.pvc.gy||v.pvc.gc)) f27.push(`pvc: ${v.pvc.prod} producer cards, ${v.pvc.gy} vintage sections, ${v.pvc.gc} cuvée sections`);
      if(v.pvc&&!v.pvcLead) f27.push('pvc: rows under a vintage do not lead with the cuvée name');
      if(v.cv&&(v.cv.cards!==wines||v.cv.prod)) f27.push(`cv: ${v.cv.cards} cards for ${wines} wines`);
      if(v.saved!=='pcv') f27.push('the chosen view is not remembered');
      put(t.key,'F27',!f27.length,f27.join('; ')||`three views; pcv ${prods} producers / ${wines} cuvée sections, pvc ${v.pvc.gy} vintage sections, cv ${wines} wine cards; all ${N} rows keep vintage button, market price and score line in each`); }
    /* F30 (CC-015): every level above the rows folds, in every view; the rows never do */
    { const z=await o.fr.evaluate(async()=>{ const W=()=>new Promise(r=>setTimeout(r,120)), out={};
        const vis=()=>[...document.querySelectorAll('.vin.sub2')].filter(x=>x.offsetParent).length;
        for(const k of ['pcv','pvc','cv']){ const vb=document.querySelector('#viewbar [data-view="'+k+'"]'); if(!vb) continue; vb.click(); await W();
          document.getElementById('fexp')?.click(); await W();
          const sel=k==='cv'?'#list > .wine':'#list > .wine.prod', sec=k==='pcv'?'.grp.gc':k==='pvc'?'.grp.gy':null;
          const o={top:document.querySelectorAll(sel).length, topF:document.querySelectorAll(sel+' > .wtop .fold').length,
            sec:sec?document.querySelectorAll(sec).length:0, secF:sec?document.querySelectorAll(sec+' > .ghd .fold').length:0,
            rowF:document.querySelectorAll('.vin .fold, .vins > .fold').length, all:vis()};
          if(sec){ const s0=document.querySelector(sec), n0=s0.querySelectorAll('.vin.sub2').length; s0.querySelector('.ghd .fold').click(); await W();
            o.secHid=vis()===o.all-n0&&s0.querySelector('.ghd .fold').getAttribute('aria-expanded')==='false'; s0.querySelector('.ghd .fold').click(); await W(); o.secBack=vis()===o.all; }
          const c0=document.querySelector(sel), m0=c0.querySelectorAll('.vin.sub2').length; c0.querySelector('.wtop .fold').click(); await W();
          o.topHid=vis()===o.all-m0; vb.click(); await W(); o.kept=document.querySelector(sel).classList.contains('closed');
          document.getElementById('fcol')?.click(); await W(); o.colAll=vis()===0; document.getElementById('fexp')?.click(); await W(); o.expAll=vis()===o.all;
          out[k]=o; }
        return out; });
      const f30=[];
      for(const k of ['pcv','pvc','cv']){ const x=z[k]; if(!x){ f30.push(k+': view missing'); continue; }
        if(x.topF!==x.top) f30.push(`${k}: ${x.top-x.topF} of ${x.top} cards cannot fold`);
        if(k!=='cv'&&x.secF!==x.sec) f30.push(`${k}: ${x.sec-x.secF} of ${x.sec} sections cannot fold`);
        if(x.rowF) f30.push(`${k}: ${x.rowF} rows (the lowest level) have a fold button`);
        if(k!=='cv'&&(!x.secHid||!x.secBack)) f30.push(k+': folding a section did not hide and then show its rows');
        if(!x.topHid) f30.push(k+': folding a card did not hide its rows');
        if(!x.kept) f30.push(k+': a folded card did not stay folded after a re-render');
        if(!x.colAll||!x.expAll) f30.push(k+': Collapse all / Expand all did not work'); }
      put(t.key,'F30',!f30.length,f30.join('; ')||`pcv ${z.pcv.top} producers + ${z.pcv.sec} cuvées fold, pvc ${z.pvc.top} producers + ${z.pvc.sec} vintages fold, cv ${z.cv.top} wines fold; rows never fold; Expand/Collapse all and remembered folds work`); }
    /* F31 (CC-016): CT / WS links, short, pinned at the right of the market line, never wrapping */
    { const chk=()=>o.fr.evaluate(()=>{ document.getElementById('fexp')?.click();
        const rows=[...document.querySelectorAll('.vin.sub2')].filter(x=>x.offsetParent), out={rows:rows.length,txt:new Set(),wrap:0,gaps:new Set(),names:0,chipLike:0};
        rows.forEach(x=>{ const a=x.querySelector('.acts'), m=x.querySelector('.mk'); if(!a||!m){ out.wrap++; return; }
          const ar=a.getBoundingClientRect(), mr=m.getBoundingClientRect(), xr=x.getBoundingClientRect();
          if(ar.top>mr.top+4) out.wrap++; out.gaps.add(Math.round(xr.right-ar.right));
          const ls=[...a.querySelectorAll('a.lk')]; out.txt.add(ls.map(l=>l.textContent.replace(/[^A-Z]/g,'')).join('+'));
          if(ls.every(l=>/CellarTracker|Wine-Searcher/.test(l.title+(l.getAttribute('aria-label')||'')))) out.names++;
          if(ls.some(l=>l.closest('.crbtn')||l.classList.contains('sc'))) out.chipLike++; });
        return {rows:out.rows,txt:[...out.txt],wrap:out.wrap,gaps:[...out.gaps],names:out.names,chipLike:out.chipLike}; });
      const f31=[], wide=await chk(); await o.p.setViewportSize({width:390,height:844}); await sleep(300); const ph=await chk(); await o.p.setViewportSize({width:1100,height:900}); await sleep(200);
      for(const [w,x] of [['desktop',wide],['phone',ph]]){
        if(!x.rows) { f31.push(w+': no rows'); continue; }
        if(x.txt.some(t=>t!=='CT+WS'&&t!=='WS')) f31.push(`${w}: link labels are ${x.txt.join(', ')} (want CT and WS)`);
        if(x.wrap) f31.push(`${w}: on ${x.wrap} of ${x.rows} rows the links wrap below the market line`);
        if(x.gaps.length>1) f31.push(`${w}: links sit at ${x.gaps.length} different distances from the row edge`);
        if(x.names<x.rows) f31.push(`${w}: ${x.rows-x.names} rows have links without the full name as title/label`);
        if(x.chipLike) f31.push(`${w}: links styled as score chips`); }
      put(t.key,'F31',!f31.length,f31.join('; ')||`CT and WS on all ${wide.rows} rows, at the right end of the market line, no wrapping at 1100 or 390 px`); }
    /* F32 (CC-017): summary tiles never overflow and always sit in even rows; "bottles priced" only on hover */
    { const f32=[], seen=new Set();
      for(const w of [1400,1100,900,744,743,600,480,384,383,360,320]){ await o.p.setViewportSize({width:w,height:900}); await sleep(150);
        const x=await o.fr.evaluate(()=>{ const ts=[...document.querySelectorAll('#stats .stat')]; const tops=ts.map(t=>Math.round(t.getBoundingClientRect().top));
          const rows={}; tops.forEach(t=>rows[t]=(rows[t]||0)+1);
          const spill=ts.filter(t=>{ const r=t.getBoundingClientRect(); return t.scrollWidth>t.clientWidth+1||[...t.querySelectorAll('*')].some(c=>{ const q=c.getBoundingClientRect(); return q.right>r.right+0.5||q.left<r.left-0.5||q.bottom>r.bottom+0.5; }); }).map(t=>t.textContent.trim());
          const mv=document.getElementById('mval'), pd=document.getElementById('paid');
          return {n:ts.length,rows:Object.values(rows),spill,printed:mv?/bottles priced/i.test(mv.textContent)||!!(pd&&/bottles priced/i.test(pd.textContent)):null,hover:mv?/\d+ of \d+ bottles priced/.test(mv.title||''):false,phover:pd?/\d+ of \d+ bottles priced/.test(pd.title||''):false}; });
        const shape=x.rows.length+'x'+x.rows[0]; seen.add(shape);
        if(x.n!==6) f32.push(`${w}px: ${x.n} tiles (expected 6)`);
        else if(!x.rows.every(c=>c===x.rows[0])||![1,2,3].includes(x.rows.length)) f32.push(`${w}px: uneven rows ${x.rows.join('+')}`);
        if(x.spill.length) f32.push(`${w}px: text spills out of ${x.spill.join(', ')}`);
        if(x.printed) f32.push(`${w}px: "bottles priced" is printed on the Market value tile`);
        if(x.printed===null||!x.hover) f32.push(`${w}px: Market value tile has no "N of M bottles priced" hover text`);
        if(!x.phover) f32.push(`${w}px: Paid tile has no "N of M bottles priced" hover text`); }
      await o.p.setViewportSize({width:1100,height:900}); await sleep(150);
      put(t.key,'F32',!f32.length,[...new Set(f32)].slice(0,6).join('; ')||`no spill from 1400 to 320 px; rows ${[...seen].join(', ')}; "bottles priced" only in the Paid and Market value hovers`); }
    /* F50 (CC-038): drinking windows on every row, as filter buttons, as a sort and in the pane. The expected status is worked
       out here from the JSON and today's year, so the check keeps holding after New Year */
    { const f50=[]; let WJ={}; try{ WJ=JSON.parse(fs.readFileSync(path.join(SRC,'tabs/cellar-windows.json'),'utf8')).wines; }catch(e){ f50.push('tabs/cellar-windows.json is missing or unreadable'); }
      const Y=new Date().getFullYear(), LBL={past:'Over the hill',now:'Drink now',hold:'Hold'}, want={past:0,now:0,hold:0}, wantR={past:0,now:0,hold:0}, yrs={}; let noWin=0;
      cols.cellar.forEach(({data:d})=>{ const b=parseInt(d.begin,10), e=parseInt(d.end,10), set=b>1900||e>1900, w=set?{f:b,t:e}:WJ[String(d.iWine)]; if(!w){ noWin++; return; }
        const s=w.t&&Y>w.t?'past':w.f&&Y<w.f?'hold':'now'; want[s]+=(+d.qty||0)+(+d.pending||0); wantR[s]++; if(!set){ const k=LBL[s]+' '+(w.f?w.f+'–':'to ')+w.t+(w.k==='e'?' est.':''); yrs[k]=(yrs[k]||0)+1; } });
      if(noWin) f50.push(`${noWin} cellar rows have no window in tabs/cellar-windows.json`);
      const w=await o.fr.evaluate(async()=>{ const W=()=>new Promise(r=>setTimeout(r,120)), $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], out={};
        $('#viewbar [data-view="pcv"]').click(); await W(); $('#fexp').click(); await W();
        const rows=$$('.vin.has2'); out.rows=rows.length; out.chips=rows.filter(x=>x.querySelectorAll('.wst').length===1).length;
        out.yrs={}; rows.forEach(x=>{ const c=x.querySelector('.wst'), y=x.querySelector('.wy'); if(c&&y){ const k=c.textContent+' '+y.textContent.replace(' · last year',''); out.yrs[k]=(out.yrs[k]||0)+1; } });
        out.btn={}; for(const k of ['past','now','hold']){ let b=$('.wbtn[data-win="'+k+'"]'); if(!b) continue; const num=parseInt(b.querySelector('span').textContent,10); b.click(); await W();
          b=$('.wbtn[data-win="'+k+'"]'); out.btn[k]={num,rows:$$('.vin.has2').length,only:$$('.vin.has2 .wst').every(c=>c.classList.contains(k)),pressed:b.getAttribute('aria-pressed')==='true',all:$$('.wbtn').length}; b.click(); await W(); }
        out.back=$$('.vin.has2').length;
        const s=$('#f-sort'), was=s.value; out.sort=[...s.options].some(o=>o.value==='drink');
        if(out.sort){ s.value='drink'; s.dispatchEvent(new Event('change')); await W(); const cs=$$('#list > .wine').map(c=>{ const q=[...c.querySelectorAll('.wst')]; return q.every(x=>x.classList.contains('hold'))?1:0; }); out.sorted=cs.join('').indexOf('10')<0; s.value=was; s.dispatchEvent(new Event('change')); await W(); }
        out.pane=[]; for(const b of [...new Map($$('.vin.has2').map(x=>[x.querySelector('.wst')?.className,x.querySelector('.vbtn')])).values()]){ b.click(); await W(); const p=$('#cpb .pwin');
          out.pane.push({ok:!!p&&/Drinking window/i.test(p.querySelector('h3')?.textContent||'')&&!!p.querySelector('.wst')&&!!p.querySelector('.bk')?.textContent.trim(),after:!!p&&!!p.previousElementSibling?.classList.contains('pgr')});
          document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await W(); }
        return out; });
      if(w.chips!==w.rows||!w.rows) f50.push(`${w.rows-w.chips} of ${w.rows} rows have no single window label (.wst)`);
      const off=[...new Set([...Object.keys(yrs),...Object.keys(w.yrs)])].filter(k=>yrs[k]!==w.yrs[k]); if(off.length&&!cols.cellar.some(d=>d.data.begin||d.data.end)) f50.push(`label or years differ from the data: ${off.slice(0,4).join(', ')}`);
      for(const k of ['past','now','hold']){ const b=w.btn[k]; if(!b){ f50.push(`no "${LBL[k]}" button`); continue; }
        if(b.num!==want[k]) f50.push(`"${LBL[k]}" button says ${b.num} bottles, the data says ${want[k]}`);
        if(b.rows!==wantR[k]||!b.only) f50.push(`"${LBL[k]}" button lists ${b.rows} rows, wanted ${wantR[k]} of that kind only`);
        if(!b.pressed||b.all!==3) f50.push(`"${LBL[k]}" button is not marked pressed, or the other two went away`); }
      if(w.back!==w.rows) f50.push('pressing a button again does not bring every row back');
      if(!w.sort) f50.push('no "Drink first" sort'); else if(!w.sorted) f50.push('"Drink first" lists a producer whose bottles are all on hold before one with bottles to drink');
      if(!w.pane.length||w.pane.some(p=>!p.ok)) f50.push('the detail pane has no Drinking window section with its label and where it comes from');
      else if(w.pane.some(p=>!p.after)) f50.push('the Drinking window section is not right after the grapes');
      /* readable in every theme state, and nothing hanging out of a row on a phone */
      const con=()=>o.fr.evaluate(()=>{ const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}); const rgb=c=>{ cv.clearRect(0,0,1,1); cv.fillStyle=c; cv.fillRect(0,0,1,1); return [...cv.getImageData(0,0,1,1).data]; };
        const L=c=>{ const q=c.slice(0,3).map(v=>{ v/=255; return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4); }); return .2126*q[0]+.7152*q[1]+.0722*q[2]; };
        const bg=e=>{ for(;e;e=e.parentElement){ const c=rgb(getComputedStyle(e).backgroundColor); if(c[3]>250) return c; } return [255,255,255,255]; };
        return ['.wst.past','.wst.now','.wst.hold','.vin .wy','.wbtn b','.wbtn span'].map(s=>{ const e=document.querySelector(s); if(!e) return [s,0]; const a=L(rgb(getComputedStyle(e).color)), b=L(bg(e)); return [s,(Math.max(a,b)+.05)/(Math.min(a,b)+.05)]; }); });
      let low=99; for(const [mode,scheme,attr] of [['light','light',''],['system dark','dark',''],['data-theme dark','light','dark']]){ await o.p.emulateMedia({colorScheme:scheme});
        await o.fr.evaluate(a=>{ a?document.documentElement.setAttribute('data-theme',a):document.documentElement.removeAttribute('data-theme'); },attr); await sleep(250);
        for(const [s,c] of await con()){ low=Math.min(low,c); if(c<4.5) f50.push(`${mode}: ${s} contrast ${c.toFixed(2)}:1 (< 4.5)`); } }
      await o.p.emulateMedia({colorScheme:'light'}); await o.fr.evaluate(()=>document.documentElement.removeAttribute('data-theme'));
      for(const wd of [390,320]){ await o.p.setViewportSize({width:wd,height:844}); await sleep(250);
        const x=await o.fr.evaluate(()=>({out:[...document.querySelectorAll('.vin.has2')].filter(r=>r.offsetParent&&[...r.querySelectorAll('.wst,.wy')].some(e=>{ const a=e.getBoundingClientRect(), b=r.getBoundingClientRect(); return a.left<b.left-.5||a.right>b.right+.5; })).length, bar:[...document.querySelectorAll('.wbtn')].some(b=>b.scrollWidth>b.clientWidth+1), page:document.documentElement.scrollWidth>innerWidth}));
        if(x.out) f50.push(`${wd}px: the window hangs out of ${x.out} rows`); if(x.bar) f50.push(`${wd}px: text spills out of a window button`); if(x.page) f50.push(`${wd}px: the page scrolls sideways`); }
      await o.p.setViewportSize({width:1100,height:900}); await sleep(150);
      /* CC-039: a bottle added since the last research (no entry) says "No window yet" on its row and has a fourth button */
      { const known=cols.cellar.find(d=>WJ[String(d.data.iWine)]), c2=Object.assign({},cols,{cellar:[known,{id:'w999999999_750ml_c',data:Object.assign({},known.data,{iWine:'999999999',wine:'New Bottle Nobody Checked',producer:'New Bottle',qty:2,pending:0,begin:'',end:''})}]});
        const cx=await browser.newContext({viewport:{width:390,height:844}}); await serve(cx,ATLAS,Object.keys(PAGES));
        await cx.addInitScript(c=>{ const snap=n=>({docs:(c[n]||[]).map(d=>({id:d.id,data:()=>d.data}))}); const db={collection:n=>({onSnapshot:ok=>{ setTimeout(()=>ok(snap(n)),50); return ()=>{}; }})}; window.claude={use:async k=>k==='db'?db:k==='user'?{isOwner:async()=>false}:null}; },c2);
        const g=await openTab(cx,t);
        try{ await sleep(500);
          const x=g.fr?await g.fr.evaluate(async()=>{ const W=()=>new Promise(r=>setTimeout(r,120)), all=s=>[...document.querySelectorAll(s)], out={};
            out.rows=all('.vin.has2').length; out.chips=all('.vin.has2 .wst').map(e=>e.textContent);
            const b=document.querySelector('.wbtn[data-win="none"]'); out.btn=b?b.textContent:'';
            out.spill=all('.wbtn').some(e=>e.scrollWidth>e.clientWidth+1)||document.documentElement.scrollWidth>innerWidth;
            if(b){ b.click(); await W(); out.only=all('.vin.has2').length; all('.vin.has2 .vbtn')[0]?.click(); await W(); out.pane=document.querySelector('#cpb .pwin')?.textContent||''; }
            return out; }):null;
          if(!x) f50.push('new bottle: page did not load');
          else { if(x.rows!==2||x.chips.filter(c=>c==='No window yet').length!==1) f50.push(`new bottle: rows say ${x.chips.join(', ')||'nothing'}, wanted one "No window yet"`);
            if(!/No window yet2 bottles/.test(x.btn)||x.only!==1) f50.push('new bottle: no "No window yet" button that lists it');
            if(!/No window yet/.test(x.pane||'')) f50.push('new bottle: the pane does not say there is no window');
            if(x.spill) f50.push('new bottle: the four buttons do not fit at 390px'); }
        } finally { if(g.p) await g.p.close(); await cx.close(); } }
      put(t.key,'F50',!f50.length,f50.slice(0,6).join('; ')||`all ${w.rows} rows labelled for ${Y}: ${want.past} bottles over the hill, ${want.now} drink now, ${want.hold} hold; buttons filter, "Drink first" sorts, the pane explains it; lowest contrast ${low.toFixed(1)}:1; fits at 390 and 320 px; a new bottle says "No window yet"`); }
    put(t.key,'F23',!f.length,f.join('; ')||`${r.sc} of ${r.btns} rows show scores (first: ${(r.chips||[]).join(' · ')}); the pane opens with a summary and ${r.cards} review cards and Escape closes it; rows without scores give a reason`);
  } finally { if(o.p) await o.p.close(); await ctx.close(); }
}

/* ---------- F34 (CW-010, CW-011, CC-022 B6, CC-023): My Cellar live Gist / auth states & dark-mode delta contrast ---------- */
async function checkCellarOffline(browser,t,fr){
  const has=await fr.evaluate(()=>!!document.getElementById('critics-data'));
  if(!has){ put(t.key,'F34',null,'not the My Cellar page'); return; }
  const exp=JSON.parse(fs.readFileSync(path.join(SRC,'data/cellar-export.json'),'utf8'));
  const CX=exp.collections||{};
  const wantRows=(CX.cellar||[]).length;
  const CEL={}; ['cellar','cellarMeta','cellarLog'].forEach(k=>{ CEL[k]={}; (CX[k]||[]).forEach(d=>CEL[k][d.id]=d.data); });
  const seed=JSON.parse(fs.readFileSync(path.join(SRC,'tabs/seed.json'),'utf8'));
  const bad=[];

  /* (a) GitHub Pages disconnected: asks to connect private Gist, 0 rows, #src hidden */
  {
    const ctx=await browser.newContext({viewport:{width:1100,height:900}}); await serve(ctx,ATLAS,Object.keys(PAGES));
    const o=await openTab(ctx,t);
    try{
      if(!o.fr) bad.push('Pages disconnected: cellar frame did not load');
      else {
        await sleep(700);
        const a=await o.fr.evaluate(()=>({
          rows:document.querySelectorAll('.vin.sub2').length,
          sync:document.getElementById('sync')?.textContent||'',
          srcHidden:!!document.getElementById('src')?.hidden
        }));
        if(a.rows!==0||!/Connect your private Gist/i.test(a.sync)) bad.push(`Pages disconnected: got rows=${a.rows}, sync="${a.sync}"`);
        if(!a.srcHidden) bad.push('Pages disconnected: #src provenance note should be hidden');
      }
    } finally { if(o.p) await o.p.close(); await ctx.close(); }
  }

  /* (b) GitHub Pages connected: pulls wine-atlas-cellar.json, shows sync + #src provenance, and meets dark-mode .mk .dl contrast >= 4.5:1 */
  {
    const ctx=await browser.newContext({viewport:{width:1100,height:900},colorScheme:'dark'}); await serve(ctx,ATLAS,Object.keys(PAGES));
    const cellarFile=JSON.stringify(CEL,null,2), seedFile=JSON.stringify(seed,null,2);
    await ctx.route('https://api.github.com/**',r=>{
      const u=new URL(r.request().url());
      if(u.pathname==='/gists/g123') return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({id:'g123',files:{'wine-atlas-wines.json':{content:seedFile},'wine-atlas-cellar.json':{content:cellarFile}}})});
      if(u.pathname==='/user') return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({login:'me'})});
      r.fulfill({status:404,body:'{}'});
    });
    await ctx.addInitScript(()=>{ try{ localStorage.setItem('wine-atlas-gist-token','t'); localStorage.setItem('wine-atlas-gist-id','g123'); }catch(e){} });
    const o=await openTab(ctx,t);
    try{
      if(!o.fr) bad.push('Pages connected: cellar frame did not load');
      else {
        await sleep(900);
        const b=await o.fr.evaluate(()=>{
          const relLum=rgb=>{ const m=(rgb||'').match(/[\d.]+/g); if(!m||m.length<3) return 0;
            const [r,g,bl]=m.slice(0,3).map(v=>{ v=+v/255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4); });
            return 0.2126*r+0.7152*g+0.0722*bl; };
          const ratio=(c1,c2)=>{ const x=relLum(c1), y=relLum(c2); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); };
          const measure=()=>{
            const card=document.querySelector('.wine'), bg=card?getComputedStyle(card).backgroundColor:'rgb(33,28,31)';
            const up=document.querySelector('.mk .dl.up'), dn=document.querySelector('.mk .dl.dn');
            return {up:up?ratio(getComputedStyle(up).color,bg):99, dn:dn?ratio(getComputedStyle(dn).color,bg):99};
          };
          const mediaDark=measure();
          document.documentElement.dataset.theme='dark';
          const attrDark=measure();
          const srcEl=document.getElementById('src');
          return {
            rows:document.querySelectorAll('.vin.sub2').length,
            sync:document.getElementById('sync')?.textContent||'',
            src:srcEl&&!srcEl.hidden?srcEl.textContent:'',
            mediaDark, attrDark
          };
        });
        if(b.rows!==wantRows) bad.push(`Pages connected: ${b.rows} rows (expected ${wantRows})`);
        if(!/Last updated from CellarTracker/i.test(b.sync)) bad.push(`Pages connected: missing CellarTracker sync line (${b.sync})`);
        if(!/^Pulled from your private GitHub Gist \(wine-atlas-cellar\.json\) · .*\d/.test(b.src)) bad.push(`Pages connected: missing #src provenance (${b.src})`);
        if(b.mediaDark.up<4.5||b.mediaDark.dn<4.5) bad.push(`prefers-color-scheme dark .dl contrast too low (up=${b.mediaDark.up.toFixed(2)}, dn=${b.mediaDark.dn.toFixed(2)})`);
        if(b.attrDark.up<4.5||b.attrDark.dn<4.5) bad.push(`data-theme=dark .dl contrast too low (up=${b.attrDark.up.toFixed(2)}, dn=${b.attrDark.dn.toFixed(2)})`);
      }
    } finally { if(o.p) await o.p.close(); await ctx.close(); }
  }

  /* (c) Signed-out claude.ai mode: db resolves null -> sign-in message, 0 rows */
  {
    const ctx=await browser.newContext({viewport:{width:1100,height:900}}); await serve(ctx,ATLAS,Object.keys(PAGES));
    await ctx.addInitScript(()=>{ if(window.top===window) window.claude={use:()=>Promise.resolve(null)}; });
    const o=await openTab(ctx,t);
    try{
      if(!o.fr) bad.push('signed-out claude.ai: cellar frame did not load');
      else {
        await sleep(700);
        const c=await o.fr.evaluate(()=>({
          rows:document.querySelectorAll('.vin.sub2').length,
          sync:document.getElementById('sync')?.textContent||''
        }));
        if(c.rows!==0||!/Sign in to claude\.ai to see the cellar/i.test(c.sync)) bad.push(`signed-out claude.ai: got rows=${c.rows}, sync="${c.sync}"`);
      }
    } finally { if(o.p) await o.p.close(); await ctx.close(); }
  }
  put(t.key,'F34',!bad.length,bad.join('; ')||`Pages disconnected/connected (${wantRows} Gist rows + #src note) and signed-out claude.ai states verified; dark .dl contrast ≥ 4.5:1`);
}

/* ---------- F33 (CW-009, CC-022 B6, CC-023): Wines to Try UI, filters, CRUD & dark-mode button contrast ---------- */
async function checkWines(browser,t,fr){
  const has=await fr.evaluate(()=>!!document.getElementById('addForm'));
  if(!has){ put(t.key,'F33',null,'not the Wines to Try page'); return; }
  const seed=JSON.parse(fs.readFileSync(path.join(SRC,'tabs/seed.json'),'utf8'));
  const seedN=Object.keys(seed).length;
  const ctx=await browser.newContext({viewport:{width:1100,height:900}}); await serve(ctx,ATLAS,Object.keys(PAGES));
  await ctx.addInitScript(s=>{
    if(window.top!==window) return;
    const docs=JSON.parse(JSON.stringify(s)), subs=[];
    const snap=()=>({docs:Object.keys(docs).map(id=>({id,data:()=>JSON.parse(JSON.stringify(docs[id]))}))});
    const fire=()=>setTimeout(()=>subs.forEach(fn=>fn(snap())),10);
    const docOps=id=>({
      set:async d=>{ docs[id]=JSON.parse(JSON.stringify(d)); fire(); },
      update:async d=>{ Object.assign(docs[id],d); fire(); },
      delete:async()=>{ delete docs[id]; fire(); }
    });
    const col=n=>({
      onSnapshot:fn=>{ if(n==='wines'){ subs.push(fn); setTimeout(()=>fn(snap()),15); } else setTimeout(()=>fn({docs:[]}),10); return ()=>{}; },
      add:async d=>{ const id='t_'+Math.random().toString(36).slice(2,8); docs[id]=JSON.parse(JSON.stringify(d)); fire(); return {id}; }
    });
    window.claude={use:async k=>k==='db'?{collection:col,doc:p=>{ const [c,id]=String(p).split('/'); return c==='wines'?docOps(id):null; }}:k==='user'?{isOwner:async()=>false}:null};
  },seed);

  const o=await openTab(ctx,t);
  const bad=[];
  try{
    if(!o.fr){ put(t.key,'F33',false,'wines frame did not load'); return; }
    await sleep(600);
    const ui=await o.fr.evaluate(async wantN=>{
      const W=ms=>new Promise(r=>setTimeout(r,ms));
      const out={n0:document.querySelectorAll('article.wine').length};
      /* 1. Expand first card (render() mounts fresh DOM, so re-query after click) */
      const hd=document.querySelector('article.wine button.head');
      if(hd){ hd.click(); await W(80); }
      const hdAfter=document.querySelector('article.wine button.head');
      out.expanded=!!(hdAfter&&hdAfter.getAttribute('aria-expanded')==='true'&&document.querySelector('article.wine .body .mine'));

      /* 2. Search & Country -> Region cascade + Clear */
      const fq=document.getElementById('fq');
      fq.value='vosne'; fq.dispatchEvent(new Event('input',{bubbles:true})); await W(60);
      out.searchHits=document.querySelectorAll('article.wine').length;
      document.getElementById('fclear')?.click(); await W(60);
      out.afterClear=document.querySelectorAll('article.wine').length;
      const fc=document.getElementById('f-country'), frg=document.getElementById('f-region');
      const allRegs=frg?frg.options.length:0;
      if(fc&&[...fc.options].some(x=>x.value==='Italy')){
        fc.value='Italy'; fc.dispatchEvent(new Event('change',{bubbles:true})); await W(60);
        out.itRegs=document.getElementById('f-region')?.options.length||0;
        document.getElementById('fclear')?.click(); await W(60);
      } else out.itRegs=1;
      out.allRegs=allRegs;

      /* 3. Add, save note, toggle tried, delete */
      document.getElementById('newName').value='Checker Test Bottle';
      const fm=document.getElementById('addForm'); (fm.requestSubmit?fm.requestSubmit():fm.submit());
      await W(120);
      out.afterAdd=document.querySelectorAll('article.wine').length;
      const added=[...document.querySelectorAll('article.wine')].find(a=>a.textContent.includes('Checker Test Bottle'));
      if(added){
        const ta=added.querySelector('textarea'); if(ta) ta.value='crisp acidity';
        const saveB=[...added.querySelectorAll('.mine .btn.ghost')].find(b=>/Save note/.test(b.textContent));
        if(saveB){ saveB.click(); await W(100); }
        const triedB=[...added.querySelectorAll('.mine .btn:not(.ghost)')][0];
        if(triedB){ triedB.click(); await W(100); }
      }
      const added2=[...document.querySelectorAll('article.wine')].find(a=>a.textContent.includes('Checker Test Bottle'));
      out.markedTried=!!(added2&&added2.classList.contains('tried')&&added2.querySelector('textarea')?.value==='crisp acidity');
      if(added2){
        const rem=[...added2.querySelectorAll('.mine .btn.ghost')].find(b=>/^Remove$/.test(b.textContent));
        if(rem){ rem.click(); await W(60); }
      }
      const added3=[...document.querySelectorAll('article.wine')].find(a=>a.textContent.includes('Checker Test Bottle'));
      const yes=added3&&[...added3.querySelectorAll('.mine .btn.ghost')].find(b=>/Yes, remove/.test(b.textContent));
      if(yes){ yes.click(); await W(120); }
      out.afterDel=document.querySelectorAll('article.wine').length;
      return out;
    },seedN);

    if(ui.n0!==seedN) bad.push(`rendered ${ui.n0} seed cards (expected ${seedN})`);
    if(!ui.expanded) bad.push('clicking a wine card header did not expand its study sheet');
    if(!(ui.searchHits>0&&ui.searchHits<seedN)||ui.afterClear!==seedN) bad.push(`search/clear failed (hits=${ui.searchHits}, afterClear=${ui.afterClear})`);
    if(ui.allRegs>2&&ui.itRegs>=ui.allRegs) bad.push(`Country -> Region cascade did not narrow Region options (${ui.itRegs} vs ${ui.allRegs})`);
    if(ui.afterAdd!==seedN+1||!ui.markedTried||ui.afterDel!==seedN) bad.push(`CRUD failed (afterAdd=${ui.afterAdd}, tried=${ui.markedTried}, afterDel=${ui.afterDel})`);

    /* 4. Theme contrast & hover/focus accent check across light, prefers-color-scheme:dark, and data-theme="dark" */
    for(const mode of ['light','media-dark','attr-dark']){
      if(mode==='light'){
        await o.p.emulateMedia({colorScheme:'light'});
        await o.fr.evaluate(()=>{ delete document.documentElement.dataset.theme; });
      } else if(mode==='media-dark'){
        await o.p.emulateMedia({colorScheme:'dark'});
        await o.fr.evaluate(()=>{ delete document.documentElement.dataset.theme; });
      } else {
        await o.p.emulateMedia({colorScheme:'light'});
        await o.fr.evaluate(()=>{ document.documentElement.dataset.theme='dark'; });
      }
      await sleep(80);
      const pre=await o.fr.evaluate(()=>{
        const relLum=rgb=>{ const m=(rgb||'').match(/[\d.]+/g); if(!m||m.length<3) return 0;
          const [r,g,bl]=m.slice(0,3).map(v=>{ v=+v/255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4); });
          return 0.2126*r+0.7152*g+0.0722*bl; };
        const ratio=(c1,c2)=>{ const x=relLum(c1), y=relLum(c2); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); };
        const pri=document.getElementById('addBtn');
        const gh=document.querySelector('.mine .btn.ghost');
        const mine=document.querySelector('.mine');
        const ps=getComputedStyle(pri), gs=getComputedStyle(gh), ms=getComputedStyle(mine);
        return {
          priRatio:ratio(ps.color,ps.backgroundColor),
          ghRatio:ratio(gs.color,gs.backgroundColor),
          distinctMineBg:gs.backgroundColor!==ms.backgroundColor,
          restCol:gs.color,
          restBorder:gs.borderColor,
          accentRef:ps.backgroundColor
        };
      });
      await o.fr.locator('.mine .btn.ghost').first().hover();
      await sleep(50);
      const hov=await o.fr.evaluate(()=>{
        const gh=document.querySelector('.mine .btn.ghost'), gs=getComputedStyle(gh);
        return {col:gs.color, border:gs.borderColor};
      });
      await o.p.mouse.move(1,1);
      if(pre.priRatio<4.5) bad.push(`${mode}: .btn contrast ${pre.priRatio.toFixed(2)} < 4.5`);
      if(pre.ghRatio<4.5) bad.push(`${mode}: .btn.ghost contrast ${pre.ghRatio.toFixed(2)} < 4.5`);
      if(!pre.distinctMineBg) bad.push(`${mode}: .mine .btn.ghost has same background as .mine`);
      if(hov.col===pre.restCol||hov.col!==pre.accentRef) bad.push(`${mode}: .btn.ghost:hover did not switch text to --accent (got ${hov.col}, rest ${pre.restCol})`);
    }
  } finally { if(o.p) await o.p.close(); await ctx.close(); }
  put(t.key,'F33',!bad.length,bad.join('; ')||`${seedN} cards expand, search/cascade/clear & CRUD pass; .btn & .btn.ghost ≥ 4.5:1 contrast + accent hover in light & dark`);
}

/* ---------- F51 (CC-040): the buying shortlist in Wines to Try, on a made-up list and cellar ---------- */
const F51_DAY=n=>{ const d=new Date(Date.now()-n*864e5); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const F51_WINES={
  deal:{name:'Domaine Essai Gevrey-Chambertin 1er Cru Clos Saint-Jacques',category:'Red',producer:'Domaine Essai (Anne Essai), Gevrey-Chambertin',appellation:'Gevrey-Chambertin 1er Cru Clos Saint-Jacques',country:'France',wineRegion:'Burgundy',mainGrape:'Pinot Noir',researched:true,
    targetUsd:240,targetBy:'suggested',targetNote:'about 10% under the usual US price of $270',offersChecked:F51_DAY(0),
    offers:[{usd:299,shop:'Dear Shop',url:'https://example.com/a',vintage:'2021',checked:F51_DAY(0)},{usd:234.99,shop:'Good Shop',url:'https://example.com/b',vintage:'2022',checked:F51_DAY(0)},{usd:150,shop:'Case Shop',url:'https://example.com/c',vintage:'2020',checked:F51_DAY(0),min:6}]},
  over:{name:'Château Ancien Palette Rosé',category:'Rosé',producer:'Château Ancien, Meyreuil',appellation:'AOC Palette',country:'France',wineRegion:'Provence',mainGrape:'Grenache',researched:true,
    targetUsd:75,targetBy:'you',offersChecked:F51_DAY(60),offers:[{usd:95.5,shop:'Bad Link',url:'javascript:alert(1)',vintage:'2024',checked:F51_DAY(60)}]},
  kase:{name:'Domaine Caisse Volnay 1er Cru Taillepieds',category:'Red',producer:'Domaine Caisse',appellation:'Volnay 1er Cru Taillepieds',country:'France',wineRegion:'Burgundy',mainGrape:'Pinot Noir',researched:true,targetUsd:200,targetBy:'suggested',offersChecked:F51_DAY(0),offers:[{usd:120,shop:'Case Shop',url:'https://example.com/d',vintage:'2019',min:6}]},
  none:{name:'Cantina Prova Barolo',category:'Red',producer:'Cantina Prova',appellation:'Barolo DOCG',country:'Italy',wineRegion:'Piedmont',mainGrape:'Nebbiolo',researched:true,targetUsd:80,targetBy:'suggested',offers:[],offersChecked:F51_DAY(0)},
  hand:{name:'Ridge Monte Bello',category:'Red',researched:false}};
const F51_CELLAR=[['Burgundy','Red','Gevrey-Chambertin 1er Cru','Dominique Laurent','Dominique Laurent Gevrey-Chambertin 1er Cru Clos St. Jacques','Pinot Noir','1995',2,0],
  ['Burgundy','White','Meursault','Domaine Essai','Domaine Essai Meursault','Chardonnay','2020',1,0],
  ['Burgundy','Red','Gevrey-Chambertin 1er Cru','Domaine Autre','Domaine Autre Gevrey-Chambertin 1er Cru Les Cazetiers','Pinot Noir','1998',3,0],
  ['Burgundy','Red','Nuits-Saint-Georges 1er Cru','Domaine Tiers','Domaine Tiers Nuits-Saint-Georges 1er Cru Les Vaucrains','Pinot Noir','2018',5,1],
  ['Burgundy','White','Nuits-Saint-Georges 1er Cru','Domaine Tiers','Domaine Tiers Nuits-Saint-Georges 1er Cru La Perrière Blanc','Pinot Noir','2014',4,0],
  ['Burgundy','Red','Gevrey-Chambertin','Domaine Bu','Domaine Bu Gevrey-Chambertin','Pinot Noir','2015',0,0],
  ['California','Red','Santa Cruz Mountains','Ridge','Ridge Monte Bello','Red Bordeaux Blend','2024',0,2],
  ['California','White','Santa Cruz Mountains','Ridge','Ridge Chardonnay Estate','Chardonnay','2023',1,0],
  ['Rhône','Rosé','Tavel','La Combe','La Combe Tavel','Red Rhone Blend','2024',2,0]]
  .map(([region,color,appellation,producer,wine,varietal,vintage,qty,pending],i)=>({id:'c'+i,data:{country:region==='California'?'USA':'France',region,color,category:'Dry',appellation,producer,wine,varietal,vintage,qty,pending,size:'750ml',price:0}}));
async function checkShortlist(browser,t,fr){
  if(!await fr.evaluate(()=>!!document.getElementById('addForm'))){ put(t.key,'F51',null,'not the Wines to Try page'); return; }
  const bad=[]; let low=99;
  const mock=async denied=>{ const ctx=await browser.newContext({viewport:{width:1100,height:900}}); await serve(ctx,ATLAS,Object.keys(PAGES));
    await ctx.addInitScript(([W,C,denied])=>{ if(window.top!==window) return;
      const D={wines:W,cellar:Object.fromEntries(C.map(r=>[r.id,r.data]))}, subs=[], snap=n=>({docs:Object.keys(D[n]||{}).map(id=>({id,data:()=>JSON.parse(JSON.stringify(D[n][id]))}))});
      window.__docs=D; window.claude={use:async k=>k==='db'?{collection:n=>({onSnapshot:(ok,no)=>{ if(denied&&n==='cellar'){ setTimeout(()=>no({code:'not_granted'}),20); return ()=>{}; } subs.push([n,ok]); setTimeout(()=>ok(snap(n)),n==='cellar'?60:15); return ()=>{}; }}),
        doc:p=>{ const [c,id]=p.split('/'); return {update:async d=>{ Object.assign(D[c][id],d); setTimeout(()=>subs.forEach(([n,f])=>n===c&&f(snap(n))),10); }}; }}:null}; },[F51_WINES,F51_CELLAR,denied]);
    return {ctx,o:await openTab(ctx,t)}; };
  const {ctx,o}=await mock(false);
  try{
    if(!o.fr){ put(t.key,'F51',false,'wines frame did not load'); return; }
    await sleep(500);
    const r=await o.fr.evaluate(async()=>{ const W=(ms=120)=>new Promise(r=>setTimeout(r,ms)), out={}, C=id=>document.getElementById('w-'+id), x=s=>s?s.textContent.replace(/\s+/g,' ').trim():'';
      const D=window.parent.__docs, open=async id=>{ const h=C(id).querySelector('.head'); if(h.getAttribute('aria-expanded')!=='true'){ h.click(); await W(); } };
      out.line={}; ['deal','over','kase','none','hand'].forEach(id=>out.line[id]=x(C(id).querySelector('.buyline')));
      const chip=()=>document.getElementById('fdeal'), ids=()=>[...document.querySelectorAll('.wine')].map(a=>a.id.slice(2)).sort().join(',');
      out.chip=x(chip()); chip().click(); await W(); out.only=ids(); out.pressed=chip().getAttribute('aria-pressed'); document.getElementById('fclear').click(); await W(); out.back=ids(); out.off=chip().getAttribute('aria-pressed');
      for(const id of ['deal','over','kase','none','hand']) await open(id);
      out.own={}; ['deal','over','kase','none','hand'].forEach(id=>out.own[id]=[...C(id).querySelectorAll('.own .ownt')].map(p=>x(p)+' → '+[...p.nextElementSibling.children].map(x).join(' | ')));
      out.offer={}; ['deal','over','kase','none','hand'].forEach(id=>out.offer[id]=x(C(id).querySelector('.offer')));
      out.links=[...document.querySelectorAll('.offer a')].map(a=>a.getAttribute('href')); out.hint=x(C('deal').querySelector('.tgt .hint'));
      /* a target typed in; a note being written in another field must survive the save */
      const set=async(id,v,enter)=>{ const i=document.getElementById('tgt-'+id); i.value=v; if(enter) i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true})); else C(id).querySelector('.tgt .btn').click(); await W(); };
      document.getElementById('note-over').value='half-written note'; await set('over','$1,100',false);
      out.saved=[D.wines.over.targetUsd,D.wines.over.targetBy]; out.after=x(C('over').querySelector('.buyline')); out.note=document.getElementById('note-over').value; out.you=x(C('over').querySelector('.tgt .hint')); out.chip2=x(chip());
      await set('over','cheap',true); out.junk=[D.wines.over.targetUsd,document.getElementById('msg').classList.contains('err')];
      await set('over','',true); out.cleared=D.wines.over.targetUsd; out.lineCleared=x(C('over').querySelector('.buyline'));
      await set('over','75',true); return out; });
    const want=(what,got,re)=>{ if(!(re instanceof RegExp?re.test(got):got===re)) bad.push(`${what}: "${String(got).slice(0,160)}"`); };
    want('deal line',r.line.deal,/^At or under target ?\$234\.99 at Good Shop ?Target \$240 ?You own 2 bottles from this vineyard$/);
    want('over line',r.line.over,/^\$21 over target ?\$95\.50 at Bad Link ?Target \$75$/);
    want('case-only line',r.line.kase,/^6-bottle minimum ?\$120 at Case Shop ?Target \$200$/);
    want('no-offer line',r.line.none,/^No offer found ?Target \$80$/);
    want('hand-added line',r.line.hand,/^You own 2 bottles of this wine$/);
    want('filter button',r.chip,'At or under target (1)'); want('filtered list',r.only,'deal'); want('filter pressed',r.pressed,'true');
    want('list after Clear',r.back,'deal,hand,kase,none,over'); want('filter after Clear',r.off,'false');
    want('owned, closest first, each bottle once',r.own.deal.join(' // '),/^From the same vineyard \(2 bottles\) → Dominique Laurent [^|]*Clos St\. Jacques: 1995 × 2 \/\/ From the same producer \(1 bottle\) → Domaine Essai Meursault: 2020 \/\/ From the same appellation \(3 bottles\) → Domaine Autre [^|]*: 1998 × 3 \/\/ Other Burgundy Pinot Noir \(6 bottles\) → Domaine Tiers [^|]*Vaucrains: 2018 × 6 \(1 on order\)$/);
    want('owned rosé',r.own.over.join(' // '),/^Rosé \(2 bottles\) → La Combe Tavel: 2024 × 2$/);
    want('owned, hand-added wine',r.own.hand.join(' // '),/^This wine \(2 bottles\) → Ridge Monte Bello: 2024 × 2 \(on order\) \/\/ From the same producer \(1 bottle\) → Ridge Chardonnay Estate: 2023$/);
    if(r.own.none.length) bad.push('a Barolo lists '+r.own.none.join(' // ')+' as similar');
    want('best offer cell',r.offer.deal,/\$234\.99.*2022 at Good Shop.*Also \$299 for the 2021 at Dear Shop, \$150 for the 2020 at Case Shop \(6 bottles or more\).*Checked \d+ \w+ \d{4}\. Shipping/);
    want('old check is flagged',r.offer.over,/Checked \d+ \w+ \d{4}, so it may have changed/); want('undated price is flagged',r.offer.kase,/Date of this price not known/); want('nothing for sale',r.offer.none,/No US shop had it in stock.*Checked/); want('not looked up',r.offer.hand,/None looked up yet/);
    if(r.links.some(u=>!/^https:\/\//.test(u))||r.links.length!==4) bad.push('offer links: '+r.links.join(', '));
    want('suggested target says why',r.hint,/^Suggested: about 10% under the usual US price of \$270\. Change it/);
    want('saved target',r.saved.join(','),'1100,you'); want('line after saving',r.after,/^At or under target/); want('hint after saving',r.you,/^Set by you/); want('button after saving',r.chip2,'At or under target (2)');
    want('unsaved note kept',r.note,'half-written note'); want('a word is refused',r.junk.join(','),'1100,true'); want('a blank clears it',String(r.cleared),'null'); want('line without a target',r.lineCleared,/^\$95\.50 at Bad Link$/);
    /* readable in every theme state, and nothing wider than the card on a phone */
    for(const [mode,scheme,attr] of [['light','light',''],['system dark','dark',''],['data-theme dark','light','dark']]){ await o.p.emulateMedia({colorScheme:scheme});
      await o.fr.evaluate(a=>{ a?document.documentElement.setAttribute('data-theme',a):document.documentElement.removeAttribute('data-theme'); },attr); await sleep(200);
      const c=await o.fr.evaluate(()=>{ const rgb=c=>(c.match(/[\d.]+/g)||[]).map(Number), L=c=>{ const q=c.slice(0,3).map(v=>{ v/=255; return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4); }); return .2126*q[0]+.7152*q[1]+.0722*q[2]; };
        const bg=e=>{ for(;e;e=e.parentElement){ const c=rgb(getComputedStyle(e).backgroundColor); if(c.length===3||c[3]>.98) return c; } return [255,255,255]; };
        return ['.deal.ok','.deal.over','.buyline','.bcell .k','.bcell .hint','.ownt','.ownl li','.ownl .lnk','.offer a','.tgt .btn','#fdeal'].map(s=>{ const e=document.querySelector(s); if(!e) return [s,0]; const a=L(rgb(getComputedStyle(e).color)), b=L(bg(e)); return [s,(Math.max(a,b)+.05)/(Math.min(a,b)+.05)]; }); });
      c.forEach(([s,v])=>{ low=Math.min(low,v); if(v<4.5) bad.push(`${mode}: ${s} contrast ${v.toFixed(2)}:1 (< 4.5)`); }); }
    await o.p.emulateMedia({colorScheme:'light'}); await o.fr.evaluate(()=>document.documentElement.removeAttribute('data-theme'));
    for(const wd of [390,320]){ await o.p.setViewportSize({width:wd,height:844}); await sleep(200);
      const x=await o.fr.evaluate(()=>({page:document.documentElement.scrollWidth>innerWidth,out:[...document.querySelectorAll('.buy *,.buyline *')].filter(e=>{ const a=e.getBoundingClientRect(), b=e.closest('.wine').getBoundingClientRect(); return a.width&&(a.right>b.right+.5||a.left<b.left-.5); }).length}));
      if(x.page) bad.push(wd+'px: the page scrolls sideways'); if(x.out) bad.push(`${wd}px: ${x.out} parts hang out of a card`); }
    if(o.errs.length) bad.push('script errors: '+o.errs.slice(0,2).join(' | '));
  } finally { await o.p.close(); await ctx.close(); }
  /* the cellar cannot be read (signed out, or the Gist not connected): the list works and says nothing about bottles owned */
  const m=await mock(true); try{ await sleep(400); const e=await m.o.fr.evaluate(async()=>{ document.querySelector('#w-deal .head').click(); await new Promise(r=>setTimeout(r,120)); return {n:document.querySelectorAll('.wine').length,own:document.querySelectorAll('.own,.ownc').length,offer:!!document.querySelector('#w-deal .offer')}; });
    if(e.n!==5||e.own||!e.offer) bad.push('cellar not readable: '+JSON.stringify(e)+', want 5 wines with offers and nothing owned'); } finally { await m.o.p.close(); await m.ctx.close(); }
  put(t.key,'F51',!bad.length,bad.slice(0,6).join('; ')||`target, best offer and bottles owned right on ${Object.keys(F51_WINES).length} test wines; filter, saving, clearing and an unreadable cellar work; lowest contrast ${low.toFixed(1)}:1; fits at 390 and 320 px`);
}

/* ---------- static: shell, publish list, build & data hygiene (F19, F25, F28, F38) ---------- */
const GLOBAL_HYGIENE=(()=>{
  const bad=[];
  try{
    const rd=p=>JSON.parse(fs.readFileSync(path.join(SRC,p),'utf8'));
    const exp=rd('data/cellar-export.json'), mkt=rd('data/cellar-market.json'), crit=rd('tabs/cellar-critics.json'), bl=rd('tabs/cellar-blends.json'), wn=rd('tabs/cellar-windows.json'), seed=rd('tabs/seed.json');
    const rows=(exp.collections&&exp.collections.cellar)||[];
    const rids=new Set(rows.map(r=>r.id)), iws=new Set(rows.map(r=>String(r.data&&r.data.iWine)).filter(Boolean));
    if([...rids].some(id=>!(id in (mkt.prices||{})))||Object.keys(mkt.prices||{}).some(id=>!rids.has(id))) bad.push('cellar-market.json ID mismatch');
    if([...iws].some(iw=>!(iw in (crit.wines||{})))) bad.push('cellar-critics.json missing iWine');
    if([...iws].some(iw=>!(iw in (bl.wines||{})))) bad.push('cellar-blends.json missing iWine');
    if([...iws].some(iw=>!(iw in (wn.wines||{})))) bad.push('cellar-windows.json missing iWine');
    const chkU=(w,u)=>{ if(u&&!/^https?:\/\//i.test(String(u))) bad.push(`non-http URL in ${w}`); };
    Object.entries(crit.wines||{}).forEach(([iw,c])=>{ (c.src||[]).forEach(u=>chkU('critics',u)); (c.rv||[]).forEach(r=>chkU('critics.rv',r.u)); (c.old||[]).forEach(r=>chkU('critics.old',r.u)); });
    Object.entries(bl.wines||{}).forEach(([,b])=>(b.src||[]).forEach(u=>chkU('blends',u)));
    Object.values(wn.wines||{}).forEach(w=>(w.src||[]).forEach(u=>chkU('windows',u)));
    Object.entries(seed||{}).forEach(([,w])=>{ (w.sources||[]).forEach(s=>chkU('seed',s&&s.url)); ((w.age&&w.age.sources)||[]).forEach(s=>chkU('seed.age',s&&s.url)); });
  }catch(e){ bad.push('JSON read error: '+e.message); }
  return bad;
})();

/* F25 (CC-007): every cellar row has a researched market price or an explicit "none found" */
function checkCellarMarket(t){
  if(t.key!=='cellar') return;
  const f=[], rd=p=>{ try{ return JSON.parse(fs.readFileSync(path.join(SRC,p),'utf8')); }catch(e){ f.push(p+' unreadable: '+e.message); return null; } };
  const ex=rd('data/cellar-export.json'), mk=rd('data/cellar-market.json');
  let priced=0, none=0;
  if(ex&&mk){
    if(!mk.source||!mk.currency||!mk.date) f.push('cellar-market.json lacks source, currency or date');
    const P=mk.prices||{};
    for(const r of (ex.collections&&ex.collections.cellar)||[]){ const m=P[r.id];
      if(!m) f.push('no entry for '+r.id);
      else if(m.none){ if(!m.reason) f.push(r.id+': none without a reason'); else none++; }
      else if(!(+m.price>0)) f.push(r.id+': price is not a positive number'); else priced++; }
  }
  let html=''; try{ html=fs.readFileSync(path.join(ATLAS,t.file),'utf8'); }catch(e){}
  if(html.includes('/*@CELLAR_MARKET@*/null')||!/const MARKET=\{/.test(html)) f.push(t.file+' does not bundle the market prices (rebuild with tabs/build.js)');
  if(!html.includes('"Market value"')||!html.includes('Market ~')) f.push(t.file+' does not show Market beside Paid and a Market value total');
  put(t.key,'F28',/kmoney\(spent\)/.test(html)&&/kmoney\(mv\)/.test(html)&&/\(x\/1000\)\.toFixed\(1\)\+"K"/.test(html),'Paid and Market value tiles in $K with one decimal');
  put(t.key,'F25',!f.length,f.slice(0,6).join('; ')||`${priced} rows priced, ${none} marked no market data`);
}
/* F39 (CC-029): the Gmail purchase records stay out of the repo and the page (owner's choice, 29 Nov) */
function checkCellarPurchases(t){
  if(t.key!=='cellar') return;
  const f=[], cp=require('child_process');
  let gi=''; try{ gi=fs.readFileSync(path.join(SRC,'.gitignore'),'utf8'); }catch(e){ f.push('.gitignore unreadable'); }
  for(const p of ['data/cellar-orders.jsonl','data/cellar-purchases.json']){
    if(!gi.split(/\r?\n/).includes(p)) f.push(p+' is not in .gitignore');
    try{ if(cp.execSync('git ls-files -- '+p,{cwd:SRC,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()) f.push(p+' is tracked by git'); }catch(e){}
  }
  let html=''; try{ html=fs.readFileSync(path.join(ATLAS,t.file),'utf8'); }catch(e){}
  if(/const BUYS=\{/.test(html)||/"merchant":/.test(html)||/mail\.google\.com/.test(html)) f.push(t.file+' bundles purchase records from Gmail');
  put(t.key,'F39',!f.length,f.slice(0,6).join('; ')||'Gmail purchase records are kept out of the repo and the page; Paid is the CellarTracker price');
}
/* F53 (CC-042): the Savoie map */
async function checkSavoie(t,p,fr){
  if(t.key!=='savoie'){ put(t.key,'F53',null,'not the Savoie map'); return; }
  const r=await fr.evaluate(async()=>{ const bad=[], w=ms=>new Promise(r=>setTimeout(r,ms)), key=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const WANT=['Abymes','Apremont','Arbin','Ayze','Chautagne','Chignin','Chignin-Bergeron','Crépy','Cruet','Jongieux','Marignan','Marin','Montmélian','Ripaille','Saint-Jean-de-la-Porte','Saint-Jeoire-Prieuré','Frangy','Marestel','Monterminod','Monthoux','Seyssel'];
    const has=new Set(APPS.map(a=>key(a.n))), miss=WANT.filter(n=>!has.has(key(n))); if(miss.length) bad.push('crus missing: '+miss.join(', '));
    if(CH.length<60) bad.push(`${CH.length} producers, wants 60 or more`);
    const nodot=CH.filter((c,i)=>!svgMap.querySelector(`circle.chp[data-ch="${i}"]`)).map(c=>c.n); if(nodot.length) bad.push('no dot for '+nodot.slice(0,5).join(', '));
    const far=[]; REG.forEach(([k])=>{ openReg(k,false); const v=svgMap.getAttribute('viewBox').split(/[ ,]+/).map(Number); CH.forEach(c=>{ if(APPS[c.a].r===k&&!(c.xy[0]>=v[0]&&c.xy[0]<=v[0]+v[2]&&c.xy[1]>=v[1]&&c.xy[1]<=v[1]+v[3])) far.push(c.n); }); }); if(far.length) bad.push('dot outside its sector\'s view: '+far.slice(0,5).join(', '));
    /* the borders are INAO's, and land that may carry two names belongs to both crus */
    const noin=APPS.filter(a=>!a.gx&&a.k!=='allobroges').map(a=>a.n); if(noin.length) bad.push('no official outline: '+noin.join(', '));
    const ai=k=>APPS.findIndex(a=>a.k===k), sh=(x,y)=>APPS[ai(x)].sh.some(s=>s[0]===ai(y)); if(!sh('bergeron','chignin')||!sh('chignin','bergeron')||!sh('marestel','jongieux')||!sh('arbin','montmelian')) bad.push('crus on the same land do not say so');
    APPS.forEach((a,i)=>{ openApp(i,false); if(a.gx&&!svgMap.querySelector('#gFull .full')) bad.push('no outline drawn for '+a.n); if(!mapInfo.querySelector('.own-h')||!mapInfo.querySelector('.sbar')) bad.push('no owners or rock for '+a.n); });
    /* company-owned plots: drawn, clickable, and each producer says what its company owns or that none is on record */
    const own=CH.filter(c=>c.own), wrong=[]; if(own.length<30||PL.length<1000) bad.push(`${own.length} producers with ${PL.length} plots, wants 30 and 1,000`);
    CH.forEach((c,i)=>{ const p=[...svgMap.querySelectorAll(`#gOwn .plt[data-ch="${i}"]`)]; pin(i,false); const t=mapInfo.textContent; if(!!p.length!==!!c.own||!!c.own!==/Registered to/.test(t)||!c.own&&!/not found in register/.test(t)) wrong.push(c.n);
      if(p.length&&p.some(e=>getComputedStyle(e).fill!==getComputedStyle(svgMap.querySelector(`circle.chp[data-ch="${i}"]`)).fill)) wrong.push(c.n+' colours'); }); if(wrong.length) bad.push('plots and panel disagree: '+wrong.slice(0,4).join(', '));
    goHome(); $('#geoTog').click(); if(getComputedStyle($('#gGeo')).display==='none'||!svgMap.querySelector('#gGeo .geo')) bad.push('no geology map'); $('#geoTog').click();
    let many=0, noc=[], nos=[], nol=[];
    CH.forEach((c,ci)=>{ openApp(c.a,false); pin(ci,false); const li=[...mapInfo.querySelectorAll('ul.wsc li')], tx=mapInfo.textContent;
      if(li.some(x=>!(x.querySelector('.wn small')||{textContent:''}).textContent.trim())) noc.push(c.n);
      if(!li.length&&!/no professional critic/.test(tx)) nos.push(c.n);
      if(c.apps.length>1){ many++; if(mapInfo.querySelectorAll('.ma-list li[data-pinapp]').length!==c.apps.length||!mapInfo.querySelector('dl.tw')) nol.push(c.n);
        const o=c.apps.map(x=>x[0]).find(a=>a!==c.a); openApp(o,false); pin(ci,false); if(S.app!==o||!mapInfo.querySelector('.sub').textContent.startsWith(APPS[o].n)) nol.push(c.n+' leaves '+APPS[o].n); } });
    if(noc.length) bad.push('a score without its critic: '+noc.slice(0,4).join(', ')); if(nos.length) bad.push('no score and no word about it: '+nos.slice(0,4).join(', ')); if(nol.length) bad.push('several crus not listed or not kept: '+nol.slice(0,4).join(', '));
    goHome(); if(/vivino/i.test(document.documentElement.outerHTML)) bad.push('the page mentions Vivino');
    const q=$('#q'); q.value='Marestel'; q.dispatchEvent(new Event('input')); await w(300); const hit=[...document.querySelectorAll('#results [data-hit]')].find(e=>/Marestel/.test(e.textContent)&&!/Domaine/.test(e.textContent)); if(!hit) bad.push('Marestel cannot be searched');
    else { hit.click(); await w(400); if(S.app===null||APPS[S.app].k!=='marestel') bad.push('searching Marestel does not open it'); }
    q.value=''; q.dispatchEvent(new Event('input')); goHome(); return {bad,many,n:CH.length,a:APPS.length,s:CH.filter(c=>c.w.sc||c.w.sn).length,o:own.length,p:PL.length}; });
  put(t.key,'F53',!r.bad.length,r.bad.join('; ')||`all 21 official crus on INAO's outlines in ${r.a} areas, ${r.n} producers at their wineries, ${r.o} with ${r.p} company-owned plots, ${r.many} with wines from several crus, ${r.s} with named critics' scores`);
}
/* F54 (CC-043): California's wineries are drawn as their land and buildings, not as pins */
async function checkCaliforniaLand(t,p,fr){
  if(t.key!=='california'){ put(t.key,'F54',null,'not the California map'); return; }
  const r=await fr.evaluate(()=>{ const bad=[], n={land:0,likely:0,town:0,none:0}, size=()=>sizeMarks(Math.min(svgMap.clientWidth/vbCur[2],svgMap.clientHeight/vbCur[3])), vis=e=>!!e&&getComputedStyle(e).display!=='none'&&e.getClientRects().length>0;
    goHome(); setVB(homeVB(),false); size(); const early=[...svgMap.querySelectorAll('#gOwn .drawn')].length; if(early||vis(document.getElementById('gLand'))) bad.push('the whole-state view hides dots or draws land too small to see');
    const undrawn=[], pins=[], words=[], dash=[], click=[], label=[];
    CH.forEach((c,i)=>{ const L=c.land, dot=svgMap.querySelector(`circle.chp[data-ch="${i}"]`); goHome(); pin(i,false); setVB(fitBox(c.bb,.15),false); size(); const tx=mapInfo.textContent;
      if(!dot){ pins.push(c.n+' has no dot'); return; }
      if(!L){ n.none++; if(!vis(dot)||!/Not drawn\./.test(tx)) words.push(c.n); return; }
      const lands=[...svgMap.querySelectorAll(`.wl[data-ch="${i}"]`)], bld=svgMap.querySelector(`.wm[data-ch="${i}"]`);
      if(L.ha){ n.land++; if(L.h==='p') n.likely++; if(!lands.length||!lands.some(e=>vis(e)&&Math.max(e.getBoundingClientRect().width,e.getBoundingClientRect().height)>=20)) undrawn.push(c.n);
        if(!/Property/.test(tx)||!/It may own or rent more/.test(tx)||!/Matched because|Likely, not certain/.test(tx)||L.lb&&!mapInfo.querySelector('[data-landfly]')) words.push(c.n);
        if(L.h.includes('p')!==lands.some(e=>e.classList.contains('lk')&&getComputedStyle(e).strokeDasharray!=='none')) dash.push(c.n);
        unpin(); clickAt(lands[0]); if(S.sel!==i) click.push(c.n); }
      else { n.town++; if(!bld||!vis(bld)||!/only their building|works from a building/.test(tx)) undrawn.push(c.n); }
      if(bld){ if(vis(dot)) pins.push(c.n+' is still a dot'); const y=+svgMap.querySelector(`.lc[data-ch="${i}"]`).getAttribute('y'); if(!(y<=c.xy[1]+.02)) label.push(c.n); } else if(!vis(dot)) pins.push(c.n+' has neither dot nor building'); });
    if(n.land<180) bad.push(`${n.land} wineries with land, wants 180`);
    for(const [k,a] of Object.entries({'not drawn':undrawn,'pins':pins,'panel says nothing about the land':words,'likely land is not dashed, or certain land is':dash,'clicking the land does not open':click,'name sits on the building':label})) if(a.length) bad.push(k+': '+a.slice(0,5).join(', '));
    goHome(); return {bad,n}; });
  put(t.key,'F54',!r.bad.length,r.bad.join('; ')||`${r.n.land} of 200 wineries are drawn as their land, vines and buildings (${r.n.likely} dashed as likely), ${r.n.town} in town as their building; ${r.n.none} keeps its dot and says why`);
}
/* F49 (CC-037): My Cellar on the maps. A made-up cellar with wines on every map stands in for the real one, so the check
   does not depend on what the owner has today. */
const F49_ROWS=[['France','Burgundy','Côte de Beaune','Puligny-Montrachet 1er Cru','Domaine Leflaive','Domaine Leflaive Puligny-Montrachet 1er Cru Les Pucelles'],
  ['France','Burgundy','Côte de Nuits','La Tâche','Domaine de la Romanée-Conti','Domaine de la Romanée-Conti La Tâche'],
  ['France','Burgundy','Chablis','Chablis Grand Cru','William Fèvre','William Fèvre Chablis Grand Cru Les Clos'],
  ['France','Bordeaux','Médoc','Margaux','Château Palmer','Château Palmer'],
  ['France','Bordeaux','Médoc','Margaux','Château Rauzan-Ségla','Château Rauzan-Ségla'],
  ['France','Rhône','Northern Rhône','Hermitage','Domaine Jean-Louis Chave','Domaine Jean-Louis Chave Hermitage'],
  ['France','Rhône','Southern Rhône','Châteauneuf-du-Pape','Château de Beaucastel','Château de Beaucastel Châteauneuf-du-Pape'],
  ['France','Loire Valley','Anjou-Saumur','Saumur-Champigny','Clos Rougeard','Clos Rougeard Saumur-Champigny Les Poyeux'],
  ['France','Jura','','Arbois','Domaine Jacques Puffeney','Domaine Jacques Puffeney Arbois Trousseau'],
  ['France','Savoie','','Vin de Savoie Arbin','Domaine Louis Magnin','Domaine Louis Magnin Vin de Savoie Arbin Mondeuse'],
  ['Italy','Piedmont','Langhe','Barbaresco','Gaja','Gaja Barbaresco'],
  ['France','Burgundy','','Bourgogne','Domaine Leflaive','Domaine Leflaive Bourgogne Blanc'],
  ['Spain','La Rioja','','Rioja','R. López de Heredia','R. López de Heredia Rioja Viña Tondonia'],
  ['USA','California','Napa Valley','Napa Valley','Château Montelena','Château Montelena Cabernet'],
  ['USA','California','Sonoma County','Russian River Valley','Williams Selyem','Williams Selyem Zinfandel Bacigalupi Vineyard'],
  ['Lebanon','Bekaa Valley','','Bekaa Valley','Château Musar','Château Musar']]
  .map(([country,region,subRegion,appellation,producer,wine],i)=>({id:'t'+i,data:{country,region,subRegion,appellation,producer,wine,vintage:String(2010+i),qty:2,pending:i===3?1:0,iWine:'',size:'750ml',price:0}}));
async function checkCellarMap(browser,t,fam){
  if(!t.inShell){ put(t.key,'F49',null,'not in the shell yet'); return; }
  const bad=[]; let note='';
  const mock=async(mode,dark)=>{ const ctx=await browser.newContext({viewport:{width:1200,height:950},colorScheme:dark?'dark':'light'}); await serve(ctx,ATLAS,Object.keys(PAGES));
    await ctx.addInitScript(([rows,mode])=>{ if(window.parent!==window) return; const docs=n=>n==='cellar'?rows.map(d=>({id:d.id,data:()=>d.data})):[];
      const fns=[]; window.__newCellar=r=>{ rows=r; fns.forEach(f=>f()); };
      const db={collection:n=>({onSnapshot:(ok,no)=>{ const f=()=>mode==='denied'&&no?no({code:'permission-denied'}):ok({docs:docs(n)}); if(n==='cellar') fns.push(f); setTimeout(f,50); return ()=>{}; },add:async()=>{}}),doc:()=>({set:async()=>{}})};
      window.claude={use:async k=>k==='db'&&mode!=='nodb'?db:null}; },[F49_ROWS,mode]);
    return {ctx,o:await openTab(ctx,t)}; };
  const {ctx,o}=await mock('ok',true);
  try{
    if(!o.fr) bad.push('page did not load with the mock cellar');
    else if(fam==='list'){
      const r=await o.fr.evaluate(()=>document.getElementById('critics-data')?{rows:document.querySelectorAll('.vin.sub2').length,map:[...document.querySelectorAll('.acts button.lk')].map(b=>b.title)}:null);
      if(!r){ put(t.key,'F49',null,'not the My Cellar page'); return; }
      if(r.rows!==F49_ROWS.length||r.map.length!==F49_ROWS.length-1) bad.push(`${r.map.length} Map links on ${r.rows} rows, want one on each of the ${F49_ROWS.length-1} wines with a map`);
      await o.fr.evaluate(()=>[...document.querySelectorAll('.acts button.lk')].find(b=>/Palmer/.test(b.title)).click()); await sleep(3500);
      const hash=decodeURIComponent(o.p.url()); if(!/tab=bordeaux&place=ch~margaux~Château Palmer/.test(hash)) bad.push('the Map link went to '+hash.split('#')[1]);
      const f=o.p.frames().find(x=>x.url().includes('bordeaux.html')), s=f&&await f.evaluate(()=>({slot:document.querySelector('#mapInfo .mycel')?.textContent||'',top:svgMap.getBoundingClientRect().top,h:innerHeight}));
      if(!s||!/3 bottles/.test(s.slot)||!/2 bottles \+ 1 on order/.test(s.slot)) bad.push('the château opened from My Cellar does not list its bottles: "'+(s&&s.slot)+'"');
      if(s&&(s.top<0||s.top>s.h*.6)) bad.push('the map is not in view after the Map link (top at '+Math.round(s.top)+')');
      if(f){ await f.evaluate(()=>document.querySelector('#mapInfo .mc-row').click()); await sleep(600);
        const b=await o.fr.evaluate(()=>({q:document.getElementById('fq').value,n:document.querySelectorAll('.vin.sub2').length})); if(!/Palmer 2013/.test(b.q)||b.n!==1) bad.push(`a bottle in the panel opens My Cellar with "${b.q}", ${b.n} rows`); }
      /* a regional Burgundy opens its grower in a tab not loaded yet, with the bottle and the way back */
      await o.p.evaluate(()=>window.__showTab('cellar')); await o.fr.evaluate(()=>window.__openCellar('Bourgogne Blanc')); await o.fr.evaluate(()=>document.querySelector('.acts button.lk').click()); await sleep(5000);
      const g=o.p.frames().find(x=>x.url().includes('burgundy.html')), d=g&&await g.evaluate(()=>({n:document.getElementById('dwName').textContent,c:document.querySelector('#dwBody .mycel')?.textContent||'',b:!!document.querySelector('#dwBody .bk-btn')}));
      if(!d||d.n!=='Domaine Leflaive'||!/Bourgogne Blanc/.test(d.c)||!d.b) bad.push('a regional Burgundy does not open its grower with the bottle and a Back button: '+JSON.stringify(d));
      note='Map link on every wine with a map, opens the château and its bottles, and the bottle leads back';
    } else {
      await sleep(400);
      const s=await o.fr.evaluate(()=>window.__cellarMap&&window.__cellarMap.stats());
      const want=fam==='overview'?27:t.key==='burgundy'||t.key==='california'?4:t.key==='bordeaux'?5:2;   /* California's four are not on the Old World map */
      if(!s) bad.push('no cellar layer (build/cellar_map.js) on this page');
      else { if(s.bottles!==want||!s.pins.length) bad.push(`${s.bottles} bottles marked, want ${want}`); if(s.unplaced.join()!==(t.key==='burgundy'?'Domaine Leflaive':'')) bad.push('not on the map: '+s.unplaced.join(', '));
        const pin=async()=>{ await o.fr.evaluate(()=>document.querySelector('.mc-layer').scrollIntoView({block:'center'})); await sleep(150);
          return o.fr.evaluate(()=>{ const b=[...document.querySelectorAll('.mc-pin')].find(e=>{ if(e.style.display==='none') return false; const r=e.getBoundingClientRect(); return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('.mc-pin')===e; }); if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,n:+b.textContent}; }); };
        const box=await frameBox(o.p,t.key), vb=()=>o.fr.evaluate(()=>window.__ck.svgOf().getAttribute('viewBox')); await o.fr.evaluate(HELPERS);
        /* a drag that starts on a marker pans the map and opens nothing */
        const a=await pin(); if(!a) bad.push('no marker can be reached with the mouse');
        else { const v0=await vb(), h0=o.p.url(), x=box.x+a.x, y=box.y+a.y; await o.p.mouse.move(x,y); await o.p.mouse.down(); for(let i=1;i<=6;i++) await o.p.mouse.move(x-i*8,y+i*4); await o.p.mouse.up(); await sleep(250);
          const v1=await vb(); if(v1===v0) bad.push('a drag that starts on a marker does not pan the map'); if(o.p.url()!==h0) bad.push('a drag that starts on a marker opens its place');
          await o.p.mouse.move(x+60,y+90); await sleep(150); if(await vb()!==v1) bad.push('the map follows the mouse after a drag from a marker has ended');
          /* clicking markers ends at a place whose panel lists the bottles; a shared marker first goes to the appellation */
          let ok=false; for(let i=0;i<4&&!ok;i++){ const q=await pin(); if(!q) break; await o.p.mouse.click(box.x+q.x,box.y+q.y); await sleep(1100);
            const v=await vb(); await o.p.mouse.move(box.x+q.x+7,box.y+q.y+3); await sleep(80); if(await vb()!==v) bad.push('the map follows the mouse after a marker is clicked');
            ok=await o.fr.evaluate(()=>[...document.querySelectorAll('.mycel')].some(m=>m.querySelector('.mc-row[data-mcq],.mc-row[data-mcp]')&&/^(ch|c|pl|ow|vs)~/.test(m.parentElement.dataset.mc))); }
          if(!ok) bad.push('clicking a marker does not open a place that lists its bottles'); }
        const c=await o.fr.evaluate(()=>{ const L=c=>{ const m=(c.match(/[\d.]+/g)||[0,0,0]).slice(0,3).map(x=>{ x/=255; return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4); }); return .2126*m[0]+.7152*m[1]+.0722*m[2]; };
          const R=(e,b)=>{ const x=L(getComputedStyle(e).color), y=L(getComputedStyle(b||e).backgroundColor); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }, card=document.querySelector('.mycel'), q=card&&card.querySelector('.q'), p=document.querySelector('.mc-pin');
          return {card:card?R(card):0,q:q?R(q,card):0,pin:p?R(p):0}; });
        if(Math.min(c.card,c.q,c.pin)<4.5) bad.push('dark theme contrast below 4.5: '+JSON.stringify(c));
        const tg=await o.fr.evaluate(async()=>{ const b=document.querySelector('.mc-tog'), n=()=>document.querySelectorAll('.mc-pin').length, a=n(); b.click(); const off=n(), pr=b.getAttribute('aria-pressed'); b.click(); return {a,off,pr,back:n()}; });
        if(!tg.a||tg.off||tg.pr!=='false'||tg.back!==tg.a) bad.push('"My bottles" does not hide and show the markers: '+JSON.stringify(tg));
        /* the cellar changes while the atlas is open: a bottle that left loses its marker, a new one gets it */
        if(t.key==='bordeaux'){ await o.p.evaluate(r=>window.__newCellar(r),F49_ROWS.filter(d=>!/Palmer/.test(d.data.wine)).concat([{id:'new',data:Object.assign({},F49_ROWS[3].data,{producer:'Château La Fleur de Gay',wine:'Château La Fleur de Gay',appellation:'Pomerol',subRegion:'Libournais',qty:4,pending:0})}])); await sleep(300);
          const pl=await o.fr.evaluate(()=>window.__cellarMap.stats()), names=pl.pins.flatMap(q=>q.places).join(', '); if(pl.bottles!==6||/Palmer/.test(names)||!/Lafleur de Gay/.test(names)) bad.push('markers do not follow a change in the cellar: '+pl.bottles+' bottles at '+names); }
        note=`${want} test bottles marked in ${s.pins.length} markers; click, drag, panel list and "My bottles" work`; } }
    if(o.errs.length) bad.push('script errors: '+o.errs.slice(0,2).join(' | '));
  } finally { await o.p.close(); await ctx.close(); }
  /* the cellar cannot be read: nothing of it shows (one page of each kind of failure is enough) */
  const mode={bordeaux:'denied',oldworld:'nodb',burgundy:'denied'}[t.key];
  if(mode){ const m=await mock(mode,false); try{ const e=m.o.fr&&await m.o.fr.evaluate(()=>({pins:document.querySelectorAll('.mc-pin').length,tog:!!document.querySelector('.mc-tog:not([hidden])'),card:document.querySelectorAll('.mycel').length}));
    if(!e||e.pins||e.tog||e.card) bad.push(`cellar not readable (${mode}): ${JSON.stringify(e)}, want nothing shown`); } finally { await m.o.p.close(); await m.ctx.close(); } }
  put(t.key,'F49',!bad.length,bad.join('; ')||note);
}

/* F40: the CellarTracker push script (cellartracker/ct-push-prices.js) against a mock CellarTracker: by default it
   sets the store and purchase date from a receipt that clearly is that purchase; it never sets a date after the
   delivery date (CellarTracker refuses it); a save answered with 429 is checked against the export, not re-sent;
   a save CellarTracker refuses ("Validation Note") stops the run */
async function checkCtPush(browser,t){
  if(t.key!=='cellar') return;
  const f=[]; let code='';
  try{ code=fs.readFileSync(path.join(SRC,'cellartracker/ct-push-prices.js'),'utf8'); }catch(e){ put(t.key,'F40',false,'cellartracker/ct-push-prices.js unreadable'); return; }
  const H=['iWine','iPurchase','PurchaseDate','DeliveryDate','StoreName','Price','Quantity','Remaining','Size','Vintage','Wine'];
  const rows=[
    {iWine:'1',iPurchase:'11',PurchaseDate:'1/2/2026',DeliveryDate:'1/5/2026',StoreName:'Unknown',Price:'50',Quantity:'1',Remaining:'1',Size:'750ml',Vintage:'2020',Wine:'Test A',state:'delivered'},
    {iWine:'2',iPurchase:'22',PurchaseDate:'11/26/2026',DeliveryDate:'11/26/2026',StoreName:'KL Wine',Price:'80',Quantity:'2',Remaining:'2',Size:'750ml',Vintage:'2019',Wine:'Test B',state:'pending'},
    {iWine:'3',iPurchase:'33',PurchaseDate:'3/3/2026',DeliveryDate:'3/4/2026',StoreName:'Unknown',Price:'60',Quantity:'1',Remaining:'1',Size:'750ml',Vintage:'2018',Wine:'Test C',state:'delivered'}];
  const data={wines:{w1_750ml:{avg:50},w2_750ml:{avg:80},w3_750ml:{avg:60}},purchases:[
    {wine:'w1_750ml',qty:1,unit:50,date:'2026-01-01',merchant:'Ridge Vineyards'},
    {wine:'w2_750ml',qty:2,unit:80,date:'2026-11-27',merchant:'K&L Wine Auctions'},
    {wine:'w3_750ml',qty:1,unit:60,date:'2026-03-01',merchant:'Lincoln Fine Wines'}]};
  const posts=[]; let nextId=100;
  const form=r=>`<html><body><form action="purchase.asp" method="post"><input type="hidden" name="iWine" value="${r.iWine}"><input type="hidden" name="iPurchase" value="${r.iPurchase}"><input type="hidden" name="Action" value="Edit"><input type="hidden" name="Quantity" value="${r.Quantity}"><select name="Size"><option selected>${r.Size}</option></select><input type="radio" name="DeliveryState" value="delivered"${r.state==='delivered'?' checked':''}><input type="radio" name="DeliveryState" value="pending"${r.state==='pending'?' checked':''}><select name="StoreName"><option>KL Wine</option><option${r.StoreName==='Unknown'?' selected':''}>Unknown</option></select><input name="PurchaseDate" value="${r.PurchaseDate}"><input name="DeliveryDate" value="${r.DeliveryDate}"><input name="BottleCostCurrency" value="USD"><input name="BottleCost" value="${r.Price}"></form></body></html>`;
  const ctx=await browser.newContext();
  try{
    await ctx.route('https://www.cellartracker.com/**',async route=>{
      const req=route.request(), u=new URL(req.url());
      if(u.pathname==='/xlquery.asp') return route.fulfill({status:200,contentType:'text/plain',body:[H.join('\t'),...rows.map(r=>H.map(h=>r[h]).join('\t'))].join('\r\n')});
      if(u.pathname==='/purchase.asp'&&req.method()==='GET'){ const r=rows.find(x=>x.iPurchase===u.searchParams.get('iPurchase')); return route.fulfill({status:200,contentType:'text/html; charset=windows-1252',body:r?form(r):'<html><body>no such purchase</body></html>'}); }
      if(u.pathname==='/purchase.asp'&&req.method()==='POST'){
        const b=new URLSearchParams(req.postData()||''), id=b.get('iPurchase'); posts.push(id);
        const r=rows.find(x=>x.iPurchase===id);
        if(!r) return route.fulfill({status:200,contentType:'text/html',body:'<html><body>no such purchase</body></html>'});
        if(id==='33') return route.fulfill({status:200,contentType:'text/html',body:'<html><body><p>Validation Note: The delivery date cannot occur before the purchase date.</p>'+form(r)+'</body></html>'});
        Object.assign(r,{StoreName:b.get('StoreName'),PurchaseDate:b.get('PurchaseDate'),Price:b.get('BottleCost'),iPurchase:String(nextId++)});
        /* the real CellarTracker took two saves on 29 Nov and still answered 429: the first save here does the same */
        return route.fulfill(posts.length===1?{status:429,body:'Too Many Requests'}:{status:200,contentType:'text/html',body:'<html><body>saved</body></html>'});
      }
      return route.fulfill({status:200,contentType:'text/html',body:'<html><body>mock</body></html>'});
    });
    const p=await ctx.newPage();
    await p.goto('https://www.cellartracker.com/');
    await p.addScriptTag({content:code});
    const out=await p.evaluate(async d=>{
      CTP.timing(0,0); CTP.load(d);
      const pl=await CTP.plan();
      const byWine=Object.fromEntries(pl.map(x=>[x.iWine,{details:x.details,store:x.newStore,date:x.newDate}]));
      let refused=null; try{ await CTP.apply(pl,{}); }catch(e){ refused=String(e.message); }
      const res=await CTP.apply(pl,{confirm:'yes, update CellarTracker',gap:0});
      return {byWine,refused,res:{edited:res.edited,ok:res.ok,left:res.left,stopped:res.stopped}};
    },data);
    const A=out.byWine['1'], B=out.byWine['2'], C=out.byWine['3'];
    if(!A||!A.details||A.store!=='Ridge Vineyards'||A.date!=='1/1/2026') f.push('plan() did not set store and date from the matching receipt by default: '+JSON.stringify(A));
    if(!B||B.details||B.date!=='11/26/2026') f.push('plan() set a purchase date after the delivery date: '+JSON.stringify(B));
    if(!C||!C.details) f.push('plan() missed the third test record');
    if(!out.refused) f.push('apply() ran without the confirm phrase');
    if(posts.filter(x=>x==='11').length!==1) f.push('a save answered with 429 was re-sent or never sent ('+posts.join(',')+')');
    if(posts.includes('22')) f.push('a record with nothing to change was saved');
    const a=rows.find(r=>r.Wine==='Test A');
    if(a.StoreName!=='Ridge Vineyards'||a.PurchaseDate!=='1/1/2026') f.push('the mock record was not updated');
    if(!(out.res.ok===1&&out.res.edited===1&&out.res.left===1&&/refused/.test(out.res.stopped||''))) f.push('apply() did not report the 429-but-taken save as ok and stop on the refused save: '+JSON.stringify(out.res));
    await p.close();
  }catch(e){ f.push('mock run crashed: '+e.message.split('\n')[0]); }
  finally{ await ctx.close(); }
  put(t.key,'F40',!f.length,f.slice(0,4).join('; ')||'CT push sets store and date from a clear receipt by default, keeps dates on or before delivery, checks a 429 save instead of re-sending it, and stops on a refused save');
}
/* F55 (CC-044): the maps open before their heaviest layers are in, and nothing is missing once they are */
async function checkQuickOpen(browser,t,fr,fam){
  const bad=[]; let msg='';
  if(fam==='overview'){
    if(!t.inShell){ put(t.key,'F55',null,'not in the shell'); return; }
    /* the owner's slow open: a saved tab from before CC-044 took a plain visit straight to California (11 MB) */
    const ctx=await browser.newContext({viewport:{width:1300,height:850}}); await serve(ctx,ATLAS,Object.keys(PAGES)); const got=[];
    await ctx.addInitScript(()=>{ try{ localStorage.setItem('wine-atlas-tab','california'); }catch(e){} });
    const p=await ctx.newPage(); p.on('request',r=>{ const m=r.url().match(/\/(\w+)\.html/); if(m&&m[1]!=='index') got.push(m[1]); });
    try{ await p.goto('http://atlas.local/index.html',{waitUntil:'load'}); await sleep(1200);
      const cur=await p.evaluate(()=>{ const b=document.querySelector('nav [aria-selected="true"]'); return b&&b.dataset.tab; });
      if(cur!=='oldworld') bad.push(`a fresh open starts on ${cur}, want Old World`);
      const more=[...new Set(got)].filter(k=>k!=='oldworld'); if(more.length) bad.push('a fresh open also downloads '+more.join(', ')); }
    finally{ await ctx.close(); }
    msg='a fresh open starts on Old World with no other map downloaded, even with California saved as the last tab';
  } else {
    /* everything arrived */
    const q=await fr.evaluate(()=>{ const u=[...document.querySelectorAll('#gUnk .unk')], st=window.__osmStats?window.__osmStats():{};
      return {ready:!!window.__waReady, wait:!!st.waiting, left:document.querySelectorAll('script[type="text/plain"]').length, n:u.length,
        empty:u.filter(p=>!p.getAttribute('d')&&(typeof B==='undefined'||B.unk[p.dataset.k])).map(p=>p.dataset.k), bare:u.length&&!u.some(p=>p.getAttribute('d')), odd:u.filter(p=>/NaN|undefined/.test(p.getAttribute('d')||'')).length,
        hatch:u.length&&/#hatch\b/.test(getComputedStyle(u[0]).fill)?'plain':u.length&&/#hatchU/.test(getComputedStyle(u[0]).fill)?(document.getElementById('hatchU')?'ok':'missing'):'none',
        towns:typeof OSMB!=='undefined'?OSMB.P.length:-1}; });
    if(!q.ready) bad.push('no ready signal'); if(q.wait) bad.push('the base map never arrived'); if(q.left) bad.push(q.left+' text blocks left in the page');
    if(q.bare) bad.push('no vineyard with no named owner is drawn'); if(q.empty.length) bad.push('no vineyard drawn for '+q.empty.slice(0,5).join(', ')); if(q.odd) bad.push(q.odd+' broken vineyard shapes');
    if(q.hatch==='plain'||q.hatch==='missing') bad.push('the hatching of vineyards with no named owner lost its pattern'); if(q.towns===0) bad.push('no town names in the base map');
    /* the same page with the heavy layers held back */
    if(t.inShell){
      const ctx=await browser.newContext({viewport:{width:1300,height:850}}); await serve(ctx,ATLAS,Object.keys(PAGES));
      const h=fs.readFileSync(path.join(ATLAS,t.file),'utf8'), i=h.indexOf('</script>',h.indexOf('window.__waReady=1'))+9; let first=0;
      if(i>9){ first=i; await ctx.route('**/'+t.file,r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:h.slice(0,i)+'<img src="__never__.png" alt="" width="1" height="1"></body></html>'})); await ctx.route('**/__never__.png',()=>{}); }
      const p=await ctx.newPage(), errs=[]; p.on('pageerror',e=>errs.push(e.message));
      try{ await p.goto('http://atlas.local/index.html#tab='+t.key,{waitUntil:'commit'}); let f2=null, up=false;
        for(let k=0;k<60&&!up;k++){ await sleep(150); f2=p.frames().find(f=>f.url().includes(t.file))||null;
          up=await p.evaluate(k=>{ const f=document.getElementById('f-'+k), l=document.getElementById('loading'); return !!(f&&f.dataset.loaded&&(!l||l.hidden)); },t.key).catch(()=>false); }
        if(!up||!f2) bad.push('"Loading" stays until the heavy layers are in');
        else { await sleep(500);
          const e=await f2.evaluate(async()=>{ const o=[], w=ms=>new Promise(r=>setTimeout(r,ms)); if(!document.querySelectorAll('#svgMap .aoc,#svgMap .cellp').length) o.push('no areas drawn');
            const i=document.getElementById('q'); i.value='cha'; i.dispatchEvent(new Event('input',{bubbles:true})); await w(400); if(!document.querySelectorAll('#results button,#cards *,#villages *').length) o.push('search finds nothing'); i.value=''; i.dispatchEvent(new Event('input',{bubbles:true}));
            const v=svgMap.getAttribute('viewBox'), n=mapInfo.innerText; if(typeof openApp==='function'&&typeof APPS!=='undefined'){ openApp(0,true); await w(700); if(mapInfo.innerText===n&&svgMap.getAttribute('viewBox')===v) o.push('opening an area does nothing'); }
            return o; }).catch(x=>['crashed: '+x.message.split('\n')[0]]);
          e.forEach(x=>bad.push('before the heavy layers are in: '+x)); if(errs.length) bad.push('before the heavy layers are in: '+errs[0]); }
      } finally{ await ctx.close(); }
      msg=`works after the first ${(first/1e6).toFixed(1)} of ${(h.length/1e6).toFixed(1)} million characters; then ${q.n?q.n+' vineyard shapes and ':''}the base map with ${q.towns} place names arrive`;
    } else msg='all layers in';
  }
  put(t.key,'F55',!bad.length,bad.slice(0,6).join('; ')||msg);
}
function checkStatic(t,fam){
  const f=[];
  if(!t.inShell) f.push('not in index.html PAGES (add the tab in build_rel.py)');
  else { if(TOPBAR.includes(t.key)&&!NAV.includes(t.key)) f.push('no nav button'); if(!TOPBAR.includes(t.key)&&NAV.includes(t.key)) f.push('has a top-bar button but is not in TOP (CC-014, CC-041: only Old World, California, My Cellar and Wines to Try)'); if(!TITLE[t.key]) f.push('no TITLE entry'); }
  if(t.key!=='index'&&!PRIMER.includes(t.file)) f.push(`${t.file} is not in PRIMER.md's publish list`);
  if(fam==='region'&&!BUILD_REL.includes(t.key)) f.push(`build_rel.py does not build or register ${t.key}`);
  put(t.key,'F19',!f.length,f.join('; ')||'in the shell, the publish list and the build');

  /* F38: template marker & cross-dataset hygiene */
  const f38=[...GLOBAL_HYGIENE];
  try{
    const s=fs.readFileSync(path.join(ATLAS,t.file),'utf8');
    for(const m of ['/*@WINES_SEED@*/','/*@CELLAR_MARKET@*/null','/*@CELLAR_SNAP@*/null','/*@REGION_BASE_CSS@*/','/*@SHARED_TAB_CSS@*/','<!--DATA-->','%%TITLE%%','%%NAME%%']){
      if(s.includes(m)) f38.push(`unreplaced marker ${m} in ${t.file}`);
    }
  }catch(e){ f38.push(t.file+' unreadable'); }
  put(t.key,'F38',!f38.length,f38.slice(0,4).join('; ')||'clean build markers and 1:1 JSON dataset / https URL hygiene');
}

(async()=>{
  const browser=await chromium.launch();
  const fams={};
  let nextIdx=0;
  const runOne=async(ctx,phone,t)=>{
    let o;
    try{ o=await openTab(ctx,t); }catch(e){ put(t.key,'F00',false,'failed to open: '+e.message); console.log(`checked ${t.key} … failed`); return; }
    if(!o.fr){ put(t.key,'F00',false,'page never loaded in the shell frame'); await o.p.close(); console.log(`checked ${t.key} … failed`); return; }
    const fam=await family(o.fr); fams[t.key]=fam;
    try{
      if(fam==='region'){ await checkRegion(t,o.p,o.fr); await checkSavoie(t,o.p,o.fr); await checkCaliforniaLand(t,o.p,o.fr); }
      else if(fam==='burgundy') await checkBurgundy(t,o.p,o.fr);
      else if(fam==='overview'){ await checkOverview(t,o.p,o.fr); if(t.inShell) await checkTabLoad(browser,t); }
      else if(fam==='list'){ await checkCellar(browser,t,o.fr); await checkCellarOffline(browser,t,o.fr); await checkWines(browser,t,o.fr); await checkShortlist(browser,t,o.fr); await checkCtPush(browser,t); }
      if(fam==='region'||fam==='burgundy'||fam==='overview'){ await checkNav(t,o.p,o.fr,fam); await checkFill(t,o.p,o.fr,fam); await checkLabels(t,o.p,o.fr,fam); }
    }catch(e){ put(t.key,'F00',false,`check crashed (${fam}): ${e.message.split('\n')[0]}`); }
    if(fam==='region'||fam==='burgundy'||fam==='overview') try{ await checkQuickOpen(browser,t,o.fr,fam); }catch(e){ put(t.key,'F55',false,'check crashed: '+e.message.split('\n')[0]); }
    if(fam!=='unknown') try{ await checkCellarMap(browser,t,fam); }catch(e){ put(t.key,'F49',false,'check crashed: '+e.message.split('\n')[0]); }
    checkStatic(t,fam); checkCellarMarket(t); checkCellarPurchases(t);
    put(t.key,'F00',fam!=='unknown'&&!o.errs.length,fam==='unknown'?'page fits no known contract (see rules.js)':o.errs.length?`script errors: ${o.errs.slice(0,3).join(' | ')}`:`loads cleanly (${fam} page)`);
    /* F47 desktop part (AG-002): on multi-worker desktop, if the first rescuing worker dies mid-rescue,
       fallback() must immediately fail over to a surviving sibling worker without waiting 4 s or hanging */
    let f47Desk=null;
    if(fam==='region'||fam==='burgundy'){
      f47Desk=await o.fr.evaluate(async()=>{
        if(!window.__osmStats||!window.__osmFallback||window.__osmStats().workers<2) return null;
        const t0=performance.now();
        window.__osmFallback({failFirst:true});
        for(let i=0;i<20;i++){ await new Promise(r=>setTimeout(r,120)); if(window.__osmMode()==='page') break; }
        const ms=Math.round(performance.now()-t0), mode=window.__osmMode(), L=typeof OSMB!=='undefined'&&!!OSMB.L;
        if(mode==='page'){ try{ window.__osmRefresh(true); }catch(e){} await new Promise(r=>setTimeout(r,400)); }
        return {ok:mode==='page'&&L&&ms<3000&&window.__osmStats().canvasMB>0, mode, L, ms, mb:window.__osmStats().canvasMB};
      }).catch(()=>({ok:false,err:'desktop failFirst check crashed'}));
    }
    await o.p.close();
    if(fam==='region'||fam==='burgundy'||fam==='overview'){ try{ const q=await openTab(phone,t); if(q.fr){ await checkFill(t,q.p,q.fr,fam,'phone 390×844');
        /* F46 (CC-034 + AG-001): phone memory invariants — 1 worker, freed OSMB.L & data script DOM,
           bounded canvas memory (no BARE copies, unused buffers released), and tab-switch suspend/resume */
        if(fam!=='overview'){
          const m0=await q.fr.evaluate(()=>{
            const st=window.__osmStats?window.__osmStats():null;
            return st?{workers:st.workers,canvasMB:st.canvasMB,suspended:st.suspended,osmbLNull:(typeof OSMB==='undefined'||OSMB.L===null),bundles:document.querySelectorAll('script[data-wa-bundle]').length}:null;
          }).catch(()=>null);
          if(!m0){ put(t.key,'F46',null,'no base map stats on this page'); }
          else {
            const bad=[];
            if(m0.workers>1) bad.push(`workers=${m0.workers} (want <=1)`);
            if(m0.workers>=1&&!m0.osmbLNull) bad.push('main-thread OSMB.L not freed after worker init');
            if(m0.bundles>0) bad.push(`${m0.bundles} data <script> bundle node(s) still in DOM`);
            if(m0.canvasMB>30) bad.push(`canvasMB=${m0.canvasMB} MB (want <=30 MB)`);
            if(t.inShell){
              await q.p.evaluate(()=>{ if(window.__showTab) window.__showTab('oldworld'); });
              await sleep(250);
              const mHid=await q.fr.evaluate(()=>window.__osmStats?window.__osmStats():null).catch(()=>null);
              if(!mHid||!mHid.suspended||mHid.canvasMB>0) bad.push(`hidden tab did not suspend (suspended=${mHid&&mHid.suspended}, canvasMB=${mHid&&mHid.canvasMB})`);
              await q.p.evaluate(k=>{ if(window.__showTab) window.__showTab(k); },t.key);
              await sleep(1400);
              const mRes=await q.fr.evaluate(()=>window.__osmStats?window.__osmStats():null).catch(()=>null);
              if(!mRes||mRes.suspended||!(mRes.canvasMB>0)) bad.push(`tab did not resume (suspended=${mRes&&mRes.suspended}, canvasMB=${mRes&&mRes.canvasMB})`);
            }
            put(t.key,'F46',!bad.length,bad.length?bad.join('; '):`phone: ${m0.workers} worker, ${m0.canvasMB} MB canvas, OSMB.L/DOM freed, suspend→0 MB→resume ok`);
            /* F47 (CC-035 + AG-002): a worker that fails after OSMB.L was freed hands its copy back, and the page paints
               the base map itself; on multi-worker desktop, a worker dying mid-rescue fails over immediately to a sibling */
            if(m0.workers>=1){
              const ok=await q.fr.evaluate(()=>typeof window.__osmFallback==='function').catch(()=>false);
              if(!ok) put(t.key,'F47',false,'no __osmFallback hook on this page');
              else {
                await q.fr.evaluate(()=>window.__osmFallback());
                let st=null; for(let i=0;i<30;i++){ await sleep(200); st=await q.fr.evaluate(()=>({mode:window.__osmMode(),L:typeof OSMB!=='undefined'&&!!OSMB.L})).catch(()=>null); if(st&&st.mode==='page') break; }
                await q.fr.evaluate(()=>window.__osmRefresh(true)).catch(()=>{}); await sleep(600);
                const mb=await q.fr.evaluate(()=>window.__osmStats().canvasMB).catch(()=>0);
                const phoneOk=!!(st&&st.mode==='page'&&st.L&&mb>0);
                const deskOk=!f47Desk||f47Desk.ok;
                const deskMsg=f47Desk?(f47Desk.ok?`; desktop mid-rescue failover ${f47Desk.ms} ms ok`:`; desktop mid-rescue failover failed (${JSON.stringify(f47Desk)})`):'';
                put(t.key,'F47',phoneOk&&deskOk,st?`phone fallback: mode=${st.mode}, L=${st.L}, canvas ${mb} MB${deskMsg}`:'fallback check crashed');
              }
            }
          }
        } } await q.p.close(); }catch(e){ put(t.key,'F02',false,'phone check crashed: '+e.message.split('\n')[0]); } }
    try{ await checkDeepLink(ctx,t,fam); }catch(e){ put(t.key,'F18',false,'deep link check crashed: '+e.message.split('\n')[0]); }
    /* rules that apply to this family but have no result yet count as n/a */
    RULES.filter(r=>r.on.includes('*')||r.on.includes(fam)).forEach(r=>{ if(!results.some(x=>x.tab===t.key&&x.rule===r.id)) put(t.key,r.id,null,'not checked on this page type yet'); });
    const mine=results.filter(x=>x.tab===t.key); console.log(`checked ${t.key} (${fam}): ${mine.filter(x=>x.status==='pass').length} pass, ${mine.filter(x=>x.status==='fail').length} fail`);
  };
  const nWorkers=Math.min(JOBS,todo.length);
  await Promise.all(Array.from({length:nWorkers},async()=>{
    const ctx=await browser.newContext({viewport:{width:1400,height:900}});
    await serve(ctx,ATLAS,Object.keys(PAGES));
    await ctx.addInitScript(CANVAS_HOOK); await ctx.addInitScript(HELPERS);
    const phone=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    await serve(phone,ATLAS,Object.keys(PAGES)); await phone.addInitScript(HELPERS);
    try{
      while(nextIdx<todo.length){
        const t=todo[nextIdx++];
        await runOne(ctx,phone,t);
      }
    } finally { await ctx.close(); await phone.close(); }
  }));
  await browser.close();

  /* sort results deterministically by tab order then rule order */
  const tabOrd=Object.fromEntries(todo.map((t,i)=>[t.key,i]));
  const ruleOrd=Object.fromEntries(RULES.map((r,i)=>[r.id,i]));
  results.sort((a,b)=>(tabOrd[a.tab]??999)-(tabOrd[b.tab]??999)||(ruleOrd[a.rule]??999)-(ruleOrd[b.rule]??999));

  /* report */
  const when=new Date().toISOString().replace('T',' ').slice(0,16)+' UTC';
  let md=`# Wine Atlas feedback check\n\nRun ${when} on \`${path.relative(SRC,ATLAS)||'.'}/\`${QUICK?' (quick: labels skipped)':''}. `
    +`Rules are in \`build/check/rules.js\`; each names the request it comes from.\n\n`;
  const fails=results.filter(r=>r.status==='fail');
  md+=fails.length?`**${fails.length} failures** across ${new Set(fails.map(f=>f.tab)).size} tabs.\n\n`:'**Everything passes.**\n\n';
  md+='| Rule | What the owner asked for | '+todo.map(t=>t.key).join(' | ')+' |\n|---|---|'+todo.map(()=>'---').join('|')+'|\n';
  RULES.forEach(r=>{ md+=`| ${r.id} | ${r.what} | `+todo.map(t=>{ const x=results.filter(y=>y.tab===t.key&&y.rule===r.id); if(!x.length) return '–'; return x.some(y=>y.status==='fail')?'**FAIL**':x.every(y=>y.status==='n/a')?'n/a':'pass'; }).join(' | ')+' |\n'; });
  md+='\n## Failures\n\n'+(fails.length?fails.map(f=>`- **${f.tab} · ${f.rule}** (${RULES.find(r=>r.id===f.rule).src}): ${f.detail}`).join('\n'):'None.')+'\n';
  md+='\n## Passes and notes\n\n'+results.filter(r=>r.status!=='fail').map(f=>`- ${f.tab} · ${f.rule} · ${f.status}: ${f.detail}`).join('\n')+'\n';
  fs.mkdirSync(OUT,{recursive:true});
  fs.writeFileSync(path.join(OUT,'report.md'),md);
  fs.writeFileSync(path.join(OUT,'report.json'),JSON.stringify({when,dir:ATLAS,families:fams,results},null,1));
  console.log(`\n${fails.length?fails.length+' FAILURES':'ALL PASS'}  ·  report: ${path.join(OUT,'report.md')}`);
  fails.forEach(f=>console.log(`  ${f.tab} ${f.rule}: ${f.detail.slice(0,220)}`));
  process.exit(fails.length?1:0);
})();
