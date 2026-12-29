#!/usr/bin/env node
/* Fast static data & build hygiene check (F38, CC-023): <0.5 s.
   Usage: node build/check/static_check.js [--dir <builddir>] [--check-git] */
const fs = require("fs"), path = require("path"), cp = require("child_process");

const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); if(i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const flag = k => { const i = args.indexOf(k); if(i < 0) return false; args.splice(i, 1); return true; };

const SRC = path.resolve(__dirname, "..", "..");
const DIR = path.resolve(opt("--dir") || args[0] || SRC);
const CHECK_GIT = flag("--check-git");

let fails = 0;
const ok = (cond, msg) => {
  console.log((cond ? "PASS " : "FAIL ") + msg);
  if(!cond){ fails++; process.exitCode = 1; }
};

/* 1. Built HTML pages exist, non-empty, and contain no unreplaced build markers */
const PAGES = [
  "index.html", "oldworld.html", "burgundy.html", "chablis.html",
  "bordeaux.html", "nrhone.html", "srhone.html", "loire.html",
  "jura.html", "piedmont.html", "rioja.html", "cellar.html", "wines.html"
];
const MARKERS = ["/*@WINES_SEED@*/", "/*@CELLAR_MARKET@*/null", "/*@CELLAR_SNAP@*/null", "/*@REGION_BASE_CSS@*/", "/*@SHARED_TAB_CSS@*/", "<!--DATA-->", "%%TITLE%%", "%%NAME%%"];
const missingPages = [], badMarkers = [];
for(const f of PAGES){
  const p = path.join(DIR, f);
  if(!fs.existsSync(p) || fs.statSync(p).size < 1000){ missingPages.push(f); continue; }
  const s = fs.readFileSync(p, "utf8");
  for(const m of MARKERS){ if(s.includes(m)) badMarkers.push(`${f} (${m})`); }
}
ok(missingPages.length === 0, `all ${PAGES.length} built HTML pages present in ${path.relative(SRC, DIR) || "."}` + (missingPages.length ? `: missing ${missingPages.join(", ")}` : ""));
ok(badMarkers.length === 0, "no unreplaced template markers in built pages" + (badMarkers.length ? `: ${badMarkers.join(", ")}` : ""));

/* 2. Cross-file JSON data integrity */
const readJson = rel => JSON.parse(fs.readFileSync(path.join(SRC, rel), "utf8"));
const exp = readJson("data/cellar-export.json");
const mkt = readJson("data/cellar-market.json");
const crit = readJson("tabs/cellar-critics.json");
const blends = readJson("tabs/cellar-blends.json");
const wins = readJson("tabs/cellar-windows.json");
const seed = readJson("tabs/seed.json");

const cellarRows = (exp.collections && exp.collections.cellar) || [];
const rowIds = new Set(cellarRows.map(r => r.id));
const iwines = new Set(cellarRows.map(r => String(r.data && r.data.iWine)).filter(Boolean));

const missMkt = [...rowIds].filter(id => !(id in (mkt.prices || {})));
const extraMkt = Object.keys(mkt.prices || {}).filter(id => !rowIds.has(id));
ok(missMkt.length === 0 && extraMkt.length === 0, `cellar-market.json aligns 1:1 with ${rowIds.size} cellar rows` + (missMkt.length || extraMkt.length ? ` (miss=${missMkt.length}, extra=${extraMkt.length})` : ""));

const missCrit = [...iwines].filter(iw => !(iw in (crit.wines || {})));
ok(missCrit.length === 0, `cellar-critics.json covers all ${iwines.size} cellar iWines`);

const missBlends = [...iwines].filter(iw => !(iw in (blends.wines || {})));
const badKind = Object.entries(blends.wines || {}).filter(([, b]) => !["v", "t", "r", "g", "u"].includes(b.k)).map(([k]) => k);
ok(missBlends.length === 0 && badKind.length === 0, `cellar-blends.json covers all ${iwines.size} cellar iWines with valid tags`);

/* drinking windows (CC-038): every wine has one, first year <= last year, an estimate always says from what */
const yr = y => Number.isInteger(y) && y >= 1950 && y <= 2100;
const missWins = [...iwines].filter(iw => !(iw in (wins.wines || {})));
const noVint = new Set(cellarRows.filter(r => String(r.data.vintage) === "1001").map(r => String(r.data.iWine))); /* 1001 = no vintage: may have no first year */
const badWins = Object.entries(wins.wines || {}).filter(([iw, w]) => !["c", "p", "e"].includes(w.k) || !(yr(w.f) || (!("f" in w) && noVint.has(iw))) || !yr(w.t) || w.f > w.t || (w.k === "e" && !w.n) || (w.k === "c" && !(w.w && w.w.length) && !w.n) || (w.k === "p" && !(w.src && w.src.length))).map(([k]) => k);
ok(missWins.length === 0 && badWins.length === 0, `cellar-windows.json covers all ${iwines.size} cellar iWines with valid windows` + (missWins.length || badWins.length ? ` (missing: ${missWins.slice(0, 5).join(", ")}; invalid: ${badWins.slice(0, 5).join(", ")})` : ""));

/* 3. External URL safety across JSON datasets (must be https?://) */
const badUrls = [];
const checkUrl = (where, u) => { if(u && !/^https?:\/\//i.test(String(u))) badUrls.push(`${where}: ${u}`); };
Object.entries(crit.wines || {}).forEach(([iw, c]) => {
  (c.src || []).forEach(u => checkUrl(`critics[${iw}].src`, u));
  (c.rv || []).forEach(r => checkUrl(`critics[${iw}].rv`, r.u));
  (c.old || []).forEach(r => checkUrl(`critics[${iw}].old`, r.u));
});
Object.entries(blends.wines || {}).forEach(([iw, b]) => {
  (b.src || []).forEach(u => checkUrl(`blends[${iw}].src`, u));
});
Object.entries(wins.wines || {}).forEach(([iw, w]) => {
  (w.src || []).forEach(u => checkUrl(`windows[${iw}].src`, u));
});
Object.entries(seed || {}).forEach(([id, w]) => {
  (w.sources || []).forEach(s => checkUrl(`seed[${id}].sources`, s && s.url));
  ((w.age && w.age.sources) || []).forEach(s => checkUrl(`seed[${id}].age.sources`, s && s.url));
});
ok(badUrls.length === 0, "all external URLs in critics, blends, windows, and seed JSON use http(s)://" + (badUrls.length ? `: ${badUrls.slice(0, 5).join("; ")}` : ""));
ok(Object.keys(seed || {}).length >= 15, `tabs/seed.json has ${Object.keys(seed || {}).length} preloaded wines (>= 15)`);

/* 4. Optional git working tree cleanliness check after build */
if(CHECK_GIT){
  const dirty = cp.execSync("git status --porcelain --untracked-files=no", { cwd: SRC }).toString().trim();
  ok(dirty === "", "git tracked files remain clean after build" + (dirty ? `:\n${dirty}` : ""));
}

if(fails) process.exit(1);
