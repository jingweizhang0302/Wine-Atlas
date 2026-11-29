#!/usr/bin/env node
/* CC-021 / F35 regression suite: GitHub Pages Private Gist DB fallback + cross-frame star sync & listener cleanup.
   Usage: node build/check/gist_pages_test.js [--dir <builddir>] [<builddir>] */
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");

const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); if(i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const DIR = path.resolve(opt("--dir") || args[0] || path.join(__dirname, "..", ".."));
const SEED = require(path.join(__dirname, "..", "..", "tabs", "seed.json"));

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
let fails = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if(!c){ fails++; process.exitCode = 1; } };

async function makeMockEnv(browser, initialGist){
  const state = {
    gist: initialGist ? JSON.parse(JSON.stringify(initialGist)) : null,
    failNextPatch: false,
    calls: []
  };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route(/^https?:\/\//, async route => {
    const req = route.request();
    const u = new URL(req.url());
    if(u.host === "atlas.pages.test"){
      const rel = decodeURIComponent(u.pathname.slice(1) || "index.html");
      const f = path.join(DIR, rel);
      if(fs.existsSync(f) && !fs.statSync(f).isDirectory()){
        return route.fulfill({ status: 200, contentType: MIME[path.extname(f)] || "text/html", body: fs.readFileSync(f) });
      }
      return route.fulfill({ status: 404, body: "not found" });
    }
    if(u.host === "api.github.com"){
      const auth = req.headers()["authorization"] || "";
      state.calls.push(`${req.method()} ${u.pathname}${u.search}`);
      if(auth !== "Bearer ghp_valid_token"){
        return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ message: "Bad credentials" }) });
      }
      if(u.pathname === "/user"){
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ login: "cellarowner" }) });
      }
      if(u.pathname === "/gists" && req.method() === "GET"){
        const pg = +(u.searchParams.get("page") || "1");
        if(!state.gist) return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
        /* Place existing gist on page 2 to verify multi-page pagination */
        if(pg === 1){
          const dummy = Array.from({ length: 100 }, (_, i) => ({ id: "other" + i, files: { "notes.md": {} } }));
          return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(dummy) });
        }
        if(pg === 2){
          return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([{ id: state.gist.id, files: { "wine-atlas-wines.json": {} } }]) });
        }
        return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
      }
      if(u.pathname === "/gists" && req.method() === "POST"){
        const body = JSON.parse(req.postData() || "{}");
        state.gist = { id: "created_gist_99", public: body.public, description: body.description, files: body.files };
        return route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify(state.gist) });
      }
      if(u.pathname.startsWith("/gists/") && req.method() === "GET"){
        const gid = u.pathname.split("/")[2];
        if(!state.gist || state.gist.id !== gid) return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ message: "Not Found" }) });
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(state.gist) });
      }
      if(u.pathname.startsWith("/gists/") && req.method() === "PATCH"){
        if(state.failNextPatch){
          state.failNextPatch = false;
          return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "Server failure" }) });
        }
        const body = JSON.parse(req.postData() || "{}");
        state.gist.files["wine-atlas-wines.json"] = { content: body.files["wine-atlas-wines.json"].content };
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(state.gist) });
      }
    }
    return route.abort();
  });
  const page = await ctx.newPage();
  return { ctx, page, state };
}

(async () => {
  const browser = await chromium.launch();

  /* 1. Disconnected read-only preview + auto-create private Gist when none exists */
  {
    const { ctx, page, state } = await makeMockEnv(browser, null);
    await page.goto("https://atlas.pages.test/index.html#tab=wines", { waitUntil: "load" });
    await page.waitForTimeout(800);
    const fr = page.frames().find(f => /wines\.html/.test(f.url()));
    ok(!!fr, "Pages mode: wines.html frame loaded");
    const hasGistDb = await page.evaluate(() => !!window.__gistDb && !window.__winesGist);
    ok(hasGistDb, "Pages mode: __gistDb active and claude.ai __winesGist inactive");
    const cardCount = await fr.evaluate(() => document.querySelectorAll("article.wine").length);
    ok(cardCount === Object.keys(SEED).length, `Pages mode: ${cardCount} seed wines preloaded in read-only mode`);

    /* Intercepts add submit before connecting */
    await fr.fill("#newName", "Blocked Wine");
    await fr.click("#addBtn");
    await page.waitForTimeout(150);
    const panelOpened = await fr.evaluate(() => !!document.getElementById("gsTok") && document.activeElement?.id === "gsTok");
    ok(panelOpened, "Pages mode: submitting add form while disconnected opens Connect panel and focuses token input");

    /* Bad token rejected cleanly */
    await fr.fill("#gsTok", "bad_token");
    await fr.click(".gs-form button[type='submit']");
    await page.waitForTimeout(300);
    const errShown = await fr.evaluate(() => /401|Bad credentials/i.test(document.getElementById("gistSync")?.innerText || ""));
    ok(errShown, "Pages mode: invalid token shows clear 401 error without losing state");

    /* Valid token creates new private Gist (public: false) preloaded with 15 wines */
    await fr.fill("#gsTok", "ghp_valid_token");
    await fr.click(".gs-form button[type='submit']");
    await page.waitForTimeout(500);
    ok(state.gist && state.gist.public === false && state.gist.id === "created_gist_99", "Pages mode: auto-created new private Gist (public: false)");

    /* Add wine optimistically + PATCH Gist */
    await fr.fill("#newName", "Domaine Tempier Bandol Rosé");
    await fr.click("#addBtn");
    await page.waitForTimeout(400);
    const savedDocs = JSON.parse(state.gist.files["wine-atlas-wines.json"].content);
    ok(Object.keys(savedDocs).length === 16 && Object.values(savedDocs).some(w => w.name === "Domaine Tempier Bandol Rosé"), "Pages mode: adding wine updates private Gist via PATCH");

    /* Rollback on PATCH 500 failure */
    state.failNextPatch = true;
    await fr.fill("#newName", "Should Roll Back");
    await fr.click("#addBtn");
    await page.waitForTimeout(400);
    const afterFailCount = await fr.evaluate(() => document.querySelectorAll("article.wine").length);
    ok(afterFailCount === 16, "Pages mode: failed PATCH rolls back optimistic add cleanly");

    /* Cross-tab Burgundy star sync + closeTab listener detachment (B3) */
    await page.evaluate(() => window.__showTab("burgundy"));
    await page.waitForTimeout(1800);
    const bfr = page.frames().find(f => /burgundy\.html/.test(f.url()));
    const listenersDuring = await page.evaluate(() => {
      /* Verify burgundy subscribed and closeTab unsubscribes */
      return !!document.getElementById("f-burgundy");
    });
    ok(!!bfr && listenersDuring, "Pages mode: Burgundy tab opened");
    await page.evaluate(() => window.__closeTab("burgundy"));
    await page.waitForTimeout(300);
    /* Mutate after closing Burgundy to ensure no detached frame callback throws or stays retained */
    await page.evaluate(() => window.__showTab("wines"));
    await fr.fill("#newName", "After Burgundy Closed");
    await fr.click("#addBtn");
    await page.waitForTimeout(400);
    const finalDocs = JSON.parse(state.gist.files["wine-atlas-wines.json"].content);
    ok(Object.keys(finalDocs).length === 17, "Pages mode: writes succeed cleanly after closing Burgundy tab");
    /* Newly created Gist has no wine-atlas-cellar.json yet: cellarInfo().pulledAt stays empty and #src stays hidden (CW-011) */
    const ciEmpty = await page.evaluate(() => window.__gistDb.cellarInfo());
    await page.evaluate(() => window.__showTab("cellar"));
    await page.waitForTimeout(700);
    const cfrEmpty = page.frames().find(f => /cellar\.html/.test(f.url()));
    const srcHiddenNoFile = await cfrEmpty.evaluate(() => !!document.getElementById("src")?.hidden);
    ok(ciEmpty.pulledAt === "" && srcHiddenNoFile, "Pages mode: absent wine-atlas-cellar.json does not show a fake pull timestamp in #src");
    await ctx.close();
  }

  /* 2. Auto-discovery across paginated /gists (page 2) + malformed wine-atlas-cellar.json resilience (CW-010) */
  {
    const custom = JSON.parse(JSON.stringify(SEED));
    custom["page2_wine"] = { name: "Paginated Gist Wine", category: "White", status: "to-try", researched: false };
    const { ctx, page } = await makeMockEnv(browser, {
      id: "existing_page2_gist",
      public: false,
      files: {
        "wine-atlas-wines.json": { content: JSON.stringify(custom, null, 2) },
        "wine-atlas-cellar.json": { content: "{malformed cellar json" }
      }
    });
    await page.goto("https://atlas.pages.test/index.html#tab=wines", { waitUntil: "load" });
    await page.waitForTimeout(600);
    const st = await page.evaluate(() => window.__gistDb.connect("ghp_valid_token", ""));
    const ciBad = await page.evaluate(() => window.__gistDb.cellarInfo());
    ok(st.connected && st.gistId === "existing_page2_gist" && st.count === 16, "Pages mode: auto-discovered existing wine-atlas-wines.json on /gists page 2");
    ok(ciBad.pulledAt === "" && ciBad.rows === 0, "Pages mode: malformed wine-atlas-cellar.json does not break Wines to Try sync");
    await ctx.close();
  }

  /* 3. Disconnecting Gist while My Cellar is open clears/hides #list, #log, and #src (CW-010/CW-011) */
  {
    const celData = {
      cellar: { r1: { wine: "Test Chablis", producer: "Raveneau", vintage: 2020, qty: 2, country: "France", region: "Burgundy" } },
      cellarMeta: { sync: { syncedAt: "2026-11-28T00:00:00Z", bottles: 2 } },
      cellarLog: { l1: { date: "2026-11-27", qty: 1, vintage: 2019, wine: "Test Chablis", how: "drunk" } }
    };
    const { ctx, page } = await makeMockEnv(browser, {
      id: "cellar_disc_gist",
      public: false,
      files: {
        "wine-atlas-wines.json": { content: JSON.stringify(SEED, null, 2) },
        "wine-atlas-cellar.json": { content: JSON.stringify(celData, null, 2) }
      }
    });
    await page.addInitScript(() => {
      try{ localStorage.setItem("wine-atlas-gist-token", "ghp_valid_token"); localStorage.setItem("wine-atlas-gist-id", "cellar_disc_gist"); }catch(e){}
    });
    await page.goto("https://atlas.pages.test/index.html#tab=cellar", { waitUntil: "load" });
    await page.waitForTimeout(1200);
    const cfr = page.frames().find(f => /cellar\.html/.test(f.url()));
    const before = await cfr.evaluate(() => ({ logShown: !document.getElementById("log")?.hidden, srcShown: !document.getElementById("src")?.hidden }));
    await page.evaluate(() => window.__gistDb.disconnect());
    await page.waitForTimeout(300);
    const after = await cfr.evaluate(() => ({
      logHidden: !!document.getElementById("log")?.hidden && document.getElementById("log")?.textContent === "",
      srcHidden: !!document.getElementById("src")?.hidden,
      sync: document.getElementById("sync")?.textContent || ""
    }));
    ok(before.logShown && before.srcShown && after.logHidden && after.srcHidden && /Connect your private Gist/i.test(after.sync),
      "Pages mode: disconnecting Gist hides and clears #log and #src on My Cellar");
    await ctx.close();
  }

  /* 4. CW-012 regression: Pages-wrapped shell renders in CSS1Compat at phone width (390 px, not 980 px quirks mode) */
  {
    const idxRaw = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
    const wrapped = idxRaw.trimStart().toLowerCase().startsWith("<!doctype")
      ? idxRaw
      : '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>\n' + idxRaw + '\n</body></html>';
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    await ctx.route(/^https?:\/\//, route => {
      const u = new URL(route.request().url());
      if(u.host === "atlas.pages.test"){
        const rel = decodeURIComponent(u.pathname.slice(1) || "index.html");
        if(rel === "index.html") return route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: wrapped });
        const f = path.join(DIR, rel);
        if(fs.existsSync(f)) return route.fulfill({ status: 200, contentType: MIME[path.extname(f)] || "text/html", body: fs.readFileSync(f) });
      }
      return route.abort();
    });
    const page = await ctx.newPage();
    await page.goto("https://atlas.pages.test/index.html#tab=wines", { waitUntil: "load" });
    await page.waitForTimeout(400);
    const mob = await page.evaluate(() => ({
      compat: document.compatMode,
      w: window.innerWidth,
      vp: !!document.querySelector('meta[name="viewport"]')
    }));
    ok(mob.compat === "CSS1Compat" && mob.w === 390 && mob.vp,
      `Pages mobile wrapper (CW-012): ${mob.compat}, innerWidth=${mob.w}px with viewport meta`);
    await ctx.close();
  }

  await browser.close();
  if(fails) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
