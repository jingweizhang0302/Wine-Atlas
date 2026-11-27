/* v37 "Wines and grapes" on appellation panels (shared by the region tabs that don't draw their own).
   Owner's request (26 Nov 2026, first for the Rhône): "for each of the appellation ... label what the
   common grapes are and style of wine (white, red, rose) and color code them accordingly". The Rhône
   pages draw this themselves (build/rhone/appinfo.py); this add-on gives Bordeaux, Loire, Jura and any
   new region tab the same block, with the same look and markup:
     style chips  <span class="stb s<c>" data-wstyle="r|w|p">     grape chips <b class="g<c>" data-gcol="r|w|p|b">
   Data: build/appinfo_data.js (APPINFO[page][app key] = {st:"rw", gr:[[grape,"r"],...], note}).
   Appended after the page's own script and backnav.js; wraps infoApp. Skips a panel that already
   has grape chips, and an appellation with no entry (the feedback check, rule F08, reports those). */
(function(){
  if(window.__apInfo||typeof infoApp!=="function"||typeof APPS==="undefined"||typeof mapInfo==="undefined") return; window.__apInfo=1;
  const page=(location.pathname.split("/").pop()||"").replace(/\.html$/,"");
  const D=(window.APPINFO||{})[page]; if(!D) return;
  const st=document.createElement("style");
  st.textContent=`:root{--g-w:#D9B23A;--g-w-bg:#FBF3D9;--g-w-line:#E8D38E;--g-r:#8E1F3B;--g-r-bg:#F6E1E6;--g-r-line:#DDA9B6;--g-p:#E8806E;--g-p-bg:#FCE7E2;--g-p-line:#F0B4A6}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--g-w:#E3C25A;--g-w-bg:#2E2A1A;--g-w-line:#5A4E25;--g-r:#E0708C;--g-r-bg:#34202A;--g-r-line:#6A3546;--g-p:#F29A84;--g-p-bg:#3A2420;--g-p-line:#7A4436}}
:root[data-theme="dark"]{--g-w:#E3C25A;--g-w-bg:#2E2A1A;--g-w-line:#5A4E25;--g-r:#E0708C;--g-r-bg:#34202A;--g-r-line:#6A3546;--g-p:#F29A84;--g-p-bg:#3A2420;--g-p-line:#7A4436}
.ai-blk .gd{width:9px;height:9px;border-radius:50%;flex:none;display:inline-block}
.ai-blk .gd.w{background:var(--g-w)}.ai-blk .gd.r{background:var(--g-r)}.ai-blk .gd.p{background:var(--g-p)}.ai-blk .gd.b{background:linear-gradient(90deg,var(--g-w) 50%,var(--g-r) 50%)}
.ai-blk .stl{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}
.ai-blk .stb{display:inline-flex;align-items:center;gap:6px;border:1px solid currentColor;border-radius:999px;padding:2px 10px 2px 7px;font-size:12.5px;font-weight:600}
.ai-blk .stb.sr{background:var(--g-r-bg);border-color:var(--g-r-line)}.ai-blk .stb.sw{background:var(--g-w-bg);border-color:var(--g-w-line)}.ai-blk .stb.sp{background:var(--g-p-bg);border-color:var(--g-p-line)}
.ai-blk .stb small{font-weight:400;opacity:.7}
.ai-blk .tags{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0}
.ai-blk .tags b{display:inline-flex;align-items:center;gap:5px;border:1px solid currentColor;border-radius:999px;padding:2px 9px 2px 6px;font-size:12.5px;font-weight:500}
.ai-blk .tags b.gw{background:var(--g-w-bg);border-color:var(--g-w-line)}.ai-blk .tags b.gr{background:var(--g-r-bg);border-color:var(--g-r-line)}.ai-blk .tags b.gp{background:var(--g-p-bg);border-color:var(--g-p-line)}
.ai-blk .tags b.gb{background:linear-gradient(90deg,var(--g-w-bg),var(--g-r-bg));border-color:var(--g-r-line)}
.ai-blk .gleg{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:11.5px;opacity:.75}
.ai-blk .gleg span{display:inline-flex;align-items:center;gap:5px}`;
  document.head.appendChild(st);
  const H=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const STN={r:"Red",w:"White",p:"Rosé"}, GTT={r:"Used for red wine here",w:"Used for white wine here",p:"Used for rosé here",b:"A white grape that goes into the red here"};
  const block=e=>{ const s=e.st||"", gr=e.gr||[];
    return `<div class="ai-blk"><h5>Wines and grapes</h5><p class="stl">`+[...s].map((c,j)=>`<span class="stb s${c}" data-wstyle="${c}"><i class="gd ${c}"></i>${STN[c]}${j===0&&s.length>1?" <small>main</small>":""}</span>`).join("")+`</p>`
     +(e.note?`<p class="note">${H(e.note)}</p>`:"")
     +`<div class="tags">`+gr.map(([g,c])=>`<b class="g${c}" data-gcol="${c}" title="${GTT[c]}"><i class="gd ${c}"></i>${H(g)}</b>`).join("")+`</div>`
     +`<div class="gleg"><span><i class="gd r"></i>Red</span><span><i class="gd w"></i>White</span>${gr.some(x=>x[1]==="p")||s.includes("p")?`<span><i class="gd p"></i>Rosé</span>`:""}${gr.some(x=>x[1]==="b")?`<span><i class="gd b"></i>White grape in the red</span>`:""}</div></div>`; };
  const o=infoApp;
  infoApp=function(ai){ const r=o.apply(this,arguments); const a=APPS[ai], e=a&&D[a.k];
    if(e&&!mapInfo.querySelector("[data-gcol]")){
      /* after the heading and its subtitle (and the bottles line), before the owner list */
      const after=mapInfo.querySelector(":scope > p.sub")||mapInfo.querySelector(":scope > h3");
      const nxt=after&&after.nextElementSibling&&/bottles a year/i.test(after.nextElementSibling.textContent)?after.nextElementSibling:after;
      if(nxt) nxt.insertAdjacentHTML("afterend",block(e)); else mapInfo.insertAdjacentHTML("beforeend",block(e)); }
    return r; };
})();
