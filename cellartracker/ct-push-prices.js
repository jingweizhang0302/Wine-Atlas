/* CellarTracker purchase push (CC-029) — runs inside a signed-in CellarTracker tab (www.cellartracker.com).
   Writes the per-bottle prices, and by default the store and purchase date, found in the owner's Gmail receipts (data/cellar-purchases.json, kept out of the repo by the owner's choice) back to
   the matching CellarTracker purchase records, through CellarTracker's own "Edit My Inventory" form
   (purchase.asp, Action=Edit) with the viewer's existing session. It never sees or stores a password.

   Load it once per tab (paste into the console, or Claude runs it with the browser's JS tool), then:

     CTP.load(json)                     the contents of data/cellar-purchases.json (object or string)
     const plan = await CTP.plan()      reads the live purchase export and decides, per CT purchase record,
                                        the price, store and purchase date to write; changes nothing
     CTP.table(plan)                    the plan as text, one line per record, for the owner to approve
     await CTP.apply(plan, {confirm:"yes, update CellarTracker"})
                                        edits only the records marked "fill" (and "change" when the plan
                                        was made with overwrite:true) and those with a store or date to set,
                                        one at a time, then re-reads the
                                        export and reports each record's price, store and date before
                                        and after. Options: gap (90000) ms between saves, since
                                        CellarTracker takes about one save a minute; progress(done,total).
                                        A save CellarTracker answers with 429 is checked against the
                                        export (it is often taken anyway) and never re-sent

   plan() options:
     overwrite (false)  also replace a price CellarTracker already has when it differs from a matched
                        receipt (rule 1 or 2 below; never with the average). Default: only fill blank/0 prices
     details (true)     also set the store and purchase date from the receipt where it clearly is that
                        purchase (see below). false: prices only
     only ([])          limit to these iWine ids
     tolerance (0.5)    a difference smaller than this (dollars) counts as "same"

   Which price a CT purchase record gets:
     1. one receipt for that wine and size with the same bottle count  -> that receipt's unit price
     2. otherwise, a receipt from a store whose name matches the CT store -> that receipt's unit price
     3. otherwise, the wine's bottle-weighted average over all its receipts ("avg")
   Prices are per bottle before tax and shipping (auction lots: hammer + buyer's premium per bottle).

   Store and purchase date (details) come from a receipt only when it clearly is that purchase: the only
   receipt for the wine and size with the same bottle count, claimed by no other record (or, when several
   records claim it, the one already under that seller), and the record's store is "Unknown", blank or the
   same seller. The date is never set after the record's delivery date (CellarTracker refuses it). The store is the owner's existing CellarTracker store with a matching name ("K&L Wine
   Auctions" -> "KL Wine"), else the seller's name. Delivery date, quantity and location are not touched.

   House rules: run plan() and show CTP.table(plan) to the owner first; apply() refuses without the exact
   confirm phrase; it edits only the price, store and purchase date fields (delivery date, quantity, location,
   bin, notes are re-sent as they are on the form); it never adds, drinks or deletes bottles; it stops at the first failure. */
(function(){
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  let last=0, DATA=null, SPACE=4000, WAIT=60000;   /* request spacing and 429 wait (ms); CTP.timing() changes them for tests */
  async function req(url,init,tries=6){
    for(let i=0;i<tries;i++){
      /* CellarTracker answers 429 after a few quick saves (29 Nov run: about one save a minute): 4 s between
         requests; a read that gets 429 waits a minute and retries. A save is never retried blindly (AGENTS.md 9):
         it stops with a rate-limit error, and the caller re-runs plan(), which re-reads CellarTracker and lists
         only the records still to change. */
      const wait=Math.max(0,SPACE-(Date.now()-last)); if(wait) await sleep(wait); last=Date.now();
      const r=await fetch(url,Object.assign({credentials:"same-origin"},init||{}));
      /* a save that gets 429 may still have been taken (it was, twice, on 29 Nov): apply() re-reads the export
         to find out, and never re-sends it */
      if(r.status===429){ if(init&&init.method==="POST"){ const e=new Error("CellarTracker rate limit (429) on a save"); e.code="rate_limited"; throw e; } await sleep(WAIT); continue; }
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

  /* a receipt's seller as a CellarTracker store: the owner's existing store whose name matches (e.g. "K&L Wine
     Auctions" -> "KL Wine"), else the seller's own name without the bracketed part */
  function storeFor(merchant,stores){ const m=stores.filter(s=>storeMatch(s,merchant)); if(m.length===1) return m[0];
    return String(merchant).replace(/\s*\([^)]*\)\s*/g," ").trim(); }
  const ctDate=iso=>{ const [y,m,d]=iso.split("-").map(Number); return m+"/"+d+"/"+y; };   /* 2025-03-04 -> 3/4/2025 */
  const known=s=>s&&!/^unknown$/i.test(s.trim());
  const day=s=>{ const [m,d,y]=String(s).split("/").map(Number); return y*10000+m*100+d; };   /* M/D/YYYY -> sortable */

  async function plan(o){
    o=Object.assign({overwrite:false,details:true,only:[],tolerance:0.5},o||{});
    if(!DATA) throw new Error("Call CTP.load(json) first");
    if(!Array.isArray(o.only)||!o.only.every(x=>/^\d+$/.test(String(x)))) throw new Error("only must be a list of iWine numbers");
    const rows=await purchases(), out=[], stores=[...new Set(rows.map(r=>r.StoreName).filter(known))];
    /* details: a receipt fills in a record's store and purchase date only when it clearly is that purchase:
       the only receipt for the wine and size with the same bottle count, claimed by no other record (or, if
       several records claim it, the one whose store already matches), and the record's store is "Unknown",
       blank or the same seller. A record kept under another store (a different purchase) is left alone. */
    const mine=rows.filter(p=>(!o.only.length||o.only.map(String).includes(p.iWine))&&DATA.wines["w"+p.iWine+"_"+p.Size]);
    const claim=new Map();
    for(const p of mine){ const rc=DATA.purchases.filter(x=>x.wine==="w"+p.iWine+"_"+p.Size&&x.qty===+p.Quantity);
      if(rc.length===1){ const k=rc[0]; if(!claim.has(k)) claim.set(k,[]); claim.get(k).push(p); } }
    const owner=new Map();
    for(const [k,ps] of claim){ const ok=ps.filter(p=>!known(p.StoreName)||storeMatch(p.StoreName,k.merchant));
      const st=ok.filter(p=>known(p.StoreName));
      const who=ps.length===1?ok[0]:(st.length===1?st[0]:(ok.length===1&&ps.length===1?ok[0]:null));
      if(who) owner.set(who,k); }
    for(const p of mine){
      const key="w"+p.iWine+"_"+p.Size, w=DATA.wines[key], rc=DATA.purchases.filter(x=>x.wine===key);
      let pick=null, how="avg";
      const sameQty=rc.filter(x=>x.qty===+p.Quantity); if(sameQty.length===1){ pick=sameQty[0]; how="receipt (same bottle count)"; }
      if(!pick){ const st=rc.filter(x=>storeMatch(p.StoreName,x.merchant)); if(st.length===1){ pick=st[0]; how="receipt (same store)"; } }
      const price=pick?pick.unit:w.avg, cur=+p.Price||0;
      /* overwrite only replaces a CT price with a matched receipt, never with the wine's average:
         a CT purchase with its own price and no matching receipt is a purchase we have no receipt for */
      const action=cur<=0?"fill":(Math.abs(cur-price)<o.tolerance?"same":(o.overwrite&&pick?"change":"keep"));
      const r=o.details?owner.get(p):null, newStore=r?storeFor(r.merchant,stores):p.StoreName;
      /* CellarTracker refuses a purchase date after the delivery date ("The delivery date cannot occur before
         the purchase date"), e.g. an auction receipt dated the day after CT's pending delivery: keep CT's date */
      let newDate=r?ctDate(r.date):p.PurchaseDate;
      if(p.DeliveryDate&&day(newDate)>day(p.DeliveryDate)) newDate=p.PurchaseDate;
      const details=!!r&&(newStore!==p.StoreName||newDate!==p.PurchaseDate);
      out.push({iWine:p.iWine,iPurchase:p.iPurchase,wine:p.Vintage+" "+p.Wine,size:p.Size,ctStore:p.StoreName,ctDate:p.PurchaseDate,
        qty:+p.Quantity,remaining:+p.Remaining,ctPrice:cur,newPrice:Math.round(price*100)/100,how,
        from:pick?pick.date+" "+pick.merchant:(rc.length+" receipts"),action,newStore,newDate,details});
    }
    out.overwrite=o.overwrite; return out;
  }
  const money=x=>"$"+(+x).toFixed(2);
  const edits=(pl,x)=>x.action==="fill"||(pl.overwrite&&x.action==="change");
  function table(pl){ const c={}; pl.forEach(x=>{ c[x.action]=(c[x.action]||0)+1; if(x.details) c.details=(c.details||0)+1; });
    return ["price | details | iPurchase | wine | CT store, date, qty | CT price -> new | store, date -> new | basis",
      ...pl.map(x=>[x.action,x.details?"set":"-",x.iPurchase,x.wine+(x.size!=="750ml"?" ("+x.size+")":""),x.ctStore+", "+x.ctDate+", "+x.qty,
        money(x.ctPrice)+" -> "+money(edits(pl,x)?x.newPrice:x.ctPrice),x.details?x.newStore+", "+x.newDate:"unchanged",x.how+": "+x.from].join(" | ")),
      "totals: "+Object.entries(c).map(([k,v])=>k+" "+v).join(", ")+" (records to save: "+pl.filter(x=>edits(pl,x)||x.details).length+")"].join("\n"); }

  /* the edit form, re-sent as CellarTracker filled it in, with only BottleCost, StoreName and PurchaseDate changed
     (each only when the plan says so) */
  async function editFields(x,pl){
    const d=doc(await req("/purchase.asp?iWine="+encodeURIComponent(x.iWine)+"&iPurchase="+encodeURIComponent(x.iPurchase)));
    const f=[...d.forms].find(f=>/purchase\.asp/i.test(f.getAttribute("action")||"")&&f.querySelector('[name="iPurchase"]'));
    if(!f) throw new Error("No edit form for purchase "+x.iPurchase);
    const v=n=>{ const e=f.querySelector('[name="'+n+'"]'); return e?e.value:""; };
    if(v("iPurchase")!==String(x.iPurchase)||v("Action")!=="Edit") throw new Error("Unexpected form for purchase "+x.iPurchase);
    const setPrice=!pl||edits(pl,x), set={};
    if(setPrice) set.BottleCost=x.newPrice.toFixed(2);
    if(x.details){ set.StoreName=x.newStore; set.PurchaseDate=x.newDate; }
    const pairs=[], seen={};
    for(const e of f.elements){ if(!e.name||e.disabled) continue;
      if((e.type==="radio"||e.type==="checkbox")&&!e.checked) continue;
      if(e.type==="submit"||e.type==="button"||e.type==="file") continue;
      if(e.tagName==="SELECT"&&e.multiple){ [...e.selectedOptions].forEach(op=>pairs.push([e.name,op.value])); continue; }
      if(e.name in set){ pairs.push([e.name,set[e.name]]); seen[e.name]=1; continue; }
      pairs.push([e.name,e.value]); }
    for(const k of Object.keys(set)) if(!seen[k]) throw new Error("Edit form for purchase "+x.iPurchase+" has no "+k+" field");
    if(!pairs.some(([k])=>k==="DeliveryState")) throw new Error("Edit form for purchase "+x.iPurchase+" has no delivery state selected; not saving");
    return pairs;
  }

  async function apply(pl,o){
    o=o||{};
    if(o.confirm!=="yes, update CellarTracker") throw new Error('Show CTP.table(plan) to the owner, then pass {confirm:"yes, update CellarTracker"}');
    const todo=pl.filter(x=>edits(pl,x)||x.details), done=[], gap=o.gap==null?90000:o.gap;
    const want=x=>({price:edits(pl,x)?x.newPrice:x.ctPrice,store:x.details?x.newStore:x.ctStore,date:x.details?x.newDate:x.ctDate});
    const found=(rows,x)=>{ const w=want(x); return rows.find(r=>r.iWine===String(x.iWine)&&r.Size===x.size&&+r.Quantity===x.qty&&
      r.StoreName===w.store&&r.PurchaseDate===w.date&&Math.abs((+r.Price||0)-w.price)<0.01); };
    let stopped=null;
    for(const x of todo){
      /* CellarTracker takes about one save a minute and answers 429 to quicker ones (29 Nov), so saves are
         spaced by o.gap ms (default 90 s) */
      if(done.length&&gap>0) await sleep(gap);
      if(!Number.isInteger(x.qty)||x.qty<=0||!/^\d+$/.test(String(x.iPurchase))) throw new Error("Bad plan entry for purchase "+x.iPurchase);
      try{
        const pairs=await editFields(x,pl);
        let h;
        try{ h=await req("/purchase.asp",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:body(pairs)}); }
        catch(e){ if(e.code!=="rate_limited") throw e;
          /* re-check CellarTracker before deciding: a 429 save is often taken anyway; one that was not stops the run */
          await sleep(WAIT); if(!found(await purchases(),x)) throw new Error("CellarTracker rate limit (429) on the save of purchase "+x.iPurchase+" and it was not taken: wait a few minutes, then re-run plan() and apply()"); h=""; }
        /* a refused save comes back as the edit form with a "Validation Note" */
        const vn=(h.match(/Validation Note:\s*([^<]*)/)||[])[1];
        if(vn) throw new Error("CellarTracker refused the save of purchase "+x.iPurchase+": "+vn.trim());
      }catch(e){ stopped=String(e.message||e); break; }
      done.push(x);
      if(typeof o.progress==="function") o.progress(done.length,todo.length);
    }
    await sleep(1500);
    /* CellarTracker gives a purchase a new iPurchase id when it is saved: find it again by wine, size, bottles
       and the store and date it should now have */
    const now=await purchases(), res=done.map(x=>{ const w=want(x), p=found(now,x)||{};
      return {iPurchase:x.iPurchase,wine:x.wine,before:{price:x.ctPrice,store:x.ctStore,date:x.ctDate},wanted:w,
        after:{price:+p.Price,store:p.StoreName,date:p.PurchaseDate},ok:!!p.iPurchase}; });
    return {edited:res.length,ok:res.filter(r=>r.ok).length,left:todo.length-done.length,stopped,results:res};
  }

    const timing=(space,wait)=>{ SPACE=space; WAIT=wait; };
  window.CTP={version:"1.2",load,plan,table,apply,editFields,timing};
})();
