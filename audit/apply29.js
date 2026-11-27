/* Wine-Searcher links: California sellers only, no "by request", no in-bond, no auctions
   (/1/usa-ca/-/ndpe); a switch in the producer panel lets auctions in (/1/usa-ca/-/ndtpe).
   The choice is remembered per browser. Runs after apply28.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep(`  return "https://www.wine-searcher.com/find/"+q;
}`,`  return "https://www.wine-searcher.com/find/"+q+wsSuffix();
}
/* path after the query: all vintages (1), California (usa-ca), default currency (-), then the
   seller filters — n, d, p, e always; t lets auction listings in (checked on the site by the user: ndpe drops auctions, ndtpe shows them) */
let WS_AUCT=false; try{ WS_AUCT=localStorage.getItem("atlas-ws-auction")==="1"; }catch(e){}
const wsSuffix=()=>"/1/usa-ca/-/"+(WS_AUCT?"ndtpe":"ndpe");
function setWsAuction(on){
  WS_AUCT=!!on; try{ localStorage.setItem("atlas-ws-auction",WS_AUCT?"1":"0"); }catch(e){}
  document.querySelectorAll("a.wl-ws").forEach(a=>{ a.href=a.href.replace(/\\/1\\/usa-ca\\/-\\/nd(t?)pe$/,wsSuffix()); });
  document.querySelectorAll("[data-wsauct]").forEach(c=>{ c.checked=WS_AUCT; });
}`);
/* the switch, in the drawer above the wine list */
rep("  h+=`<div class=\"dw-sec\">Best known for</div>`;",
"  h+=`<div class=\"dw-sec\">Best known for</div>`\n    + `<label class=\"wsopt\"><input type=\"checkbox\" data-wsauct ${WS_AUCT?\"checked\":\"\"}> Include auctions in Wine-Searcher results</label>`\n    + `<p class=\"wsnote\">WS searches Wine-Searcher for California sellers, leaving out \"by request\" and in-bond offers; CT searches CellarTracker.</p>`;");
rep("function closeDom(){",`document.addEventListener("change",e=>{ const c=e.target.closest&&e.target.closest("[data-wsauct]"); if(c) setWsAuction(c.checked); });
function closeDom(){`);
rep(".wl{display:inline-flex;",`.wsopt{display:flex;align-items:center;gap:7px;font-size:12.5px;color:var(--ink-2);margin:2px 0 4px;cursor:pointer}
.wsopt input{accent-color:var(--accent);width:15px;height:15px;margin:0}
.wsnote{font-size:11.5px;color:var(--ink-3);margin:0 0 10px;line-height:1.4}
.wl{display:inline-flex;`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply29 done");
