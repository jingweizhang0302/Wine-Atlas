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
  "jura.html", "piedmont.html", "rioja.html", "savoie.html", "california.html", "cellar.html", "wines.html"
];
const MARKERS = ["/*@CELLAR_PLACES@*/", "/*@WINES_SEED@*/", "/*@CELLAR_MARKET@*/null", "/*@CELLAR_SNAP@*/null", "/*@REGION_BASE_CSS@*/", "/*@SHARED_TAB_CSS@*/", "<!--DATA-->", "%%TITLE%%", "%%NAME%%"];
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

/* 4. My Cellar's wines find their place on the maps (CC-037): the matcher inside the built index.html, on made-up wines */
{
  const html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
  const src = (html.match(/<script>(?:(?!<\/script>)[\s\S])*?window\.__cellarPlaces=[\s\S]*?<\/script>/) || [""])[0].replace(/^<script>|<\/script>$/g, "");
  const w = {}; let M = null;
  try { require("vm").runInNewContext(src, { window: w, document: {}, setTimeout, setInterval, clearInterval }); M = w.__cellarPlaces.match; } catch(e) {}
  const F = "France", CASES = [   /* country, region, sub-region, appellation, producer, wine -> tab|kind|slug|name */
    [F, "Burgundy", "Côte de Beaune", "Puligny-Montrachet 1er Cru", "Domaine Leflaive", "Domaine Leflaive Puligny-Montrachet 1er Cru Les Pucelles", /^burgundy\|c\|puligny-montrachet\|.*Pucelles/],
    [F, "Burgundy", "Côte de Nuits", "La Tâche", "Domaine de la Romanée-Conti", "Domaine de la Romanée-Conti La Tâche", /^burgundy\|c\|.*\|La T[aâ]che/],
    [F, "Burgundy", "Chablis", "Chablis Grand Cru", "William Fèvre", "William Fèvre Chablis Grand Cru Les Clos", /^chablis\|c\|.*Les Clos/],
    [F, "Burgundy", "Côte de Nuits", "Chambolle-Musigny 1er Cru", "Domaine X", "Domaine X Chambolle-Musigny 1er Cru Combottes", /^burgundy\|v\|chambolle-musigny\|/],   /* two vineyards share the name: the village */
    [F, "Burgundy", "Mâconnais", "Mâcon-Verzé", "Domaine Leflaive", "Domaine Leflaive Mâcon-Verzé", /^burgundy\|v\|macon-villages\|/],
    [F, "Burgundy", "", "Bourgogne Hautes-Côtes de Beaune", "Pierre-Yves Colin-Morey", "Pierre-Yves Colin-Morey Bourgogne Hautes-Côtes de Beaune Au Bout du Monde", /^burgundy\|d\|\|Pierre-Yves Colin-Morey/],   /* regional: the grower */
    [F, "Bordeaux", "Libournais", "Pomerol", "Château La Fleur de Gay", "Château La Fleur de Gay", /^bordeaux\|ch\|pomerol\|Château Lafleur de Gay/],
    [F, "Bordeaux", "Médoc", "Saint-Julien", "Château Lagrange", "Château Lagrange", /^bordeaux\|ch\|.*\|Château Lagrange/],
    [F, "Bordeaux", "Libournais", "Pomerol", "Château Lagrange", "Château Lagrange", /^bordeaux\|ap\|pomerol\|/],   /* another estate of the same name */
    [F, "Rhône", "Northern Rhône", "Hermitage", "Domaine Jean-Louis Chave", "Domaine Jean-Louis Chave Hermitage", /^nrhone\|ch\|.*Chave/],
    [F, "Rhône", "Southern Rhône", "Châteauneuf-du-Pape", "Château Rayas", "Château Rayas Châteauneuf-du-Pape", /^srhone\|ch\|.*Rayas/],
    [F, "Savoie", "", "Vin de Savoie Chignin-Bergeron", "Domaine Partagé (Gilles Berlioz)", "Domaine Partagé (Gilles Berlioz) Vin de Savoie Chignin-Bergeron Les Filles", /^savoie\|ch\|bergeron\|.*Berlioz/],
    [F, "Savoie-Bugey", "Savoie", "Roussette de Savoie Marestel", "Nobody", "Nobody Roussette de Savoie Marestel", /^savoie\|ap\|marestel\|/],   /* a cru inside its village */
    [F, "Savoie", "", "Vin de Savoie", "Nobody", "Nobody Vin de Savoie", /^oldworld\|rg\|savoie\|/],   /* no cru named: the region */
    [F, "Champagne", "", "Champagne", "Krug", "Krug Champagne Brut", /^oldworld\|rg\|champagne\|/],
    ["Italy", "Piedmont", "Langhe", "Barolo", "Nobody", "Nobody Barolo", /^piedmont\|rg\|barolo\|/],
    /* California (CC-041): the producer, or the famous vineyard its producer is listed as bottling */
    ["USA", "California", "Napa Valley", "Napa Valley", "Château Montelena", "Château Montelena", /^california\|ch\|.*\|Chateau Montelena/],
    ["USA", "California", "Sonoma County", "Russian River Valley", "Williams Selyem", "Williams Selyem Pinot Noir Rochioli Riverblock Vineyard", /^california\|vs\|russian-river-valley\|Rochioli River Block/],
    ["USA", "California", "Santa Cruz Mountains", "Santa Cruz Mountains", "Ridge", "Ridge Cabernet Sauvignon Estate", /^california\|ch\|santa-cruz-mountains\|Ridge Vineyards/],
    ["USA", "California", "", "California", "Nickle & Nickle", "Nickle & Nickle Cabernet Sauvignon Quicksilver Vineyard", /^california\|vs\|rutherford\|Quicksilver/],
    ["USA", "California", "Central Coast", "Paso Robles Adelaida District", "Daou Vineyards", "Daou Vineyards Cabernet Sauvignon Estate Cabernet \"Soul of a Lion\"", /^california\|ch\|adelaida\|DAOU Vineyards/],
    ["USA", "California", "Central Coast", "San Benito County", "Nobody", "Nobody Pinot Noir", /^california\|ap\|san-benito\|/],
    ["USA", "California", "Sonoma County", "Russian River Valley", "Nobody", "Nobody Pinot Noir Bacigalupi Vineyard", /^california\|ap\|russian-river-valley\|/],   /* not a producer listed for that vineyard: the AVA */
    ["USA", "Oregon", "Willamette Valley", "Dundee Hills", "Domaine Drouhin", "Domaine Drouhin Pinot Noir", /^$/],
    ["Mexico", "Baja California", "", "Valle de Guadalupe", "Viñas de Garza", "Viñas de Garza Amado IV", /^$/]];
  const wrong = M ? CASES.map(([country, region, subRegion, appellation, producer, wine, re]) => { const m = M({ country, region, subRegion, appellation, producer, wine }), got = m ? [m.tab, m.kind, m.slug, m.name].join("|") : ""; return re.test(got) ? "" : `${wine} (${appellation}) -> ${got || "nothing"}`; }).filter(Boolean) : ["the matcher did not run"];
  ok(wrong.length === 0, `My Cellar matcher places ${CASES.length} test wines` + (wrong.length ? `: ${wrong.join("; ")}` : ""));
}

/* 5. Map first, heavy layers after (CC-044): on every map page the ready signal comes before the vineyards with no named
      owner and the base map, both sit after it as plain text, and what comes before it stays small enough to open quickly */
{
  const MAX = 2.6e6, bad = [], sizes = [];
  for(const f of PAGES.filter(f => !["index.html", "oldworld.html", "wines.html", "cellar.html"].includes(f))){
    if(missingPages.includes(f)) continue;
    const h = fs.readFileSync(path.join(DIR, f), "utf8"), i = h.indexOf("window.__waReady=1"), before = h.slice(0, i), after = h.slice(i);
    if(i < 0){ bad.push(`${f}: no ready signal`); continue; }
    if(!/const OSMB=\{"C":\[[-\d.,]+\],"L":null,"P":\[\],"late":1\}/.test(before)) bad.push(`${f}: the base map is back in front of the page's scripts`);
    if(/"unk":\{[^}]*":"[-\d]/.test(before)) bad.push(`${f}: vineyard shapes with no named owner are back in front`);
    if(/<script type="text\/plain"/.test(before)) bad.push(`${f}: a late layer comes before the ready signal`);
    if(!/<script type="text\/plain" data-wa-osm="P">/.test(after) || !/__osmData&&__osmData\(\)/.test(after)) bad.push(`${f}: the base map never arrives`);
    if(/data-wa-unk=/.test(after) && after.lastIndexOf("__lateUnk()") < after.lastIndexOf("data-wa-unk=")) bad.push(`${f}: vineyard shapes arrive but are never drawn`);
    if(i > MAX) bad.push(`${f}: ${(i / 1e6).toFixed(2)} MB before the map works (limit ${MAX / 1e6} MB)`);
    sizes.push(i);
  }
  for(const f of ["oldworld.html", "wines.html", "cellar.html"]) if(!missingPages.includes(f) && !fs.readFileSync(path.join(DIR, f), "utf8").includes("window.__waReady=1")) bad.push(`${f}: no ready signal`);
  ok(bad.length === 0, `map pages work before their heavy layers arrive (at most ${(Math.max(0, ...sizes) / 1e6).toFixed(2)} MB first)` + (bad.length ? `: ${bad.join("; ")}` : ""));
}

/* 6. Optional git working tree cleanliness check after build */
if(CHECK_GIT){
  const dirty = cp.execSync("git status --porcelain --untracked-files=no", { cwd: SRC }).toString().trim();
  ok(dirty === "", "git tracked files remain clean after build" + (dirty ? `:\n${dirty}` : ""));
}

if(fails) process.exit(1);
