#!/usr/bin/env python3
"""Package Wine Atlas changes for another copy of the atlas, track which packages that copy has
applied, and merge packages that come back.

It works like a pull request between two copies (this project and another Claude instance).
Each package says, file by file, which version it was built on (the "base") and what it changes
it to. So the copy that receives it can tell its own edits from the sender's and merge them
three ways instead of overwriting.

    python3 handoff.py incremental           # everything changed since the merge base (see below)
    python3 handoff.py full                  # everything on top of build/original
    python3 handoff.py status                # what an incremental run would include, writes nothing
    python3 handoff.py applied               # which sent packages the other copy has applied
    python3 handoff.py mark-applied <name>… [--note "…"]
                                             # record that the other copy applied these packages
    python3 handoff.py apply <pkg.zip|dir> [--dry-run] [--theirs]
                                             # merge a package from the other copy into this one
    add --root <wine-atlas dir> to any of them to work on another folder

The merge base: what both copies are known to have. It moves only when that is confirmed:
  - mark-applied <sent package>: the base becomes that package's snapshot (the files as they
    were when it was built). Packages built after it but not yet applied stay pending, and the
    next incremental includes their changes again, so nothing is lost if one is skipped.
  - apply <package from the other copy>: the base becomes the sender's versions of its files.
Sending a package does not move the base.

Tracked: every file under wine-atlas/ except handoff/packages/, handoff/objects/,
handoff/state.json and the checker's reports.

Each package goes to handoff/packages/<name>/ (plus <name>.zip, the single file to hand over):
  - HANDOFF.md: start here
  - PRIMER.md, CHANGELOG.md, SOURCES.md, memory/: context, sources and licences, project memory
  - handoff.py: this script, so the other copy can run `apply` even if its own copy is older
  - manifest.json: package id, the package it is built on, the sending copy's instance id, and
    for each file {"base": <sha256 it starts from, or null if new>, "new": <sha256 now>};
    "removed": {path: base sha256}
  - files/: the new versions;  base/: the base versions of changed text files (three-way merges)
Next to it: <name>.state.json (the full snapshot, used when the package is marked applied) and
<name>.db.json (the row for the Handoff log artifact: ArtifactData set, collection "packages",
doc id = <name>; mark-applied sets appliedOnOther on it, so set the row again after marking;
apply writes packages/received/<name>.db.json, direction "received"). The log page's source is
handoff/log_page.html. handoff/objects/ keeps the text of tracked text files by hash, so a later
package can carry the base version of anything it changes.

apply, for each file in the package:
  - unchanged here since the base          -> take the incoming version (fast-forward)
  - already the same as the incoming one   -> nothing to do
  - changed here AND in the package        -> conflict handling:
      * CHANGELOG.md is merged by entry: new entries from both sides are kept; if both copies
        wrote the same entry number, the incoming one is renumbered to the next free number
      * other text files are merged three ways with `git merge-file`; a clean merge is written,
        a merge with overlaps is left alone here and the marked-up version saved for review
      * built pages and data files (not mergeable) keep this copy's version; the incoming one is
        saved for review. Rebuilding from the merged sources (build/build_rel.py) settles them.
    --theirs takes the incoming version for every conflict instead.
  - removed in the package: deleted here only if unchanged since the base.
Everything is reported in APPLY.md inside the unpacked package (handoff/packages/received/<name>/), with
conflict copies in conflicts/ next to it. Nothing under wine-atlas/ changes with --dry-run.
"""
import hashlib, json, os, re, shutil, subprocess, sys, tempfile, zipfile, datetime, uuid

ARTIFACT = "https://claude.ai/artifact/8FxjUAy9QeE78biFA7KL6x"
MEMORY = os.environ.get("ATLAS_MEMORY", "/tmp/claude/memory/team/silo")   # project memory, snapshotted into each package
LOG_ARTIFACT = "https://claude.ai/artifact/HRYDfPzCuT1qSAvnfcSc4C"   # Handoff log page; rows go in its "packages" collection

TEXT_EXT = {".py", ".js", ".css", ".md", ".json", ".txt", ".tsv", ".csv"}
TEXT_MAX = 2_000_000          # bigger files are data dumps: compared by hash, never line-merged
NOT_TRACKED = {"handoff/state.json", "build/check/report.md", "build/check/report.json"}

def set_root(root):
    global ROOT, H, PKGS, STATE, OBJ
    ROOT = os.path.abspath(root); H = os.path.join(ROOT, "handoff")
    PKGS = os.path.join(H, "packages"); STATE = os.path.join(H, "state.json"); OBJ = os.path.join(H, "objects")
set_root(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def utcnow(): return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
def sha(p):
    with open(p, "rb") as fh: return hashlib.sha256(fh.read()).hexdigest()

def tracked():
    out = {}
    for d, dirs, files in os.walk(ROOT):
        rel_d = os.path.relpath(d, ROOT)
        if rel_d in ("handoff/packages", "handoff/objects") or rel_d.startswith(("handoff/packages/", "handoff/objects/")):
            dirs[:] = []; continue
        dirs[:] = sorted(x for x in dirs if not x.startswith(".") and x != "__pycache__")
        for f in sorted(files):
            rel = os.path.normpath(os.path.join(rel_d, f))
            if rel in NOT_TRACKED or f.startswith(".") or f.endswith(".pyc"): continue
            out[rel] = sha(os.path.join(ROOT, rel))
    return out

def is_text(rel, size=None):
    if os.path.splitext(rel)[1] not in TEXT_EXT and not (rel.startswith("build/") and rel.endswith("page.html")): return False
    return size is None or size <= TEXT_MAX

def is_built(rel):
    """pages and data files the build scripts write: settle conflicts by rebuilding, not merging"""
    return ("/" not in rel and rel.endswith(".html")) or not is_text(rel)

# ---------- content store: text of tracked text files by hash (for base versions) ----------
def obj_put(path, h):
    dst = os.path.join(OBJ, h[:2], h)
    if not os.path.exists(dst): os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copyfile(path, dst)
def obj_get(h):
    p = os.path.join(OBJ, h[:2], h) if h else None
    return p if p and os.path.exists(p) else None
def snapshot(now):
    for rel, h in now.items():
        p = os.path.join(ROOT, rel)
        if os.path.exists(p) and is_text(rel, os.path.getsize(p)) and sha(p) == h: obj_put(p, h)

# ---------- change log ----------
def split_log(s):
    """(head, [(id, text)]): head is everything before the first entry (title, template)"""
    m = re.search(r"(?m)^## C(?:[WC]-)?\d{3} ", re.sub(r"```.*?```", lambda x: " " * len(x.group(0)), s, flags=re.S))
    if not m: return s, []
    head, body = s[:m.start()], s[m.start():]
    parts = re.split(r"(?m)^(?=## C(?:[WC]-)?\d{3} )", body)
    return head, [(re.match(r"## (C(?:[WC]-)?\d{3})", p).group(1), p.rstrip("\n")) for p in parts if re.match(r"## C(?:[WC]-)?\d{3} ", p)]
def entries(path=None):
    p = path or os.path.join(H, "CHANGELOG.md")
    return split_log(open(p, encoding="utf-8").read())[1] if os.path.exists(p) else []
def ent_hash(t):
    """an entry's identity: its text without the number and without merge notes"""
    t = re.sub(r"(?m)^- \*\*Merged:\*\* .*$\n?", "", re.sub(r"^## C(?:[WC]-)?\d{3}", "", t))
    return hashlib.sha256(t.strip().encode()).hexdigest()[:16]

def merge_changelog(base_txt, ours_txt, theirs_txt):
    """union by entry; returns (text or None on conflict, notes). Entries are matched by number,
    and by content, so a renumbered entry that comes back is not added twice."""
    _, base = split_log(base_txt) if base_txt else ("", [])
    oh, ours = split_log(ours_txt); _, theirs = split_log(theirs_txt)
    B = dict(base); O = dict(ours); notes = []
    have = {ent_hash(t) for _, t in ours}
    out = list(ours)
    def nxt(): return "C%03d" % (max([int(i[1:]) for i, _ in out if re.fullmatch(r"C\d{3}", i)] + [0]) + 1)
    for i, t in theirs:
        if ent_hash(t) in have: continue                         # already here (maybe under another number)
        if i not in O:
            out.append((i, t)); have.add(ent_hash(t)); notes.append("%s added from the other copy" % i); continue
        o = O[i]
        if i in B and ent_hash(o) == ent_hash(B[i]):             # only they edited this entry
            out = [(k, t if k == i else v) for k, v in out]; have.add(ent_hash(t)); notes.append("%s updated from the other copy" % i)
        elif i in B and ent_hash(t) == ent_hash(B[i]):           # only we edited it
            pass
        elif i not in B:                                         # both copies wrote a new entry with this number
            n = nxt(); t2 = re.sub(r"^## C(?:[WC]-)?\d{3}", "## " + n, t, count=1)
            t2 = t2.rstrip("\n") + "\n- **Merged:** written as %s on the other copy; renumbered here because both copies used that number." % i
            out.append((n, t2)); have.add(ent_hash(t)); have.add(ent_hash(t2)); notes.append("%s from the other copy renumbered to %s (both copies wrote a %s)" % (i, n, i))
        else:                                                    # both edited the same old entry
            notes.append("CONFLICT %s: both copies edited it; this copy's text kept, theirs saved in conflicts/" % i)
            return None, notes
    return oh + "\n\n".join(t for _, t in out) + "\n", notes

# ---------- state ----------
def load_state():
    st = json.load(open(STATE)) if os.path.exists(STATE) else None
    if st and "base" not in st:    # older state.json: what the last package covered was the base
        st["base"] = {"from": st.get("last_package"), "how": "sent", "at": st.get("created_utc", ""), "files": st.get("files", {}),
                      "entries": st.get("entries", []), "entry_hashes": st.get("entry_hashes", {})}
    if st:
        st.setdefault("sent", [st["last_package"]] if st.get("last_package") else [])
        st.setdefault("applied_remote", {}); st.setdefault("applied_here", {})
        st.setdefault("instance", "atlas-" + uuid.uuid4().hex[:8])
    return st
def save_state(st):
    st = dict(st); st.pop("files", None); st.pop("entries", None); st.pop("entry_hashes", None)
    json.dump(st, open(STATE, "w"), indent=1)

def plan(mode):
    st = load_state(); now = tracked(); ents = entries()
    if mode == "full" or st is None or not st["base"].get("from"):
        base = "build/original (the pages as imported on 2026-11-24)"
        files = sorted(now); removed = []; new_ents = ents; kind = "full"; old = {}
    else:
        b = st["base"]; old = b["files"]
        files = sorted(k for k in now if old.get(k) != now[k])
        removed = sorted(k for k in old if k not in now)
        seen = set(b.get("entries", [])); eh = b.get("entry_hashes", {})
        new_ents = [e for e in ents if e[0] not in seen or (e[0] in eh and eh[e[0]] != ent_hash(e[1]))]
        base = "package %s" % b["from"]; kind = "incremental"
    return st, now, ents, files, removed, new_ents, base, kind, old

def pending(st):
    """sent packages built after the merge base that the other copy has not applied"""
    b = (st or {}).get("base", {}); sent = (st or {}).get("sent", [])
    after = sent[sent.index(b["from"]) + 1:] if b.get("from") in sent else sent
    return [p for p in after if p not in st.get("applied_remote", {})]

def feedback_check(out):
    """Runs build/check/check_feedback.js (every tab against the owner's past requests) on the
    published pages, saves its report in the package, and returns a short summary for HANDOFF.md."""
    js = os.path.join(ROOT, "build", "check", "check_feedback.js")
    if os.environ.get("HANDOFF_NO_CHECK"): return "_Feedback check skipped (HANDOFF_NO_CHECK set)._"
    if not os.path.exists(js): return "_build/check/check_feedback.js is missing, so no check was run._"
    try:
        r = subprocess.run(["node", js, "--out", out], capture_output=True, text=True, timeout=2400, cwd=ROOT)
    except Exception as e:
        return "_The feedback check could not run: %s._" % e
    fails = [l.strip() for l in r.stdout.splitlines() if l.startswith("  ")]
    if r.returncode == 0: return "All tabs pass every rule (report: `report.md` in this package)."
    return ("**%d failures** on the published pages (full report: `report.md` in this package):\n\n" % len(fails)
            + "\n".join("- " + f for f in fails[:40]) + ("\n- …" if len(fails) > 40 else ""))

def write(mode):
    st, now, ents, files, removed, new_ents, base, kind, old = plan(mode)
    if kind == "incremental" and not files and not removed and not new_ents:
        print("NO CHANGES since %s; nothing written." % base); return None
    st = st or {"instance": "atlas-" + uuid.uuid4().hex[:8], "sent": [], "applied_remote": {}, "applied_here": {},
                "base": {"from": None, "files": {}, "entries": [], "entry_hashes": {}}}
    inst = st["instance"]; pend = pending(st)
    today = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    name = "%s-%s" % (today, kind); n = 2
    while os.path.exists(os.path.join(PKGS, name)) or os.path.exists(os.path.join(PKGS, name + ".zip")): name = "%s-%s-%d" % (today, kind, n); n += 1
    out = os.path.join(PKGS, name); os.makedirs(os.path.join(out, "files"))
    nbase = 0
    for rel in files:
        dst = os.path.join(out, "files", rel); os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(os.path.join(ROOT, rel), dst)
        bp = obj_get(old.get(rel))
        if bp:
            dst = os.path.join(out, "base", rel); os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copyfile(bp, dst); nbase += 1
    # context at the package root: primer, change log, sources, this script, and a snapshot of project memory
    for f in ("PRIMER.md", "CHANGELOG.md", "SOURCES.md", "handoff.py"):
        if os.path.exists(os.path.join(H, f)): shutil.copy2(os.path.join(H, f), os.path.join(out, f))
    mem_n = 0
    if os.path.isdir(MEMORY):
        os.makedirs(os.path.join(out, "memory"))
        for f in sorted(os.listdir(MEMORY)):
            if f.endswith(".md"): shutil.copy2(os.path.join(MEMORY, f), os.path.join(out, "memory", f)); mem_n += 1
    primer = open(os.path.join(H, "PRIMER.md"), encoding="utf-8").read()
    check = feedback_check(out)
    changed_pages = [f for f in files if "/" not in f and f.endswith(".html")]
    L = []
    L.append("# Wine Atlas handoff package: %s\n" % name)
    L.append("**Kind:** %s. **Built on:** %s (the last package the other copy is recorded as having applied). **From copy:** `%s`. **Artifact:** %s\n" % (kind, base, inst, ARTIFACT))
    if pend:
        L.append("**Supersedes:** %s (sent, not yet recorded as applied). This package repeats their changes, so apply this one instead.\n" % ", ".join("`%s`" % p for p in pend))
    L.append("## How to load this\n")
    if kind == "full":
        L.append("1. Unzip. `files/` is the complete `wine-atlas/` folder: the published pages, the imported originals in `files/build/original/`, and every add-on, data file and script layered on top of them. On a fresh copy, `python3 handoff.py apply <this zip> --root <your wine-atlas folder>` lays it out and records the merge base.")
    else:
        L.append("1. Merge it into your copy like a pull request: `python3 handoff.py apply <this zip> --root <your wine-atlas folder>` (run the `handoff.py` from this package; add `--dry-run` first to see what it would do). Each file in `files/` names the version it was built on (`manifest.json`), so files you changed on your side since %s are merged three ways, not overwritten. Conflicts are listed in `APPLY.md`; rebuild with `python3 build/build_rel.py` afterwards if any `build/` source changed." % base)
    L.append("   Next to `files/`: `PRIMER.md`, the full `CHANGELOG.md`, `SOURCES.md` (every data source with its licence and URL), `handoff.py`, `base/` (the versions these changes start from) and `memory/` (%d project-memory notes as of this package, `MEMORY.md` is the index)." % mem_n)
    L.append("2. Read the primer below (what the atlas is, how the build works, data sources and limits), then the changes in this package.")
    L.append("3. To update the artifact:")
    L.append("   - Rebuild with `python3 build/build_rel.py` if you change anything in `build/`.")
    L.append("   - Then publish `index.html` with every built tab page as supporting files (the list is in the primer's \"How to update the artifact\"), to %s. Only the owner's account can update that URL; from any other account, publish a new artifact." % ARTIFACT)
    L.append("   - Carry the db + user capabilities over. The `wines` database lives in the artifact, not in these files.")
    L.append("4. Tell the sending copy once it is applied (`python3 handoff.py mark-applied %s` there), so its next package starts from this one." % name)
    L.append("5. To send your own changes back, log them in `handoff/CHANGELOG.md` and run `python3 handoff/handoff.py incremental` on your copy: the package it writes is built on this one.")
    if kind == "incremental":
        L.append("6. Pages changed in this package: %s." % (", ".join(changed_pages) if changed_pages else "none (the published pages are unchanged)"))
    L.append("\n## Changes in this package\n")
    if new_ents:
        for _, t in new_ents: L.append(t.replace("\n## ", "\n### ").replace("## ", "### ", 1) + "\n")
    else:
        L.append("_No change-log entries were written for these file changes; see the file list._\n")
    L.append("## Feedback check\n")
    L.append(check + "\n")
    L.append("## Files in this package (%d; %d new, %d changed, %d with a base copy)\n" % (len(files), sum(1 for f in files if f not in old), sum(1 for f in files if f in old), nbase))
    for f in files: L.append("- `%s`%s" % (f, "" if f in old else " (new)"))
    if removed:
        L.append("\n## Removed since %s (%d)\n" % (base, len(removed)))
        for f in removed: L.append("- `%s`" % f)
    L.append("\n---\n")
    L.append(primer.replace("\n# ", "\n## ").replace("# ", "## ", 1) if primer.startswith("# ") else primer)
    open(os.path.join(out, "HANDOFF.md"), "w", encoding="utf-8").write("\n".join(L) + "\n")
    created = utcnow()
    man = {"format": 2, "package": name, "kind": kind, "parent": st["base"].get("from"), "supersedes": pend, "instance": inst,
           "built_on": base, "artifact": ARTIFACT, "created_utc": created,
           "entries": [e[0] for e in new_ents],
           "files": {f: {"base": old.get(f), "new": now[f]} for f in files},
           "removed": {f: old[f] for f in removed}}
    json.dump(man, open(os.path.join(out, "manifest.json"), "w"), indent=1)
    z = os.path.join(PKGS, name + ".zip")
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for d, _, fs in os.walk(out):
            for f in fs:
                p = os.path.join(d, f); zf.write(p, os.path.join(name, os.path.relpath(p, out)))
    # the row for the Handoff log artifact's `packages` collection (doc id = package name)
    def ent(t):
        m = re.match(r"## (C(?:[WC]-)?\d{3}) · (\S+) · (.+)", t.splitlines()[0]); pub = re.search(r"(?m)^- \*\*Published:\*\* (.+?)\.?$", t)
        return {"id": m.group(1) if m else t[3:7], "date": m.group(2) if m else "", "title": m.group(3).strip() if m else t.splitlines()[0][8:], "published": pub.group(1) if pub else ""}
    row = {"name": name, "kind": kind, "direction": "sent", "instance": inst, "parent": man["parent"], "supersedes": pend,
           "createdUtc": created, "builtOn": base, "appliedOnOther": False,
           "sizeBytes": os.path.getsize(z), "fileCount": len(files), "removedCount": len(removed), "pagesChanged": changed_pages,
           "zip": "wine-atlas/handoff/packages/%s.zip" % name, "entries": [ent(t) for _, t in new_ents]}
    json.dump(row, open(os.path.join(PKGS, name + ".db.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    # the full snapshot: becomes the merge base when the other copy confirms it applied this package
    json.dump({"package": name, "created_utc": created, "files": now, "entries": [e[0] for e in ents],
               "entry_hashes": {i: ent_hash(t) for i, t in ents}}, open(os.path.join(PKGS, name + ".state.json"), "w"), indent=1)
    snapshot(now)
    st["sent"] = st["sent"] + [name]; st["last_package"] = name; st["last_direction"] = "sent"; st["created_utc"] = created
    save_state(st)
    print("WROTE", out, "and", z, "(%d files, %d removed, %d change-log entries, zip %.1f MB)" % (len(files), len(removed), len(new_ents), os.path.getsize(z) / 1e6))
    return out

# ---------- tracking which sent packages the other copy has applied ----------
def mark_applied(names, note=""):
    st = load_state()
    if not st: sys.exit("no state.json: nothing has been sent from this copy")
    for name in names:
        if name not in st["sent"]: sys.exit("%s was not sent from this copy (sent: %s)" % (name, ", ".join(st["sent"])))
    for name in names:
        st["applied_remote"][name] = {"at": utcnow(), "note": note}
        row = os.path.join(PKGS, name + ".db.json")
        if os.path.exists(row):
            r = json.load(open(row, encoding="utf-8")); r["appliedOnOther"] = True; r["appliedOnOtherUtc"] = st["applied_remote"][name]["at"]
            if note: r["appliedNote"] = note
            json.dump(r, open(row, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    # the base moves to the newest applied sent package, unless the current base is newer
    # (for example a package from the other copy applied here since)
    newest = max((n for n in st["applied_remote"] if n in st["sent"]), key=st["sent"].index, default=None)
    if newest:
        snap = os.path.join(PKGS, newest + ".state.json")
        if not os.path.exists(snap): sys.exit("missing %s: cannot move the merge base" % snap)
        s = json.load(open(snap))
        if st["base"].get("from") != newest and s["created_utc"] > st["base"].get("at", ""):
            st["base"] = {"from": newest, "how": "sent", "at": s["created_utc"], "files": s["files"], "entries": s["entries"], "entry_hashes": s["entry_hashes"]}
    save_state(st); show_applied(st)

def show_applied(st=None):
    st = st or load_state()
    if not st: print("no state.json"); return
    print("Merge base: %s (%s)" % (st["base"].get("from"), st["base"].get("how", "sent")))
    for n in st["sent"]:
        a = st["applied_remote"].get(n)
        print("  %-28s %s" % (n, ("applied on the other copy (recorded %s%s)" % (a["at"], "; " + a["note"] if a.get("note") else "")) if a else "NOT yet applied on the other copy"))
    for n, a in st.get("applied_here", {}).items(): print("  %-28s received from the other copy, applied here %s" % (n, a["at"]))

# ---------- apply a package from the other copy ----------
def unpack(src):
    """returns the unpacked package folder (under handoff/packages/) and its manifest"""
    os.makedirs(PKGS, exist_ok=True)
    if os.path.isdir(src):
        d = os.path.abspath(src)
    else:
        with zipfile.ZipFile(src) as zf:
            names = zf.namelist(); top = names[0].split("/")[0]
            if any(".." in n.split("/") or n.startswith("/") or n.split("/")[0] != top for n in names): sys.exit("refusing: unsafe paths in %s" % src)
            # packages from the other copy live apart from this copy's own (names can repeat)
            rec = os.path.join(PKGS, "received"); d = os.path.join(rec, top)
            if os.path.exists(d): shutil.rmtree(d)
            os.makedirs(rec, exist_ok=True); zf.extractall(rec)
    man = json.load(open(os.path.join(d, "manifest.json")))
    if man.get("format", 1) < 2:   # older packages: no per-file base; this copy's merge base stands in
        st = load_state(); bf = st["base"]["files"] if st else {}
        man["files"] = {f: {"base": bf.get(f), "new": h} for f, h in man["files"].items()}
        man["removed"] = {f: bf.get(f) for f in man.get("removed", [])}
        man["legacy"] = True
    return d, man

def merge3(ours, base, theirs):
    """git merge-file into a temp copy; returns (merged bytes, number of conflicts)"""
    with tempfile.TemporaryDirectory() as t:
        o = os.path.join(t, "o"); shutil.copyfile(ours, o)
        r = subprocess.run(["git", "merge-file", "-L", "this copy", "-L", "base", "-L", "other copy", o, base, theirs], capture_output=True)
        return open(o, "rb").read(), r.returncode

def apply_pkg(src, dry=False, theirs_win=False):
    d, man = unpack(src); st = load_state()
    cdir = os.path.join(d, "conflicts")
    res = {k: [] for k in ("fast", "same", "added", "merged", "log", "conflict", "deleted", "skipdel", "missingdel")}
    notes = []
    def take(rel):
        if dry: return
        dst = os.path.join(ROOT, rel); os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(os.path.join(d, "files", rel), dst)
    def park(rel, data=None):
        p = os.path.join(cdir, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
        if data is None: shutil.copy2(os.path.join(d, "files", rel), p)
        else: open(p, "wb").write(data)
    for rel, v in sorted(man["files"].items()):
        here = os.path.join(ROOT, rel); cur = sha(here) if os.path.exists(here) else None
        if cur == v["new"]: res["same"].append(rel); continue
        if cur == v["base"]:
            res["added" if cur is None else "fast"].append(rel); take(rel); continue
        # changed on both sides (or added on both sides with different content)
        if theirs_win:
            res["conflict"].append((rel, "both changed; --theirs: took the other copy's version")); take(rel); continue
        bfile = os.path.join(d, "base", rel)
        if not os.path.exists(bfile): bfile = obj_get(v["base"])
        if rel == "handoff/CHANGELOG.md" and cur is not None:
            txt, n = merge_changelog(open(bfile, encoding="utf-8").read() if bfile else "", open(here, encoding="utf-8").read(),
                                     open(os.path.join(d, "files", rel), encoding="utf-8").read())
            notes += n
            if txt is None: res["conflict"].append((rel, "both edited the same entry; kept this copy's, other copy's saved")); park(rel)
            else:
                res["log"].append(rel)
                if not dry: open(here, "w", encoding="utf-8").write(txt)
            continue
        if cur is not None and not is_built(rel) and bfile:
            data, nconf = merge3(here, bfile, os.path.join(d, "files", rel))
            if nconf == 0:
                res["merged"].append(rel)
                if not dry: open(here, "wb").write(data)
            else:
                res["conflict"].append((rel, "%d overlapping change(s); kept this copy's, marked-up merge saved" % nconf)); park(rel, data)
            continue
        why = ("built page or data file: rebuild after merging the sources" if is_built(rel)
               else "no base version to merge from" if cur is not None else "added on both sides")
        res["conflict"].append((rel, why + "; kept this copy's, other copy's saved")); park(rel)
    for rel, b in sorted(man.get("removed", {}).items()):
        here = os.path.join(ROOT, rel)
        if not os.path.exists(here): res["missingdel"].append(rel); continue
        if sha(here) == b or theirs_win:
            res["deleted"].append(rel)
            if not dry: os.remove(here)
        else: res["skipdel"].append(rel)
    sources_changed = [r for r in res["fast"] + res["added"] + res["merged"] if r.startswith("build/")]
    L = ["# Applied %s%s\n" % (man["package"], " (dry run: nothing changed)" if dry else ""),
         "From copy `%s`, built on %s. Applied to `%s` on %s.%s\n" % (man.get("instance", "?"), man.get("built_on", "?"), ROOT,
         datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
         "\n\n_This is an older package without per-file base versions; this copy's merge base stood in for them._" if man.get("legacy") else "")]
    if st and man.get("parent") and man["parent"] != st["base"].get("from"):
        L.append("_Note: the package was built on `%s`; this copy's merge base is `%s`. Files are still merged by their own base versions._\n" % (man["parent"], st["base"].get("from")))
    def sec(title, xs):
        if xs: L.append("## %s (%d)\n" % (title, len(xs))); L.extend("- `%s`%s" % ((x, "") if isinstance(x, str) else (x[0], ": " + x[1])) for x in xs); L.append("")
    sec("Conflicts: need a decision", res["conflict"])
    sec("Not deleted: removed in the package but changed here", res["skipdel"])
    sec("Merged with changes made here", res["merged"])
    sec("Change log merged by entry", res["log"])
    if notes: L.append("Change-log notes:\n"); L.extend("- " + n for n in notes); L.append("")
    sec("Updated (unchanged here since the base)", res["fast"])
    sec("Added", res["added"])
    sec("Deleted", res["deleted"])
    sec("Already the same here", res["same"])
    if res["conflict"]:
        L.append("Conflict copies (the other copy's version, or the marked-up merge) are in `conflicts/` next to this file. Resolve each, then rebuild.\n")
    if sources_changed: L.append("Sources under `build/` changed: run `python3 build/build_rel.py` and `node build/check/check_feedback.js` before publishing.\n")
    if not dry: L.append("Tell the other copy this package is applied (`python3 handoff.py mark-applied %s` there).\n" % man["package"])
    rep = "\n".join(L) + "\n"
    open(os.path.join(d, "APPLY%s.md" % ("-dry-run" if dry else "")), "w", encoding="utf-8").write(rep)
    if not dry:
        # the merge base moves to the sender's versions: they have them, so this copy's own edits
        # (including conflicts kept here) go back in the next package
        now = tracked()
        st = st or {"instance": "atlas-" + uuid.uuid4().hex[:8], "sent": [], "applied_remote": {}, "applied_here": {},
                    "base": {"from": None, "files": {}, "entries": [], "entry_hashes": {}}}
        files = dict(st["base"].get("files", {}))
        if man["kind"] == "full": files = {}
        for rel, v in man["files"].items(): files[rel] = v["new"]
        for rel in man.get("removed", {}): files.pop(rel, None)
        their = entries(os.path.join(d, "files", "handoff", "CHANGELOG.md"))
        eh = dict(st["base"].get("entry_hashes", {})); seen = set(st["base"].get("entries", []))
        for i, t in their: eh[i] = ent_hash(t); seen.add(i)
        snapshot({r: h for r, h in now.items() if files.get(r) == h})
        for rel, v in man["files"].items():
            p = os.path.join(d, "files", rel)
            if is_text(rel, os.path.getsize(p)): obj_put(p, v["new"])
        at = utcnow()
        st["base"] = {"from": man["package"], "how": "applied-here", "at": at, "files": files, "entries": sorted(seen), "entry_hashes": eh}
        st["applied_here"][man["package"]] = {"at": at, "from": man.get("instance"), "conflicts": [c[0] for c in res["conflict"]]}
        st["last_package"] = man["package"]; st["last_direction"] = "applied"
        save_state(st)
        # the row for the Handoff log artifact (collection "packages"), shown as "Received from the other copy"
        os.makedirs(os.path.join(PKGS, "received"), exist_ok=True)
        json.dump({"name": man["package"], "kind": man["kind"], "direction": "received", "instance": man.get("instance"),
                   "parent": man.get("parent"), "createdUtc": man.get("created_utc") or at, "appliedHereUtc": at,
                   "builtOn": man.get("built_on"), "fileCount": len(man["files"]), "removedCount": len(man.get("removed", {})),
                   "conflicts": [c[0] for c in res["conflict"]], "zip": "wine-atlas/handoff/packages/received/%s/" % man["package"],
                   "entries": []}, open(os.path.join(PKGS, "received", man["package"] + ".db.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(rep)
    return res

if __name__ == "__main__":
    a = sys.argv[1:]
    if "--root" in a: i = a.index("--root"); set_root(a[i + 1]); del a[i:i + 2]
    note = ""
    if "--note" in a: i = a.index("--note"); note = a[i + 1]; del a[i:i + 2]
    mode = a[0] if a else "incremental"
    if mode == "status":
        st, now, ents, files, removed, new_ents, base, kind, old = plan("incremental")
        print(json.dumps({"kind": kind, "since": base, "pending": pending(st), "changed": files, "removed": removed, "entries": [e[0] for e in new_ents]}, indent=1))
    elif mode in ("full", "incremental"):
        write(mode)
    elif mode == "applied":
        show_applied()
    elif mode == "mark-applied" and len(a) > 1:
        mark_applied(a[1:], note)
    elif mode == "apply" and len(a) > 1:
        r = apply_pkg(a[1], dry="--dry-run" in a, theirs_win="--theirs" in a)
        sys.exit(1 if r["conflict"] else 0)
    else:
        sys.exit(__doc__)
