/* "Want to try" stars. Each cuvée in the producer panel gets a ☆; starring it adds the wine to the
   Wines to Try list, which lives in the same artifact's database (collection "wines"), tagged with
   the atlas it came from, and the star is simply "this wine is on that list". Un-starring removes
   the entry, unless it has a note or is marked tried, in which case it stays on the list (starred:
   false). A star's ageing window shows once Claude has researched it (field "age" on the entry).
   In the tabbed artifact the page runs in a frame and borrows the parent's runtime (window.__cl).
   Runs after apply41.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
/* the star button in each wine row */
rep("            return `<li><span class=\"wn\">${esc(nm)}${mono?`<span class=\"mono\">Monopole</span>`:\"\"}</span>${wineLinks(name,w[0])}</li>`;",
    "            return `<li>${starBtn(name,w[0])}<span class=\"wn\">${esc(nm)}${mono?`<span class=\"mono\">Monopole</span>`:\"\"}${starAge(name,w[0])}</span>${wineLinks(name,w[0])}</li>`;");
/* the panel button */
rep(`      <button class="chip" type="button" data-tier="1" aria-pressed="true">Accessible</button>
    </div>`,`      <button class="chip" type="button" data-tier="1" aria-pressed="true">Accessible</button>
    </div>
    <button class="chip starbtn" type="button" id="starOpen" hidden>★ Starred <span id="starN">0</span></button>`);
rep("function closeDom(){",`/* ---------- want-to-try stars ---------- */
const STARS={}, WDOC={}; let starDb=null, starCan=false;
const CL=()=>window.__cl||window.claude;
const ATLAS_NAME=ALLREG.indexOf("chablis")>=0?"Chablis Atlas":"Burgundy Atlas";
const ATLAS_TAB=ALLREG.indexOf("chablis")>=0?"chablis":"burgundy";
/* the wine's colour, from the climat it is matched to */
function starCat(p,w){ const blanc=/\bblanc\b/i.test(w);
  for(const d of DATA){ if(!d.p.some(x=>x[0]===p)) continue; const cl=CLIM[d.s]||{};
    for(const x of [...(cl.g||[]),...(cl.p||[])]){ if(wineOf(p,d.s,x[0])===w){ const c=colourOfClimat(d.s,x[0]); return c==="w"?"White":c==="r"?"Red":blanc?"White":"Red"; } } }
  return ATLAS_TAB==="chablis"||blanc?"White":"Red"; }
function starId(p,w){ const s=p+"|"+wclean(w); let a=5381,b=52711; for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i); a=(a*33)^c; b=(b*31)^c; a|=0; b|=0; }
  return "s"+(a>>>0).toString(36)+(b>>>0).toString(36); }
function starBtn(p,w){ const id=starId(p,w), on=!!STARS[id];
  if(!starCan&&!on) return "";
  return \`<button type="button" class="wstar\${on?" on":""}" data-star="\${id}" data-sp="\${esc(p)}" data-sw="\${esc(w)}" aria-pressed="\${on}" \${starCan?"":"disabled"} title="\${on?"On your want-to-try list":"Add to your want-to-try list"}" aria-label="\${on?"Remove from":"Add to"} want-to-try: \${esc(p)} \${esc(wclean(w))}">\${on?"★":"☆"}</button>\`; }
function starAge(p,w){ const s=STARS[starId(p,w)]; return s&&s.age&&s.age.years?\`<span class="wage" title="\${esc(s.age.basis||"")}">ages \${esc(s.age.years)}</span>\`:""; }
function refreshStars(){
  const n=Object.keys(STARS).length, b=$("#starOpen"); if(b){ b.hidden=!(n||starCan); $("#starN").textContent=n; }
  document.querySelectorAll("#dwBody [data-star]").forEach(x=>{ const on=!!STARS[x.dataset.star]; x.classList.toggle("on",on); x.textContent=on?"★":"☆"; x.setAttribute("aria-pressed",String(on)); });
  if($("#drawer").classList.contains("open")&&$("#drawer").dataset.mode==="stars") openStarred(true);
}
async function toggleStar(btn){
  if(!starDb||!starCan) return; const id=btn.dataset.star; btn.disabled=true;
  const cur=WDOC[id], ref=starDb.doc("wines/"+(cur?cur._id:id));
  /* an entry is deleted on un-star only if the star made it and nothing has been added to it since */
  try{ if(STARS[id]){ if(!cur.source||cur.researched||(cur.myNote||"").trim()||cur.status==="tried") await ref.update({starred:false}); else await ref.delete(); }
       else if(cur) await ref.update({starred:true});
       else { const p=btn.dataset.sp, w=wclean(btn.dataset.sw), cat=starCat(p,btn.dataset.sw);
         await ref.set({name:p+" "+w, producer:p, wine:w, category:cat, status:"to-try", researched:false, starred:true,
           order:Date.now()/1e9, addedAt:new Date().toISOString(), source:{atlas:ATLAS_NAME, tab:ATLAS_TAB, producer:p, wine:w}}); } }
  catch(e){ btn.title="That could not be saved"+(e&&e.code==="not_granted"?": this view is read-only.":". Try again in a moment."); }
  btn.disabled=false;
}
function openStarred(keep){
  const list=Object.entries(STARS).map(([id,s])=>Object.assign({id},s)).sort((a,b)=>(a.producer||"").localeCompare(b.producer||"")||(a.wine||"").localeCompare(b.wine||""));
  $("#drawer").dataset.mode="stars"; $("#dwName").textContent="Starred cuvées"; $("#drawer .dw-kick").textContent=ATLAS_NAME;
  let h=list.length?\`<ul class="wlist starlist">\`+list.map(s=>\`<li>\${starCan?\`<button type="button" class="wstar on" data-star="\${s.id}" data-sp="\${esc(s.producer)}" data-sw="\${esc(s.wine)}" aria-pressed="true" title="Remove from your want-to-try list">★</button>\`:""}<span class="wn"><b>\${esc(s.wine)}</b> <button type="button" class="slink" data-dom="\${esc(s.producer)}">\${esc(s.producer)}</button>\${s.age&&s.age.years?\`<span class="wage" title="\${esc(s.age.basis||"")}">ages \${esc(s.age.years)}</span>\`:""}</span>\${wineLinks(s.producer,s.wine)}</li>\`).join("")+\`</ul>\`
    :\`<p class="empty">No cuvées starred yet. Open any producer and tap ☆ beside a wine to add it.</p>\`;
  h+=\`<p class="dw-note">Starred wines are on your Wines to Try list, tagged with this atlas. Ask Claude to research any of them (including how long it ages) and the details appear there.</p>\`;
  $("#dwBody").innerHTML=h; if(!keep){ $("#dwBody").scrollTop=0; lastFocus=document.activeElement;
    $("#drawer").classList.add("open"); $("#drawer").setAttribute("aria-hidden","false"); $("#scrim").classList.add("open"); $("#dwClose").focus(); }
}
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#dwBody [data-star]"); if(b){ e.preventDefault(); toggleStar(b); return; }
  if(e.target.closest&&e.target.closest("#starOpen")) openStarred();
  const d=e.target.closest&&e.target.closest("#dwBody .slink[data-dom]"); if(d){ e.preventDefault(); openDom(d.dataset.dom,d); } });
/* the Wines to Try tab asks for a producer by name */
window.__openProducer=n=>{ if(W[n]) openDom(n,null); };
(async()=>{ try{
  const cl=CL(); if(!cl||!cl.use) return;
  const [db,user]=await Promise.all([cl.use("db"),cl.use("user")]);
  if(!db) return; starDb=db;
  try{ const w=user&&user.can?await user.can("data.write"):null; starCan=w===null||w===undefined?!!(user&&(await user.canEdit())):!!w; }catch(e){ starCan=false; }
  db.collection("wines").onSnapshot(snap=>{ [STARS,WDOC].forEach(o=>Object.keys(o).forEach(k=>delete o[k]));
    /* an entry is tied to an atlas wine by "source" (starred here) or "atlasLink" (added on the list, matched to the atlas) */
    snap.docs.forEach(d=>{ const x=d.data()||{}, l=x.source||x.atlasLink; if(!l||!l.producer||!l.wine) return; const sid=starId(l.producer,l.wine);
      WDOC[sid]=Object.assign({_id:d.id},x); if(x.starred!==false) STARS[sid]=Object.assign({},x,{wine:l.wine,producer:l.producer}); }); refreshStars(); },()=>{});
  refreshStars();
}catch(e){} })();
function closeDom(){`);
/* the drawer's own title is reset whenever a producer opens */
rep(`  $("#dwName").textContent=name;`,`  $("#dwName").textContent=name; $("#drawer").dataset.mode="dom";`);
rep(".wl{display:inline-flex;",`.wstar{flex:none;background:none;border:0;padding:0 2px;margin-right:4px;font-size:16px;line-height:1;color:var(--ink-3);cursor:pointer}
.wstar.on{color:var(--cru-2)}
.wlist li:has(.wstar)::before{display:none}
.wlist li:has(.wstar){padding-left:0}
.wstar:disabled{cursor:default}
.wstar:hover:not(:disabled){color:var(--accent)}
.wlist li .wstar+.wn{flex:1}
.wage{display:inline-block;margin-left:6px;font-family:var(--font-data);font-size:10.5px;color:var(--ink-3);white-space:nowrap}
.starbtn{margin-left:auto}
.slink{background:none;border:0;padding:0;font:inherit;color:var(--ink-2);text-decoration:underline;text-decoration-color:var(--line);cursor:pointer}
.starlist .wn b{font-weight:500}
.wl{display:inline-flex;`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply42 done");
