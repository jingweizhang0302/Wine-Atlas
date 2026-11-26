# Critics' scores by vintage for each domaine's top wine -> raw/we_scores.json (read by data.py).
#
# Source: Wine Enthusiast's public ratings search (wineenthusiast.com/?s=<producer>&search_type=ratings),
# read on 2026-11-26 through the built-in browser on the owner's Mac (the results are drawn by the page's
# own script, so each search page was loaded in a hidden frame and read once drawn). Only the vintage and
# the score were kept; no review text is stored.
#
# How the top wine was picked out of the results (done in the browser):
#  - region "Loire Valley", and the producer in the title must be the domaine (namesakes dropped: Xavier
#    Amirault, Mabileau-Rezé, Lena Filliatreau, Cynthia & Valentin Gasnier, the other Pabiots);
#  - every word of the top wine's name (articles, "cuvée", "sur lie", "vieilles vignes" ignored) must be in
#    the wine's name; rosé, sparkling, Pinot Noir, Chasselas and Chardonnay reviews are dropped;
#  - where the top wine is the appellation itself (Quarts de Chaume, Bonnezeaux, Roche aux Moines, Sancerre),
#    the wine's name may hold only grape words or "Grand Cru", and the appellation must match;
#  - two reviews of the same wine and vintage: the higher score is kept.
# Where a domaine's best-known wine had no reviews but another of its top cuvées did, the atlas names the
# reviewed cuvée as its top wine (Gorges for Brégeon, Le Fief du Breil for Landron, Clos le Vigneau for
# Gaudrelle, Les Tuffeaux for Chidaine, Clos de Mosny for the Taille aux Loups, Pierre de Tuf for the
# Noblaie, and so on).
# Not found there (the page says so): Huet, Clos Rougeard, Vacheron, Pascal Cotat, Guiberteau, Foreau,
# Champalou, Alliet, Druet, Boudignon, Belargus, Baudouin and others; 48 of 91 domaines have scores.
#
# Usage: python3 scores.py  -> prints a summary of raw/we_scores.json
import json, os
H=os.path.dirname(os.path.abspath(__file__))+'/'
if __name__=='__main__':
    d=json.load(open(H+'raw/we_scores.json'))
    for k,v in sorted(d.items(),key=lambda x:len(x[1])): print(len(v),k)
    print(len(d),'wines,',sum(len(v) for v in d.values()),'scores')
