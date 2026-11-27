/* "Want to try" stars. Each cuvée in the producer panel gets a ☆ that the atlas's owner (or an
   editor) can turn ★; stars are kept in the atlas's own database (collection "stars": everyone
   who can open the atlas sees them, only editors change them) and listed in a "Starred" panel
   opened from the filter bar. Copying them into the Wines to Try page is a separate, later step;
   a star's ageing window shows once Claude has researched it (field "age" on the star).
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
const STARS={}; let starDb=null, starCan=false;
const ATLAS_NAME=ALLREG.indexOf("chablis")>=0?"Chablis Atlas":"Burgundy Atlas";
const ATLAS_URL=ALLREG.indexOf("chablis")>=0?"https://claude.ai/artifact/KFCUYhMYWP3xYMV8p2A7CQ":"https://claude.ai/artifact/8eZ1U8fJPfyLVs4zmQpuVc";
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
  try{ if(STARS[id]) await starDb.doc("stars/"+id).delete();
       else await starDb.doc("stars/"+id).set({producer:btn.dataset.sp, wine:wclean(btn.dataset.sw), atlas:ATLAS_NAME, atlasUrl:ATLAS_URL, addedAt:new Date().toISOString()}); }
  catch(e){ btn.title="That could not be saved"+(e&&e.code==="not_granted"?": this view is read-only.":". Try again in a moment."); }
  btn.disabled=false;
}
function openStarred(keep){
  const list=Object.entries(STARS).map(([id,s])=>Object.assign({id},s)).sort((a,b)=>(a.producer||"").localeCompare(b.producer||"")||(a.wine||"").localeCompare(b.wine||""));
  $("#drawer").dataset.mode="stars"; $("#dwName").textContent="Starred cuvées"; $("#drawer .dw-kick").textContent=ATLAS_NAME;
  let h=list.length?\`<ul class="wlist starlist">\`+list.map(s=>\`<li>\${starCan?\`<button type="button" class="wstar on" data-star="\${s.id}" data-sp="\${esc(s.producer)}" data-sw="\${esc(s.wine)}" aria-pressed="true" title="Remove from your want-to-try list">★</button>\`:""}<span class="wn"><b>\${esc(s.wine)}</b> <button type="button" class="slink" data-dom="\${esc(s.producer)}">\${esc(s.producer)}</button>\${s.age&&s.age.years?\`<span class="wage" title="\${esc(s.age.basis||"")}">ages \${esc(s.age.years)}</span>\`:""}</span>\${wineLinks(s.producer,s.wine)}</li>\`).join("")+\`</ul>\`
    :\`<p class="empty">No cuvées starred yet. Open any producer and tap ☆ beside a wine to add it.</p>\`;
  h+=\`<p class="dw-note">Stars are saved in this atlas. They are not yet copied to your Wines to Try page; ask Claude to sync them, and to research how long each one ages.</p>\`;
  $("#dwBody").innerHTML=h; if(!keep){ $("#dwBody").scrollTop=0; lastFocus=document.activeElement;
    $("#drawer").classList.add("open"); $("#drawer").setAttribute("aria-hidden","false"); $("#scrim").classList.add("open"); $("#dwClose").focus(); }
}
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#dwBody [data-star]"); if(b){ e.preventDefault(); toggleStar(b); return; }
  if(e.target.closest&&e.target.closest("#starOpen")) openStarred();
  const d=e.target.closest&&e.target.closest("#dwBody .slink[data-dom]"); if(d){ e.preventDefault(); openDom(d.dataset.dom,d); } });
(async()=>{ try{
  if(!window.claude||!window.claude.use) return;
  const [db,user]=await Promise.all([window.claude.use("db"),window.claude.use("user")]);
  if(!db) return; starDb=db;
  try{ starCan=!!(user&&(await user.canEdit())); }catch(e){ starCan=false; }
  db.collection("stars").onSnapshot(snap=>{ Object.keys(STARS).forEach(k=>delete STARS[k]); snap.docs.forEach(d=>{ STARS[d.id]=d.data()||{}; }); refreshStars(); },()=>{});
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
