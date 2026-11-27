# v28: critics' scores by vintage for each grand vin -> raw/we_scores.json (read by data.py).
#
# Source: Wine Enthusiast's public ratings search (wineenthusiast.com/?s=<wine>&search_type=ratings),
# read on 2026-11-26 through the built-in browser on the owner's Mac (the site is not reachable from
# the build container). Only the vintage and the score were kept; no review text is stored.
#
# How the grand vin was picked out of the search results (done in the browser):
#  - the producer in the review title must be the château (accents, hyphens and "Château/Clos/de/la..."
#    ignored; aliases: Beauséjour = "Beauséjour Duffau-Lagarrosse", Pichon Baron = "Pichon Longueville
#    (Baron)", Certan de May = "Certan de May de Certan", Lafleur de Gay = "La Fleur de Gay",
#    L'Église-Clinet, Malescot Saint-Exupéry);
#  - the wine name after the vintage may hold only grape or style words ("Cabernet Sauvignon-Merlot",
#    "Bordeaux-Style Red Blend") and the château's own appellation, so second wines ("Alter Ego",
#    "Carruades", "Pastourelle"...), other appellations and dry whites drop out;
#  - "Barrel Sample" reviews give a range (e.g. 96-98, from the start of the review) and are used only for
#    a vintage with no review of the bottled wine;
#  - Pessac-Léognan estates (and Clarke, Fourcas Hosten) make a red and a white under the same title:
#    a review whose words are about white wine (citrus, yellow fruit, Sémillon...) more than red
#    (tannins, black fruit...) is dropped; a vintage that still has two different scores is left out;
#  - names too common to search alone (Latour, Margaux, Lafleur, Le Pin, Pavie, Canon, Lagrange,
#    Haut-Brion, Ferrière) were searched again with their appellation, up to 10 result pages.
# Not reviewed there: Château Lafleur and Le Pin (the page says so). Some wines have only a few years.
#
# Usage: python3 scores.py  -> prints a summary of raw/we_scores.json
import json, os
H=os.path.dirname(os.path.abspath(__file__))+'/'
if __name__=='__main__':
    d=json.load(open(H+'raw/we_scores.json'))
    for k,v in sorted(d.items(),key=lambda x:len(x[1])): print(len(v),k)
    print(len(d),'wines,',sum(len(v) for v in d.values()),'scores')
