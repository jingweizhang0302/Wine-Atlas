/* CellarTracker helper — runs inside a signed-in CellarTracker tab (www.cellartracker.com).
   Uses only CellarTracker's own pages and forms with the viewer's existing session; it never
   sees or stores a password. Personal use (wine learning project).

   Load it once per tab (paste into the console, or Claude runs it with the browser's JS tool),
   then use window.CT:

     await CT.stores()                         -> ["Benchmark", "Benchmark Wine Group", ...]
     await CT.locations()                      -> ["Cellar", ...]
     await CT.search("Gouges Perriere")        -> [{wine, locale, vintages:{"2014":2370902,...}}]
     await CT.inventory({region:"Burgundy"})   -> rows of the My Cellar export
     await CT.purchases({iWine:2370902})       -> rows of the purchase export
     CT.preview({...})                         -> the exact form fields that add() would send
     await CT.add({...})                       -> adds bottles, then re-reads the export to confirm

   add() / preview() options:
     iWine (required, the vintage's id from search), qty (1), size ("750ml"),
     status (required: "delivered" | "pending"), location ("Cellar"), bin (""),
     store (required: a saved store; or noStore:true), newStore (false),
     date ("MM/DD/YYYY"), deliveryDate (""), cost (number), currency ("USD"),
     note (purchase note, e.g. an order number), bottleNote ("").

   House rules (from the owner), enforced as checkpoints since v1.1:
     - status: ask the owner whether the bottles are delivered or pending. preview()/add()
       refuse to run unless status is given explicitly as "delivered" or "pending".
     - store: ask the owner which store, offering CT.stores() as the options. preview()/add()
       refuse to run unless store is given explicitly (pass noStore:true to leave it blank on
       purpose). add() also refuses a store that is not already saved in the account unless
       newStore:true is passed, so a typo never creates a new store.
     - CT.missing(o) lists the questions still to ask for an entry.
   Confirm the preview with the owner before calling add(). Adding never edits or deletes
   existing bottles. */
(function(){
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  let last=0;
  /* CellarTracker answers 429 when pages are fetched too fast: space requests out and retry */
  async function get(url,tries=4){
    for(let i=0;i<tries;i++){
      const wait=Math.max(0,1200-(Date.now()-last)); if(wait) await sleep(wait); last=Date.now();
      const r=await fetch(url,{credentials:"same-origin"});
      if(r.status===429){ await sleep(4000*(i+1)); continue; }
      if(!r.ok) throw new Error("CellarTracker "+r.status+" for "+url);
      /* CellarTracker serves windows-1252; decode by the declared charset so accents survive */
      const cs=((r.headers.get("content-type")||"").match(/charset=([\w-]+)/i)||[])[1]||"utf-8";
      return new TextDecoder(cs.toLowerCase()).decode(await r.arrayBuffer());
    }
    throw new Error("CellarTracker kept answering 429 (rate limit) for "+url);
  }
  const doc=html=>new DOMParser().parseFromString(html,"text/html");
  function tsv(text){
    const L=text.split(/\r?\n/).filter(Boolean); if(!L.length) return [];
    if(/<html/i.test(L[0])) throw new Error("Not signed in to CellarTracker (export returned a page)");
    const H=L[0].split("\t");
    return L.slice(1).map(l=>{ const c=l.split("\t"), o={}; H.forEach((h,i)=>o[h]=c[i]||""); return o; });
  }
  const match=(r,f)=>Object.keys(f||{}).every(k=>String(r[k]).toLowerCase()===String(f[k]).toLowerCase());

  async function formPage(iWine){
    if(!iWine){ const inv=await inventory(); if(!inv.length) throw new Error("Cellar is empty; pass an iWine"); iWine=inv[0].iWine; }
    return doc(await get("/purchase.asp?iWine="+encodeURIComponent(iWine)));
  }
  const opts=(d,name)=>{ const s=d.querySelector('select[name="'+name+'"]'); return s?[...s.options].map(o=>o.text.trim()).filter(t=>t&&t!=="Choose..."):[]; };

  async function stores(iWine){ return opts(await formPage(iWine),"StoreName"); }
  async function locations(iWine){ return opts(await formPage(iWine),"Location"); }

  async function inventory(filter){ return tsv(await get("/xlquery.asp?Table=List&Format=tab&Location=1")).filter(r=>match(r,filter)); }
  async function purchases(filter){ return tsv(await get("/xlquery.asp?Table=Purchase&Format=tab&Location=1")).filter(r=>match(r,filter)); }

  /* the "Add Wine to My Cellar" lookup: each result row lists its vintages as checkboxes whose value is that vintage's iWine */
  async function search(q){
    const d=doc(await get("/pickproducer.asp?NoVintage=true&AutoSuppress=true&PickWine=on&szSearch="+encodeURIComponent(q)));
    const out=[];
    d.querySelectorAll("tr").forEach(tr=>{
      const boxes=[...tr.querySelectorAll('input[type=checkbox][id^="w_"]')]; if(!boxes.length) return;
      const text=(tr.textContent||"").replace(/\s+/g," ").trim();
      const v={}; boxes.forEach(b=>{ const lab=d.querySelector('label[for="'+b.id+'"]'); v[(lab?lab.textContent:"").trim()||b.value]=+b.value; });
      /* row text: "<type> <wine> [(View Label Image)] <type>, <country>, ..., <locale> <vintages> New Vintage / ..." */
      const ty=(text.match(/^(?:White|Red|Rosé)(?: - [A-Za-z\/]+)?/)||[""])[0], rest=text.slice(ty.length).trim();
      const i=ty?rest.indexOf(" "+ty+", "):-1;
      const nm=(i>0?rest.slice(0,i):rest).replace(/\s*\(View Label Image\)\s*$/,"").trim();
      const lm=i>0?rest.slice(i+1).match(/^(.*?)\s+(?:(?:1[0-9]|20)\d{2}|N\.V\.)(?:\s|$)/):null;
      out.push({wine:nm, locale:lm?lm[1].trim():"", vintages:v});
    });
    /* the same wine can repeat when a row is split; merge by name */
    const by={}; out.forEach(o=>{ const k=o.wine+"|"+o.locale; by[k]=by[k]?Object.assign(by[k],{vintages:Object.assign(by[k].vintages,o.vintages)}):o; });
    return Object.values(by);
  }

  /* checkpoints: the questions the owner must have answered before an entry can be sent */
  function missing(o){
    const q=[];
    if(!o||!o.iWine) q.push("iWine: which wine and vintage (use CT.search)");
    if(!o||(o.status!=="delivered"&&o.status!=="pending")) q.push('status: ask the owner, "delivered" or "pending"?');
    if(!o||(!(typeof o.store==="string"&&o.store.trim())&&o.noStore!==true)) q.push("store: ask the owner which store, offering CT.stores() as options (noStore:true to leave blank)");
    return q;
  }
  function preview(o){
    const q=missing(o); if(q.length) throw new Error("Checkpoint not met — ask the owner first:\n- "+q.join("\n- "));
    const f={ iWine:String(o.iWine), Action:"Add", BinUI:"Bulk",
      Quantity:String(o.qty||1), Size:o.size||"750ml", DeliveryState:o.status,
      Location:o.location||"Cellar", Bin:o.bin||"", BottleNote:o.bottleNote||"",
      StoreName:o.noStore===true?"":o.store.trim(), PurchaseDate:o.date||"", DeliveryDate:o.deliveryDate||"",
      BottleCostCurrency:o.currency||"USD", BottleCost:o.cost==null?"":String(o.cost), PurchaseNote:o.note||"" };
    if(!/^\d+$/.test(f.Quantity)||+f.Quantity<1) throw new Error("qty must be a whole number of bottles");
    if(f.PurchaseDate&&!/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(f.PurchaseDate)) throw new Error("date must be MM/DD/YYYY");
    return f;
  }

  /* the forms are read as windows-1252, so encode accents that way (é, è, ’) rather than as UTF-8 */
  const W1252={"€":0x80,"‚":0x82,"„":0x84,"…":0x85,"‘":0x91,"’":0x92,"“":0x93,"”":0x94,"–":0x96,"—":0x97,"œ":0x9C,"Œ":0x8C,"š":0x9A,"Š":0x8A,"ž":0x9E,"Ž":0x8E,"Ÿ":0x9F};
  const enc=v=>[...String(v)].map(ch=>{ const c=ch.charCodeAt(0);
    if(c<128) return encodeURIComponent(ch).replace(/%20/g,"+");
    const b=c<=0xFF?c:W1252[ch]; return b?"%"+b.toString(16).toUpperCase().padStart(2,"0"):"%3F"; }).join("");
  const form1252=f=>Object.keys(f).map(k=>enc(k)+"="+enc(f[k])).join("&");

  async function add(o){
    const f=preview(o);
    if(f.StoreName&&o.newStore!==true){
      const S=await stores(f.iWine);
      if(!S.some(s=>s.toLowerCase()===f.StoreName.toLowerCase()))
        throw new Error('Store "'+f.StoreName+'" is not saved in the account. Saved stores: '+S.join(", ")+'. Pass newStore:true only if the owner wants a new store.');
    }
    const before=(await inventory()).filter(r=>r.iWine===f.iWine).reduce((s,r)=>s+(+r.Quantity||0)+(+r.Pending||0),0);
    const wait=Math.max(0,1200-(Date.now()-last)); if(wait) await sleep(wait); last=Date.now();
    const r=await fetch("/purchase.asp",{method:"POST",credentials:"same-origin",
      headers:{"Content-Type":"application/x-www-form-urlencoded"},body:form1252(f)});
    if(r.status===429) throw new Error("Add rate-limited (HTTP 429) by CellarTracker; check CT.inventory() before retrying so bottles are not added twice.");
    if(!r.ok) throw new Error("Add failed: CellarTracker "+r.status);
    await sleep(1500);
    const rows=(await inventory()).filter(r=>r.iWine===f.iWine);
    const after=rows.reduce((s,r)=>s+(+r.Quantity||0)+(+r.Pending||0),0);
    const p=(await purchases({iWine:f.iWine})).slice(-1)[0]||{};
    return { ok:after-before===+f.Quantity, bottlesBefore:before, bottlesAfter:after,
      wine:rows[0]?rows[0].Vintage+" "+rows[0].Wine:"", lastPurchase:{store:p.StoreName,date:p.PurchaseDate,price:p.Price,qty:p.Quantity,note:p.OrderNumber,delivered:p.Delivered,size:p.Size} };
  }

  /* ---- drinking / removing bottles (v1.2) ----
     Only when the owner says bottles were drunk. Flow: the bottle list for the wine
     (editinventory.asp) -> CellarTracker's own "Drink or Remove" form (barcode.asp, shown
     for the chosen bottles) -> submit that same form with the owner's details. */
  const TYPES={drank:"1",gift:"2",donated:"10",broke:"7",family:"11",cooking:"13",friend:"12",sold:"4",missing:"9",restaurant:"3",tasting:"14",taste:"6",spoiled:"8",returned:"5"};
  async function bottles(iWine){
    const d=doc(await get("/editinventory.asp?iWine="+encodeURIComponent(iWine)));
    const f=[...d.forms].find(x=>x.getAttribute("action")==="editinventory.asp"); if(!f) return [];
    return [...f.querySelectorAll('input[name=iInventory]')].map(b=>{ const tr=b.closest("tr"); const td=tr?[...tr.querySelectorAll("td")].map(x=>x.textContent.trim()):[];
      return {iInventory:b.value, row:td.join(" | "), pending:/pending|not yet delivered/i.test(td.join(" "))}; });
  }
  async function drinkForm(iWine,ids){
    const body="iWine="+encodeURIComponent(iWine)+"&UISource=editinventory&Undelivered=True&Pending=False&"+ids.map(i=>"iInventory="+encodeURIComponent(i)).join("&");
    const wait=Math.max(0,1200-(Date.now()-last)); if(wait) await sleep(wait); last=Date.now();
    const r=await fetch("/barcode.asp",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/x-www-form-urlencoded"},body});
    if(r.status===429) throw new Error("CellarTracker answered 429 (rate limit) opening Drink or Remove form; wait a few seconds and retry.");
    if(!r.ok) throw new Error("Drink form failed: CellarTracker "+r.status);
    const d=doc(new TextDecoder("windows-1252").decode(await r.arrayBuffer()));
    const f=[...d.forms].find(x=>x.getAttribute("action")==="barcode.asp"); if(!f) throw new Error("CellarTracker did not show the Drink or Remove form");
    return f;
  }
  function drinkCheck(o){ const q=[];
    if(!o||!o.iWine) q.push("iWine: which wine and vintage");
    if(!o||!Number.isInteger(+o.qty)||+o.qty<1) q.push("qty: whole number of bottles drunk (>= 1)");
    if(!o||!/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(o.date||"")) q.push("date: when (MM/DD/YYYY)");
    if(!o||(o.type&&!TYPES[o.type])) q.push("type: one of "+Object.keys(TYPES).join(", "));
    return q; }
  async function drinkPreview(o){
    const q=drinkCheck(o); if(q.length) throw new Error("Checkpoint not met — ask the owner first:\n- "+q.join("\n- "));
    const bs=(await bottles(o.iWine)).filter(b=>!b.pending), valid=new Set(bs.map(b=>String(b.iInventory)));
    if(bs.length<+o.qty) throw new Error("Only "+bs.length+" delivered bottle(s) of this wine in CellarTracker; cannot drink "+o.qty);
    const ids=(o.ids&&o.ids.length?o.ids.map(String):bs.slice(0,+o.qty).map(b=>b.iInventory));
    const bad=ids.filter(id=>!valid.has(id));
    if(bad.length) throw new Error("Bottle id(s) not among delivered bottles for iWine "+o.iWine+": "+bad.join(", "));
    return {iWine:String(o.iWine), ids, bottles:bs.filter(b=>ids.includes(b.iInventory)).map(b=>b.row), type:o.type||"drank", date:o.date, note:o.note||""};
  }
  async function drink(o){
    const p=await drinkPreview(o);
    const before=(await inventory()).filter(r=>r.iWine===p.iWine).reduce((s,r)=>s+(+r.Quantity||0),0);
    const f=await drinkForm(p.iWine,p.ids);
    const fd=[];
    [...f.elements].forEach(e=>{ if(!e.name||e.disabled) return;
      if(e.name==="ConsumptionType"){ if(e.value===TYPES[p.type]) fd.push([e.name,e.value]); return; }
      if(e.name==="iInventory"){ return; }
      if(e.name==="DrinkDate"){ fd.push([e.name,p.date]); return; }
      if(e.name==="ConsumptionNote"){ fd.push([e.name,p.note]); return; }
      if((e.type==="checkbox"||e.type==="radio")&&!e.checked) return;
      if(e.type==="submit"||e.type==="button") return;
      fd.push([e.name,e.value]); });
    p.ids.forEach(i=>fd.push(["iInventory",String(i).padStart(10,"0")]));
    const wait=Math.max(0,1200-(Date.now()-last)); if(wait) await sleep(wait); last=Date.now();
    const r=await fetch("/barcode.asp",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:fd.map(([k,v])=>enc(k)+"="+enc(v)).join("&")});
    if(r.status===429) throw new Error("Drink rate-limited (HTTP 429) by CellarTracker; check CT.inventory() before retrying so bottles are not removed twice.");
    if(!r.ok) throw new Error("Drink failed: CellarTracker "+r.status);
    await sleep(1500);
    const after=(await inventory()).filter(r=>r.iWine===p.iWine).reduce((s,r)=>s+(+r.Quantity||0),0);
    return {ok:before-after===p.ids.length, bottlesBefore:before, bottlesAfter:after, drank:p};
  }
  async function consumed(filter){ return tsv(await get("/xlquery.asp?Table=Consumed&Format=tab&Location=1")).filter(r=>match(r,filter)); }

  window.CT={stores,locations,search,inventory,purchases,missing,preview,add,bottles,drinkPreview,drink,consumed,body:o=>form1252(preview(o)),version:"1.2 (2026-11-27, drink/remove added)"};
  return "CT helper loaded: "+Object.keys(window.CT).join(", ");
})();
