# Rhône atlas (v36): the wines each appellation makes and its common grapes, for the appellation cards
# and the map's style colours. General knowledge of the appellation rules (cahiers des charges), main
# grapes only, not the full list of permitted varieties.
#   ST[k]   = styles made, main one first: "r" red, "w" white, "p" rosé
#   GR[k]   = main grapes, each with the wine it goes into here: "r" red, "w" white, "p" rosé,
#             "b" white grape that goes into the red here (Viognier co-fermented at Côte-Rôtie)
#   NOTE[k] = a short line on the styles (sweet and sparkling wines, which this atlas does not map apart)
ST={
 "cote-rotie":"r","condrieu":"w","chateau-grillet":"w","st-joseph":"rw","hermitage":"rw","crozes":"rw",
 "cornas":"r","st-peray":"w","chateauneuf":"rw","gigondas":"rp","vacqueyras":"rwp","beaumes":"r",
 "rasteau":"r","cairanne":"rw","vinsobres":"r","tavel":"p","lirac":"rwp","cdr":"rwp",
}
R=lambda *g:[(x,"r") for x in g]; W=lambda *g:[(x,"w") for x in g]; P=lambda *g:[(x,"p") for x in g]
GR={
 "cote-rotie":R("Syrah")+[("Viognier","b")],
 "condrieu":W("Viognier"),
 "chateau-grillet":W("Viognier"),
 "st-joseph":R("Syrah")+W("Marsanne","Roussanne"),
 "hermitage":R("Syrah")+W("Marsanne","Roussanne"),
 "crozes":R("Syrah")+W("Marsanne","Roussanne"),
 "cornas":R("Syrah"),
 "st-peray":W("Marsanne","Roussanne"),
 "chateauneuf":R("Grenache","Syrah","Mourvèdre","Cinsault","Counoise")+W("Grenache Blanc","Clairette","Roussanne","Bourboulenc"),
 "gigondas":R("Grenache","Syrah","Mourvèdre")+P("Cinsault"),
 "vacqueyras":R("Grenache","Syrah","Mourvèdre","Cinsault")+W("Grenache Blanc","Clairette","Roussanne","Bourboulenc"),
 "beaumes":R("Grenache","Syrah","Mourvèdre"),
 "rasteau":R("Grenache","Syrah","Mourvèdre"),
 "cairanne":R("Grenache","Syrah","Mourvèdre")+W("Clairette","Grenache Blanc","Roussanne","Bourboulenc"),
 "vinsobres":R("Grenache","Syrah","Mourvèdre"),
 "tavel":P("Grenache","Cinsault","Mourvèdre","Syrah","Clairette"),
 "lirac":R("Grenache","Syrah","Mourvèdre","Cinsault")+W("Grenache Blanc","Clairette","Roussanne","Bourboulenc"),
 "cdr":R("Grenache","Syrah","Mourvèdre","Carignan","Cinsault")+W("Grenache Blanc","Clairette","Marsanne","Roussanne","Bourboulenc","Viognier"),
}
NOTE={
 "cote-rotie":"Red only. Up to a fifth of white Viognier may be fermented with the Syrah.",
 "condrieu":"White only, from Viognier: dry, sometimes late-picked and off-dry.",
 "chateau-grillet":"White only: one estate's Viognier, its own appellation.",
 "st-joseph":"Mostly red; about a tenth is white.",
 "hermitage":"Mostly red; the whites age for decades. A little sweet vin de paille.",
 "crozes":"Mostly red; some white.",
 "cornas":"Red only, from Syrah alone.",
 "st-peray":"White only, still and sparkling.",
 "chateauneuf":"Mostly red; under a tenth is white. Up to thirteen grapes are allowed.",
 "gigondas":"Mostly red, some rosé.",
 "vacqueyras":"Mostly red; a little white and rosé.",
 "beaumes":"Dry reds. The village's sweet fortified Muscat de Beaumes-de-Venise is a separate appellation from the same land.",
 "rasteau":"Dry reds, and sweet fortified Rasteau (vin doux naturel).",
 "cairanne":"Mostly red, some white.",
 "vinsobres":"Red only.",
 "tavel":"Rosé only: France's best-known rosé appellation, darker and fuller than most.",
 "lirac":"Red, white and rosé.",
 "cdr":"Mostly red, some rosé and white. The Côtes du Rhône Villages and the named villages sit inside the same land.",
}
