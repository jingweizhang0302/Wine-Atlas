/* My Cellar change log (CW-017). Shared by both sync engines: build/gist_sync.js (claude.ai, the
   database follows the Gist) and build/gist_db.js (GitHub Pages, read-only copy of the Gist). Inlined
   into index.html ahead of both by build_rel.py. Each time the cellar changes from the Gist, the engine
   calls diff(before, after) and record(...); the My Cellar page shows history() under its
   "Check GitHub" button. Kept per browser (localStorage), newest first, the last 8 updates. */
(function(){
  if(window.__cellarChanges) return;
  const K="atlas-cellar-changes", MAX=8;
  const LABEL={qty:"Bottles",pending:"Pending",price:"Paid",location:"Location",bin:"Bin",stores:"Shop",
    begin:"Drink from",end:"Drink to",marketPrice:"Market price",marketSource:"Market source",marketDate:"Market date",
    wine:"Name",vintage:"Vintage",size:"Size",producer:"Producer",appellation:"Appellation",region:"Region",
    subRegion:"Sub-region",country:"Country",varietal:"Grape",color:"Colour",category:"Category",iWine:"CellarTracker id",ws:"Wine-Searcher words"};
  const isMap=v=>!!v&&typeof v==="object"&&!Array.isArray(v);
  const same=(a,b)=>JSON.stringify(a===undefined?null:a)===JSON.stringify(b===undefined?null:b);
  const vin=d=>{ const v=String((d&&d.vintage)||""); return v&&v!=="1001"?v:"NV"; };
  const name=d=>vin(d)+" "+String((d&&d.wine)||"(unnamed)")+(d&&d.size&&d.size!=="750ml"?" ("+d.size+")":"");
  const n=d=>(+(d&&d.qty)||0)+(+(d&&d.pending)||0);
  const colOf=(x,k)=>isMap(x)&&isMap(x[k])?x[k]:{};
  /* before/after: {cellar:{id:doc}, cellarMeta:{sync:{…}}, cellarLog:{id:entry}} */
  function diff(before,after){
    const B=colOf(before,"cellar"), A=colOf(after,"cellar");
    const added=[], removed=[], changed=[], delivered=[], drunk=[];
    for(const id of Object.keys(A)) if(!(id in B)) added.push({id,name:name(A[id]),bottles:n(A[id]),pending:/_p$/.test(id)});
    for(const id of Object.keys(B)) if(!(id in A)) removed.push({id,name:name(B[id]),bottles:n(B[id]),pending:/_p$/.test(id)});
    /* a pending row that became an in-cellar row: show it as delivered, not as one removed and one added */
    for(let i=removed.length-1;i>=0;i--){ const r=removed[i]; if(!r.pending) continue;
      const cid=r.id.replace(/_p$/,"_c"), j=added.findIndex(a=>a.id===cid);
      const grew=j<0&&(cid in A)&&(cid in B)&&n(A[cid])>n(B[cid]);
      if(j>=0||grew){ delivered.push({id:cid,name:r.name,bottles:r.bottles}); removed.splice(i,1); if(j>=0) added.splice(j,1); } }
    const skip=new Set(delivered.map(d=>d.id));
    for(const id of Object.keys(A)){ if(!(id in B)||skip.has(id)) continue;
      const keys=[...new Set([...Object.keys(A[id]||{}),...Object.keys(B[id]||{})])].filter(k=>!same((B[id]||{})[k],(A[id]||{})[k])).sort();
      if(keys.length) changed.push({id,name:name(A[id]),fields:keys.map(k=>({f:k,label:LABEL[k]||k,from:(B[id]||{})[k],to:(A[id]||{})[k]}))}); }
    const LB=colOf(before,"cellarLog"), LA=colOf(after,"cellarLog");
    for(const id of Object.keys(LA)) if(!(id in LB)){ const e=LA[id]||{}; drunk.push({id,name:(e.vintage&&e.vintage!=="1001"?e.vintage:"NV")+" "+(e.wine||""),qty:+e.qty||1,date:e.date||"",how:e.how||""}); }
    const sb=colOf(before,"cellarMeta").sync||{}, sa=colOf(after,"cellarMeta").sync||{};
    const byName=(a,b)=>String(a.name).localeCompare(String(b.name));
    [added,removed,changed,delivered,drunk].forEach(x=>x.sort(byName));
    return {added,removed,changed,delivered,drunk,
      syncedAt:sa.syncedAt&&sa.syncedAt!==sb.syncedAt?String(sa.syncedAt):"",reason:sa.reason&&sa.reason!==sb.reason?String(sa.reason):"",
      rows:Object.keys(A).length,bottles:Object.values(A).reduce((s,d)=>s+n(d),0)};
  }
  const isEmpty=d=>!d||!(d.added.length||d.removed.length||d.changed.length||d.delivered.length||d.drunk.length);
  function history(){ try{ const h=JSON.parse(localStorage.getItem(K)||"[]"); return Array.isArray(h)?h:[]; }catch(e){ return []; } }
  function record(d,how,source){
    if(isEmpty(d)) return history();
    const e=Object.assign({at:new Date().toISOString(),how:how||"pulled",source:source||"GitHub Gist"},d);
    let h=[e].concat(history()).slice(0,MAX);
    for(let tries=0;tries<4;tries++){
      try{ localStorage.setItem(K,JSON.stringify(h)); break; }
      catch(err){ h=h.slice(0,Math.max(1,Math.floor(h.length/2))); if(tries===3) return [e]; }   /* full storage: keep fewer */
    }
    return h;
  }
  window.__cellarChanges={diff,record,history,isEmpty,LABEL};
})();
