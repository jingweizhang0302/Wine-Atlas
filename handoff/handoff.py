#!/usr/bin/env python3
"""Package Wine Atlas changes for another Claude instance.

    python3 handoff.py full          # everything on top of build/original (first run)
    python3 handoff.py incremental   # only what changed since the last package
    python3 handoff.py status        # what an incremental run would include, writes nothing

Tracked: every file under wine-atlas/ except handoff/packages/ and handoff/state.json.
Each package goes to handoff/packages/<name>/:
  - HANDOFF.md: start here
  - PRIMER.md, CHANGELOG.md, SOURCES.md, memory/: context, sources and licences, project memory
  - manifest.json
  - files/
  - <name>.zip next to the folder: the single file to hand over
  - <name>.db.json: the row for the Handoff log artifact (ArtifactData set, collection
    "packages", doc id = <name>)

state.json records what the last package covered (file hashes, changelog entries), so the
next incremental run includes only what is new since. Nothing is written when nothing changed.
"""
import hashlib, json, os, re, shutil, sys, zipfile, datetime

H = os.path.dirname(os.path.abspath(__file__))          # wine-atlas/handoff
ROOT = os.path.dirname(H)                               # wine-atlas
PKGS = os.path.join(H, "packages")
STATE = os.path.join(H, "state.json")
ARTIFACT = "https://claude.ai/artifact/8FxjUAy9QeE78biFA7KL6x"
MEMORY = os.environ.get("ATLAS_MEMORY", "/tmp/claude/memory/team/silo")   # project memory, snapshotted into each package
LOG_ARTIFACT = "https://claude.ai/artifact/HRYDfPzCuT1qSAvnfcSc4C"   # Handoff log page; rows go in its "packages" collection

def tracked():
    out = {}
    for d, dirs, files in os.walk(ROOT):
        rel_d = os.path.relpath(d, ROOT)
        if rel_d == "handoff/packages" or rel_d.startswith("handoff/packages/"):
            dirs[:] = []; continue
        dirs[:] = sorted(x for x in dirs if not x.startswith(".") and x != "__pycache__")
        for f in sorted(files):
            rel = os.path.normpath(os.path.join(rel_d, f))
            if rel in ("handoff/state.json", "build/check/report.md", "build/check/report.json") or f.startswith(".") or f.endswith(".pyc"): continue
            p = os.path.join(ROOT, rel)
            with open(p, "rb") as fh: out[rel] = hashlib.sha256(fh.read()).hexdigest()
    return out

def entries():
    """changelog entries as (id, text), skipping the template inside the code fence"""
    s = open(os.path.join(H, "CHANGELOG.md"), encoding="utf-8").read()
    s = re.sub(r"```.*?```", "", s, flags=re.S)
    parts = re.split(r"(?m)^(?=## C\d{3} )", s)
    return [(re.match(r"## (C\d{3})", p).group(1), p.strip()) for p in parts if re.match(r"## C\d{3} ", p)]

def load_state():
    if os.path.exists(STATE): return json.load(open(STATE))
    return None

def plan(mode):
    st = load_state(); now = tracked(); ents = entries()
    if mode == "full" or st is None:
        base = "build/original (the pages as imported on 2026-11-24)"
        files = sorted(now); removed = []; new_ents = ents; kind = "full"
    else:
        old = st["files"]
        files = sorted(k for k in now if old.get(k) != now[k])
        removed = sorted(k for k in old if k not in now)
        seen = set(st.get("entries", []))
        new_ents = [e for e in ents if e[0] not in seen]
        base = "package %s" % st["last_package"]; kind = "incremental"
    return st, now, ents, files, removed, new_ents, base, kind

def feedback_check(out):
    """Runs build/check/check_feedback.js (every tab against the owner's past requests) on the
    published pages, saves its report in the package, and returns a short summary for HANDOFF.md."""
    import subprocess
    js = os.path.join(ROOT, "build", "check", "check_feedback.js")
    if not os.path.exists(js): return "_build/check/check_feedback.js is missing, so no check was run._"
    try:
        r = subprocess.run(["node", js, "--out", out], capture_output=True, text=True, timeout=2400)
    except Exception as e:
        return "_The feedback check could not run: %s._" % e
    fails = [l.strip() for l in r.stdout.splitlines() if l.startswith("  ")]
    if r.returncode == 0: return "All tabs pass every rule (report: `report.md` in this package)."
    return ("**%d failures** on the published pages (full report: `report.md` in this package):\n\n" % len(fails)
            + "\n".join("- " + f for f in fails[:40]) + ("\n- …" if len(fails) > 40 else ""))

def write(mode):
    st, now, ents, files, removed, new_ents, base, kind = plan(mode)
    if kind == "incremental" and not files and not removed and not new_ents:
        print("NO CHANGES since package %s; nothing written." % st["last_package"]); return None
    today = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    name = "%s-%s" % (today, kind); n = 2
    while os.path.exists(os.path.join(PKGS, name)): name = "%s-%s-%d" % (today, kind, n); n += 1
    out = os.path.join(PKGS, name); os.makedirs(os.path.join(out, "files"))
    for rel in files:
        dst = os.path.join(out, "files", rel); os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(os.path.join(ROOT, rel), dst)
    # context at the package root: primer, change log, sources, and a snapshot of project memory
    for f in ("PRIMER.md", "CHANGELOG.md", "SOURCES.md"):
        if os.path.exists(os.path.join(H, f)): shutil.copy2(os.path.join(H, f), os.path.join(out, f))
    mem_n = 0
    if os.path.isdir(MEMORY):
        os.makedirs(os.path.join(out, "memory"))
        for f in sorted(os.listdir(MEMORY)):
            if f.endswith(".md"): shutil.copy2(os.path.join(MEMORY, f), os.path.join(out, "memory", f)); mem_n += 1
    primer = open(os.path.join(H, "PRIMER.md"), encoding="utf-8").read()
    check = feedback_check(out)
    changed_pages = [f for f in files if f in ("index.html", "burgundy.html", "chablis.html", "wines.html")]
    L = []
    L.append("# Wine Atlas handoff package: %s\n" % name)
    L.append("**Kind:** %s. **Built on:** %s. **Artifact:** %s\n" % (kind, base, ARTIFACT))
    L.append("## How to load this\n")
    if kind == "full":
        L.append("1. Unzip. `files/` is the complete `wine-atlas/` folder: the published pages, the imported originals in `files/build/original/`, and every add-on, data file and script layered on top of them.")
    else:
        L.append("1. Unzip. `files/` holds only the files added or changed since %s, at their paths inside `wine-atlas/`. Copy them over your copy of the folder (from the previous packages), and delete the files listed under \"Removed\"." % base)
    L.append("   Next to `files/`: `PRIMER.md`, the full `CHANGELOG.md`, `SOURCES.md` (every data source with its licence and URL) and `memory/` (%d project-memory notes as of this package, `MEMORY.md` is the index)." % mem_n)
    L.append("2. Read the primer below (what the atlas is, how the build works, data sources and limits), then the changes in this package.")
    L.append("3. To update the artifact:")
    L.append("   - Rebuild with `python3 build/build_rel.py` if you change anything in `build/`.")
    L.append("   - Then publish `index.html` with every built tab page as supporting files (the list is in the primer's \"How to update the artifact\"), to %s. Only the owner's account can update that URL; from any other account, publish a new artifact." % ARTIFACT)
    L.append("   - Carry the db + user capabilities over. The `wines` database lives in the artifact, not in these files.")
    if kind == "incremental":
        L.append("4. Pages changed in this package: %s." % (", ".join(changed_pages) if changed_pages else "none (the published pages are unchanged)"))
    L.append("\n## Changes in this package\n")
    if new_ents:
        for _, t in new_ents: L.append(t.replace("\n## ", "\n### ").replace("## ", "### ", 1) + "\n")
    else:
        L.append("_No change-log entries were written for these file changes; see the file list._\n")
    L.append("## Feedback check\n")
    L.append(check + "\n")
    L.append("## Files in this package (%d)\n" % len(files))
    for f in files: L.append("- `%s`" % f)
    if removed:
        L.append("\n## Removed since %s (%d)\n" % (base, len(removed)))
        for f in removed: L.append("- `%s`" % f)
    L.append("\n---\n")
    L.append(primer.replace("\n# ", "\n## ").replace("# ", "## ", 1) if primer.startswith("# ") else primer)
    open(os.path.join(out, "HANDOFF.md"), "w", encoding="utf-8").write("\n".join(L) + "\n")
    man = {"package": name, "kind": kind, "built_on": base, "artifact": ARTIFACT, "created_utc": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
           "entries": [e[0] for e in new_ents], "files": {f: now[f] for f in files}, "removed": removed}
    json.dump(man, open(os.path.join(out, "manifest.json"), "w"), indent=1)
    z = os.path.join(PKGS, name + ".zip")
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for d, _, fs in os.walk(out):
            for f in fs:
                p = os.path.join(d, f); zf.write(p, os.path.join(name, os.path.relpath(p, out)))
    # the row for the Handoff log artifact's `packages` collection (doc id = package name)
    def ent(t):
        m = re.match(r"## (C\d{3}) · (\S+) · (.+)", t.splitlines()[0]); pub = re.search(r"(?m)^- \*\*Published:\*\* (.+?)\.?$", t)
        return {"id": m.group(1), "date": m.group(2), "title": m.group(3).strip(), "published": pub.group(1) if pub else ""}
    row = {"name": name, "kind": kind, "createdUtc": man["created_utc"], "builtOn": base, "sizeBytes": os.path.getsize(z),
           "fileCount": len(files), "removedCount": len(removed), "pagesChanged": changed_pages,
           "zip": "wine-atlas/handoff/packages/%s.zip" % name, "entries": [ent(t) for _, t in new_ents]}
    json.dump(row, open(os.path.join(PKGS, name + ".db.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump({"last_package": name, "created_utc": man["created_utc"], "files": now, "entries": [e[0] for e in ents]},
              open(STATE, "w"), indent=1)
    print("WROTE", out, "and", z, "(%d files, %d removed, %d change-log entries, zip %.1f MB)" % (len(files), len(removed), len(new_ents), os.path.getsize(z) / 1e6))
    return out

if __name__ == "__main__":
    mode = (sys.argv[1] if len(sys.argv) > 1 else "incremental")
    if mode == "status":
        st, now, ents, files, removed, new_ents, base, kind = plan("incremental")
        print(json.dumps({"kind": kind, "since": base, "changed": files, "removed": removed, "entries": [e[0] for e in new_ents]}, indent=1))
    elif mode in ("full", "incremental"):
        write(mode)
    else:
        sys.exit(__doc__)
