/* v37 labels that never overlap (shared by the region tabs). Owner's feedback, 26 Nov 2026 (C035):
   town names "huge, overlapping each other and the domaine names". The Rhône pages hide a page label
   that would overlap one already shown (their own declutter()); this add-on gives the same to every
   region page that has none (Bordeaux, Loire, Jura, new tabs): region and appellation names first,
   then the picked producer, then bigger producers. It also hands the shared base map (osm_addon.js)
   the boxes of the page labels on show, so a town name that would sit under one is not lettered.
   Appended after the page's own script, before basemap/osm_addon.js (Burgundy and Chablis too, via build_rel.py). */
(function(){
  if(window.__labNoOverlap||typeof svgMap==="undefined"||!svgMap) return; window.__labNoOverlap=1;
  const st=document.createElement("style"); st.textContent=`#map svg text.hid,svg#svgMap text.hid,.labs text.hid{visibility:hidden}`; document.head.appendChild(st);
  const region=typeof CH!=="undefined"&&typeof APPS!=="undefined";
  const labs=()=>[...svgMap.querySelectorAll(region?"#gLab text,#gLabC text,.labs text":"text")];
  /* Burgundy and Chablis place their own labels; there only the town names give way */
  if(region&&typeof declutter!=="function"){
    const pr=t=>t.classList.contains("lr")?3e6:t.classList.contains("la")?2e6:t.classList.contains("sel")?1e6:((typeof CH!=="undefined"&&CH[+t.dataset.ch])||{ha:0}).ha;
    window.__declutter=function(){ const boxes=[], ok=b=>!boxes.some(d=>b.left<d.right&&b.right>d.left&&b.top<d.bottom&&b.bottom>d.top);
      const els=labs(); els.forEach(t=>t.classList.remove("hid"));
      els.filter(t=>t.style.display!=="none"&&getComputedStyle(t).display!=="none").sort((a,b)=>pr(b)-pr(a)).forEach(t=>{
        const r=t.getBoundingClientRect(); if(!r.width) return; const b={left:r.left-2,right:r.right+2,top:r.top-1,bottom:r.bottom+1};
        if(ok(b)) boxes.push(b); else t.classList.add("hid"); }); };
    if(typeof queueLabels==="function"){ const q=queueLabels; let T=null;
      queueLabels=function(){ const r=q.apply(this,arguments); clearTimeout(T); T=setTimeout(()=>{ try{ window.__declutter(); }catch(e){} },70); return r; }; }
    if(typeof classes==="function"){ const c=classes; classes=function(){ const r=c.apply(this,arguments); try{ window.__declutter(); }catch(e){} return r; }; }
    setTimeout(()=>{ try{ window.__declutter(); }catch(e){} },300);
  }
  /* CC-002: Burgundy and Chablis. Their town names (text.ktown, drawn from the register's
     commune points) were never checked against the climat and village names, so "Milly" sat on
     "Montée de Tonnerre" and "Fyé" on "Les Clos". After each label pass of the page, a town name
     that would overlap a climat, village or region name (or a bigger town already kept) is
     hidden, and the base map letters its own town names again round the labels now on show. */
  if(!region&&typeof labelPass==="function"){
    const box=t=>{ const r=t.getBoundingClientRect(); return r.width?{left:r.left-1,right:r.right+1,top:r.top,bottom:r.bottom}:null; };
    const shown=t=>{ if(t.classList.contains("hid")) return false; const cs=getComputedStyle(t); return cs.display!=="none"&&cs.visibility!=="hidden"&&+cs.opacity>0; };
    const hit=(b,L)=>L.some(d=>b.left<d.right&&b.right>d.left&&b.top<d.bottom&&b.bottom>d.top);
    window.__declutterTowns=function(){
      const towns=[...svgMap.querySelectorAll("text.ktown")]; towns.forEach(t=>{ t.classList.remove("hid"); const d=t.previousElementSibling; if(d&&d.classList.contains("ktdot")) d.classList.remove("hid"); });
      const keep=[...svgMap.querySelectorAll("text")].filter(t=>!t.classList.contains("ktown")&&t.textContent.trim()&&shown(t)).map(box).filter(Boolean);
      towns.forEach(t=>{ if(!shown(t)) return; const b=box(t); if(!b) return;
        if(hit(b,keep)){ t.classList.add("hid"); const d=t.previousElementSibling; if(d&&d.classList.contains("ktdot")) d.classList.add("hid"); }
        else keep.push(b); });
      try{ if(window.__osmReletter) window.__osmReletter(); }catch(e){}
    };
    st.textContent+=`svg#svgMap circle.ktdot.hid{visibility:hidden}`;
    const lp=labelPass; let T=null;
    labelPass=function(){ const r=lp.apply(this,arguments); clearTimeout(T); T=setTimeout(()=>{ try{ window.__declutterTowns(); }catch(e){} },40); return r; };
  }
  /* boxes of the page labels on show, in map units, for the base map's town names */
  window.__labAvoid=function(){ const out=[];
    labs().forEach(t=>{ if(t.classList.contains("hid")||t.style.display==="none") return; let b; try{ b=t.getBBox(); }catch(e){ return; }
      if(!b.width||getComputedStyle(t).display==="none") return; out.push([b.x,b.y,b.x+b.width,b.y+b.height]); });
    return out; };
})();
