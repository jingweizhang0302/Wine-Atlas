#!/usr/bin/env python3
"""CC-029 (not tracked inputs/outputs: both data files are in .gitignore, kept in the project folder
wine-atlas-cc028/ by the owner's choice): purchase history from the owner's Gmail receipts -> data/cellar-purchases.json.

Input  data/cellar-orders.jsonl  one order per line, read by hand from the receipts:
         {"merchant","date":"YYYY-MM-DD","subtotal","extras",
          "note"?, "items":[[cellar row id, qty, unit price, "receipt line"], ...]}
       (no order numbers or Gmail ids/links, by the owner's choice, 29 Nov 2026)
       unit price = the receipt's per-bottle price before tax and shipping (auction lots:
       hammer + buyer's premium, split evenly over the bottles in the lot).
       extras = tax + shipping + fees on the whole order, used for the landed price.
       data/cellar-export.json  to check row ids and to name the wine.
Output data/cellar-purchases.json
         purchases: one record per wine per order (several records for a wine bought more than once)
         wines:     one entry per wine (iWine + bottle size): bottle-weighted average of the records,
                    which is what the atlas shows as "Paid".
Run:   python3 build/cellar_purchases.py
"""
import json, os, sys
from collections import OrderedDict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = os.path.join(ROOT, "data", "cellar-orders.jsonl")
exp = json.load(open(os.path.join(ROOT, "data", "cellar-export.json"), encoding="utf-8"))
rows = {r["id"]: r["data"] for r in exp["collections"]["cellar"]}

def wkey(row_id):  # w<iWine>_<size>_<c|p>  ->  w<iWine>_<size>
    return row_id.rsplit("_", 1)[0]

purchases, errors = [], []
for ln, line in enumerate(open(src, encoding="utf-8"), 1):
    line = line.strip()
    if not line:
        continue
    o = json.loads(line)
    sub = float(o.get("subtotal") or 0)
    extra = float(o.get("extras") or 0)
    share = extra / sub if sub > 0 else 0.0
    for rid, qty, unit, text in o["items"]:
        if rid not in rows:
            errors.append(f"line {ln}: row {rid} is not in data/cellar-export.json")
            continue
        d = rows[rid]
        purchases.append(OrderedDict([
            ("id", f"{''.join(ch for ch in o['merchant'].lower() if ch.isalnum())[:8]}-{o['date']}-{d['iWine']}"),
            ("wine", wkey(rid)), ("row", rid), ("iWine", d["iWine"]),
            ("vintage", d.get("vintage", "")), ("name", d.get("wine", "")), ("size", d.get("size", "")),
            ("date", o["date"]), ("merchant", o["merchant"]),
            ("qty", int(qty)), ("unit", round(float(unit), 2)),
            ("landed", round(float(unit) * (1 + share), 2)),
            ("currency", "USD"), ("line", text),
            ("note", o.get("note", "")),
        ]))
if errors:
    sys.exit("\n".join(errors))

purchases.sort(key=lambda p: (p["wine"], p["date"], p["id"]))
seen = set()
for p in purchases:
    base, i = p["id"], 2
    while p["id"] in seen:  # two orders from one seller on one day
        p["id"] = f"{base}-{i}"; i += 1
    seen.add(p["id"])

wines = OrderedDict()
for p in purchases:
    w = wines.setdefault(p["wine"], {"bought": 0, "cost": 0.0, "landedCost": 0.0, "n": 0, "first": p["date"], "last": p["date"]})
    w["bought"] += p["qty"]; w["cost"] += p["qty"] * p["unit"]; w["landedCost"] += p["qty"] * p["landed"]
    w["n"] += 1; w["first"] = min(w["first"], p["date"]); w["last"] = max(w["last"], p["date"])
for k, w in wines.items():
    wines[k] = OrderedDict([("avg", round(w["cost"] / w["bought"], 2)), ("avgLanded", round(w["landedCost"] / w["bought"], 2)),
                            ("bought", w["bought"]), ("purchases", w["n"]), ("first", w["first"]), ("last", w["last"])])

out = OrderedDict([
    ("source", "Order confirmations and auction win notices in the owner's Gmail, read by hand (read-only); order numbers and links to the emails are left out on purpose"),
    ("date", "29 Nov 2026"), ("currency", "USD"),
    ("basis", "Per-bottle price on the receipt, before tax and shipping (auction lots: hammer price plus buyer's premium, split over the bottles in the lot). 'landed' adds the order's tax, shipping and fees pro rata."),
    ("average", "Per wine (iWine and bottle size): bottle-weighted average of every purchase record."),
    ("rule", "The atlas shows this average as Paid where a receipt was found; otherwise the CellarTracker price."),
    ("purchases", purchases), ("wines", wines),
])
dst = os.path.join(ROOT, "data", "cellar-purchases.json")
with open(dst, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
    f.write("\n")
print(f"{len(purchases)} purchase records, {len(wines)} wines -> {os.path.relpath(dst, ROOT)}")
