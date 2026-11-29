/* CellarTracker price push (CC-029) — runs inside a signed-in CellarTracker tab (www.cellartracker.com).
   Writes the per-bottle prices found in the owner's Gmail receipts (data/cellar-purchases.json, kept out of the repo by the owner's choice) back to
   the matching CellarTracker purchase records, through CellarTracker's own "Edit My Inventory" form
   (purchase.asp, Action=Edit) with the viewer's existing session. It never sees or stores a password.

   Load it once per tab (paste into the console, or Claude runs it with the browser's JS tool), then:

     CTP.load(json)                     the contents of data/cellar-purchases.json (object or string)
     const plan = await CTP.plan()      reads the live purchase export and decides, per CT purchase record,
                                        the price to write; changes nothing
     CTP.table(plan)                    the plan as text, one line per record, for the owner to approve
     await CTP.apply(plan, {confirm:"yes, update CellarTracker"})
                                        edits only the records marked "fill" (and "change" when the plan
                                        was made with overwrite:true), one at a time, then re-reads the
                                        export and reports each record's price before and after

   plan() options:
     overwrite (false)  also replace a price CellarTracker already has when it differs from a matched
                        receipt (rule 1 or 2 below; never with the average). Default: only fill blank/0 prices
     only ([])          limit to these iWine ids
     tolerance (0.5)    a difference smaller than this (dollars) counts as "same"

   Which price a CT purchase record gets:
     1. one receipt for that wine and size with the same bottle count  -> that receipt's unit price
     2. otherwise, a receipt from a store whose name matches the CT store -> that receipt's unit price
     3. otherwise, the wine's bottle-weighted average over all its receipts ("avg")
   Prices are per bottle before tax and shipping (auction lots: hammer + buyer's premium per bottle).

   House rules: run plan() and show CTP.table(plan) to the owner first; apply() refuses without the exact
   confirm phrase; it edits the price field only (store, dates, quantity, location, notes are re-sent as
   they are on the form); it never adds, drinks or deletes bottles; it stops at the first failure. */
(function(){
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  let last=0, DATA=null;
  async function req(url,init,tries=6){
    for(let i=0;i<tries;i++){
      /* CellarTracker answers 429 after a few quick saves (29 Nov run: about one save a minute): 4 s between
         requests; a read that gets 429 waits a minute and retries. A save is never retried blindly (AGENTS.md 9):
         it stops with a rate-limit error, and the caller re-runs plan(), which re-reads CellarTracker and lists
         only the records still to change. */
      const wait=Math.max(0,4000-(Date.now()-last)); if(wait) await sleep(wait); last=Date.now();
      const r=await fetch(url,Object.assign({credentials:"same-origin"},init||{}));
      if(r.status===429){ if(init&&init.method==="POST"){ const e=new Error("CellarTracker rate limit (429) on a save: wait a minute, then re-run plan() and apply()"); e.code="rate_limited"; throw e; } await sleep(60000); continue; }
      if(!r.ok) throw new Error("CellarTracker "+r.status+" for "+url);
      const cs=((r.headers.get("content-type")||"").match(/charset=([\w-]+)/i)||[])[1]||"utf-8";
      return new TextDecoder(cs.toLowerCase()).decode(await r.arrayBuffer());
    }
    throw new Error("CellarTracker kept answering 429 for "+url);
  }
  const doc=h=>new DOMParser().parseFromString(h,"text/html");
  function tsv(text){
    const L=text.split(/\r?\n/).filter(Boolean); if(!L.length) return [];
    if(/<html/i.test(L[0])) throw new Error("Not signed in to CellarTracker (export returned a page)");
    const H=L[0].split("\t"); return L.slice(1).map(l=>{ const c=l.split("\t"),o={}; H.forEach((h,i)=>o[h]=c[i]||""); return o; });
  }
  const purchases=async()=>tsv(await req("/xlquery.asp?Table=Purchase&Format=tab&Location=1"));
  const W1252={"€":0x80,"‚":0x82,"„":0x84,"…":0x85,"‘":0x91,"’":0x92,"“":0x93,"”":0x94,"–":0x96,"—":0x97,"œ":0x9C,"Œ":0x8C,"š":0x9A,"Š":0x8A,"ž":0x9E,"Ž":0x8E,"Ÿ":0x9F};
  const enc=v=>[...String(v)].map(ch=>{ const c=ch.charCodeAt(0);
    if(c<128) return encodeURIComponent(ch).replace(/%20/g,"+");
    const b=c<=0xFF?c:W1252[ch]; return b?"%"+b.toString(16).toUpperCase().padStart(2,"0"):"%3F"; }).join("");
  const body=pairs=>pairs.map(([k,v])=>enc(k)+"="+enc(v)).join("&");
  /* store names compared on their distinctive words: "KL Wine" ~ "K&L Wine Auctions", "Benchmark" ~ "Benchmark Wine Group";
     generic words (wine, cellars, inc...) never make a match on their own, and "Unknown" matches nothing */
  const GENERIC=new Set("wine wines merchant merchants the inc co llc and cellar cellars vineyard vineyards winery auction auctions fine more of shop store".split(" "));
  const toks=s=>new Set(String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim()
    .replace(/\b([a-z]) (?=[a-z]\b)/g,"$1").split(" ").filter(w=>w&&!GENERIC.has(w)&&w!=="unknown").map(w=>w.length>3?w.replace(/s$/,""):w));
  const storeMatch=(ct,merchant)=>{ const a=toks(ct), b=toks(merchant); return [...a].some(w=>b.has(w)); };
  const sizeOf=k=>k.split("_")[1]||"";

  function load(json){ DATA=typeof json==="string"?JSON.parse(json):json;
    if(!DATA||!DATA.wines||!Array.isArray(DATA.purchases)) throw new Error("Not a cellar-purchases.json object");
    return {wines:Object.keys(DATA.wines).length,purchases:DATA.purchases.length}; }

  async function plan(o){
    o=Object.assign({overwrite:false,only:[],tolerance:0.5},o||{});
    if(!DATA) throw new Error("Call CTP.load(json) first");
    if(!Array.isArray(o.only)||!o.only.every(x=>/^\d+$/.test(String(x)))) throw new Error("only must be a list of iWine numbers");
    const rows=await purchases(), out=[];
    for(const p of rows){
      if(o.only.length&&!o.only.map(String).includes(p.iWine)) continue;
      const key="w"+p.iWine+"_"+p.Size, w=DATA.wines[key]; if(!w) continue;
      const rc=DATA.purchases.filter(x=>x.wine===key);
      let pick=null, how="avg";
      const sameQty=rc.filter(x=>x.qty===+p.Quantity); if(sameQty.length===1){ pick=sameQty[0]; how="receipt (same bottle count)"; }
      if(!pick){ const st=rc.filter(x=>storeMatch(p.StoreName,x.merchant)); if(st.length===1){ pick=st[0]; how="receipt (same store)"; } }
      const price=pick?pick.unit:w.avg, cur=+p.Price||0;
      /* overwrite only replaces a CT price with a matched receipt, never with the wine's average:
         a CT purchase with its own price and no matching receipt is a purchase we have no receipt for */
      const action=cur<=0?"fill":(Math.abs(cur-price)<o.tolerance?"same":(o.overwrite&&pick?"change":"keep"));
      out.push({iWine:p.iWine,iPurchase:p.iPurchase,wine:p.Vintage+" "+p.Wine,size:p.Size,ctStore:p.StoreName,ctDate:p.PurchaseDate,
        qty:+p.Quantity,remaining:+p.Remaining,ctPrice:cur,newPrice:Math.round(price*100)/100,how,
        from:pick?pick.date+" "+pick.merchant:(rc.length+" receipts"),action});
    }
    out.overwrite=o.overwrite; return out;
  }
  const money=x=>"$"+(+x).toFixed(2);
  function table(pl){ const c={}; pl.forEach(x=>c[x.action]=(c[x.action]||0)+1);
    return ["action | iPurchase | wine | CT store, date, qty | CT price -> new | basis",
      ...pl.map(x=>[x.action,x.iPurchase,x.wine+(x.size!=="750ml"?" ("+x.size+")":""),x.ctStore+", "+x.ctDate+", "+x.qty,money(x.ctPrice)+" -> "+money(x.newPrice),x.how+": "+x.from].join(" | ")),
      "totals: "+Object.entries(c).map(([k,v])=>k+" "+v).join(", ")].join("\n"); }

  /* the edit form, re-sent as CellarTracker filled it in, with only BottleCost changed */
  async function editFields(x){
    const d=doc(await req("/purchase.asp?iWine="+encodeURIComponent(x.iWine)+"&iPurchase="+encodeURIComponent(x.iPurchase)));
    const f=[...d.forms].find(f=>/purchase\.asp/i.test(f.getAttribute("action")||"")&&f.querySelector('[name="iPurchase"]'));
    if(!f) throw new Error("No edit form for purchase "+x.iPurchase);
    const v=n=>{ const e=f.querySelector('[name="'+n+'"]'); return e?e.value:""; };
    if(v("iPurchase")!==String(x.iPurchase)||v("Action")!=="Edit") throw new Error("Unexpected form for purchase "+x.iPurchase);
    const pairs=[]; let seenCost=false;
    for(const e of f.elements){ if(!e.name||e.disabled) continue;
      if((e.type==="radio"||e.type==="checkbox")&&!e.checked) continue;
      if(e.type==="submit"||e.type==="button"||e.type==="file") continue;
      if(e.tagName==="SELECT"&&e.multiple){ [...e.selectedOptions].forEach(op=>pairs.push([e.name,op.value])); continue; }
      if(e.name==="BottleCost"){ pairs.push([e.name,x.newPrice.toFixed(2)]); seenCost=true; continue; }
      pairs.push([e.name,e.value]); }
    if(!seenCost) throw new Error("Edit form for purchase "+x.iPurchase+" has no BottleCost field");
    if(!pairs.some(([k])=>k==="DeliveryState")) throw new Error("Edit form for purchase "+x.iPurchase+" has no delivery state selected; not saving");
    return pairs;
  }

  async function apply(pl,o){
    o=o||{};
    if(o.confirm!=="yes, update CellarTracker") throw new Error('Show CTP.table(plan) to the owner, then pass {confirm:"yes, update CellarTracker"}');
    const todo=pl.filter(x=>x.action==="fill"||(pl.overwrite&&x.action==="change")), done=[];
    let stopped=null;
    for(const x of todo){
      if(!Number.isInteger(x.qty)||x.qty<=0||!/^\d+$/.test(String(x.iPurchase))) throw new Error("Bad plan entry for purchase "+x.iPurchase);
      try{
        const pairs=await editFields(x);
        await req("/purchase.asp",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:body(pairs)});
      }catch(e){ stopped=String(e.message||e); break; }
      done.push(x);
    }
    await sleep(1500);
    /* CellarTracker gives a purchase a new iPurchase id when it is saved: find it again by wine, size, store, date and bottles */
    const same=(r,x)=>r.iWine===String(x.iWine)&&r.Size===x.size&&r.StoreName===x.ctStore&&r.PurchaseDate===x.ctDate&&+r.Quantity===x.qty;
    const now=await purchases(), res=done.map(x=>{ const p=now.find(r=>same(r,x)&&Math.abs((+r.Price||0)-x.newPrice)<0.01)||now.find(r=>same(r,x))||{};
      return {iPurchase:x.iPurchase,wine:x.wine,before:x.ctPrice,wanted:x.newPrice,after:+p.Price,qty:+p.Quantity,ok:Math.abs((+p.Price||0)-x.newPrice)<0.01&&+p.Quantity===x.qty}; });
    return {edited:res.length,ok:res.filter(r=>r.ok).length,left:todo.length-done.length,stopped,results:res};
  }

  window.CTP={version:"1.0",load,plan,table,apply,editFields};
})();
