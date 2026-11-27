# Wine facts for each Jura producer: our rough estimates from general trade knowledge (not live data).
#   tier, top wine (the bottle the producer is best known for), rough US retail price for a recent
#   vintage in USD (vin jaune and Château-Chalon come in the 62 cl clavelin), bottles of that wine a
#   year when known (None otherwise).
# Tiers: cult = sought-after, allocated, prices far above the region; top = leading estate;
#        ref = the benchmark for its appellation; cl = classic family estate; val = good value;
#        big = large house or co-operative.
# Total bottles a year are worked out in data.py: vine hectares x YIELD hl/ha x 133 bottles/hl, using
# the registered hectares when the producer has plots on record, otherwise the published estate size
# (pha in domaines.py).
YIELD=40
T={
"Domaine André et Mireille Tissot":("top","Arbois Chardonnay Clos de la Tour de Curon",130,None),
"Domaine Jacques Tissot":("cl","Arbois Vin Jaune",65,None),
"Domaine Rolet Père et Fils":("cl","Arbois Vin Jaune",60,None),
"Domaine de la Pinte":("cl","Arbois Pupillin Vin Jaune",70,None),
"Domaine du Pélican":("top","Arbois Chardonnay Grand Curoulet",65,None),
"Domaine Désiré Petit":("cl","Arbois Pupillin Vin Jaune",55,None),
"Henri Maire":("big","Arbois Vin Jaune",50,None),
"Domaine Foret":("val","Arbois Vin Jaune",50,None),
"Domaine Villet":("val","Arbois Savagnin",35,None),
"Domaine de Saint-Pierre":("top","Arbois Savagnin",45,None),
"Domaine Rijckaert":("val","Arbois Chardonnay",35,None),
"Maison Pierre Overnoy":("cult","Arbois Pupillin Chardonnay",350,None),
"Domaine Jacques Puffeney":("cult","Arbois Vin Jaune",200,None),
"Domaine de la Tournelle":("cl","Arbois Fleur de Savagnin",40,None),
"Lucien Aviet (Caveau de Bacchus)":("cl","Arbois Trousseau Cuvée des Géologues",40,None),
"Philippe Bornard":("cl","Arbois Pupillin Ploussard Le Ginglet",45,None),
"Fruitière Vinicole d'Arbois":("big","Arbois Vin Jaune",40,None),
"Domaine Badoz":("val","Côtes du Jura Vin Jaune",55,None),
"Château d'Arlay":("top","Côtes du Jura Vin Jaune",65,None),
"Domaine Berthet-Bondet":("top","Château-Chalon",70,None),
"Domaine Baud":("val","Château-Chalon",60,None),
"Domaine Hubert Clavelin et Fils":("val","Château-Chalon",55,None),
"Domaine Grand":("val","Château-Chalon",60,None),
"Domaine Jean Macle":("ref","Château-Chalon",120,None),
"Domaine Jean Bourdy":("cl","Château-Chalon",80,None),
"Domaine Courbet":("cl","Château-Chalon",65,None),
"Domaine Pignier":("top","Côtes du Jura Trousseau",40,None),
"La Maison du Vigneron":("big","Côtes du Jura Vin Jaune",35,None),
"Domaine de Montbourgeau":("ref","L'Étoile Vin Jaune",60,None),
"Château de l'Étoile":("cl","L'Étoile Vin Jaune",50,None),
"Château Gréa":("cl","Côtes du Jura Chardonnay",40,None),
"Domaine Ganevat":("cult","Côtes du Jura Chardonnay Les Grands Teppes",180,None),
"Domaine Labet":("cult","Côtes du Jura Chardonnay La Bardette",80,None),
"Domaine des Marnes Blanches":("top","Côtes du Jura Savagnin",45,None),
"Domaine des Miroirs":("cult","Côtes du Jura Chardonnay Mizuiro",250,None),
}
# v37: the well-known wines of producers with vines in more than one appellation, by appellation key
# (our summary from general trade knowledge; not every cuvée). "cdj" is the Côtes du Jura as a whole:
# its wines carry that one name whichever section of the map the vines are in.
# TOP[name] = [(appellation key, wine), ...]
TOP={
"Domaine André et Mireille Tissot":[("arbois","Arbois Chardonnay Clos de la Tour de Curon"),("arbois","Arbois Vin Jaune"),("cdj","En Barberon Chardonnay"),("chalon","Château-Chalon")],
"Domaine Jacques Tissot":[("arbois","Arbois Vin Jaune"),("arbois","Arbois Chardonnay")],
"Domaine Rolet Père et Fils":[("arbois","Arbois Vin Jaune"),("cdj","Expression du Terroir (white)"),("cdj","Vin Jaune")],
"Domaine de la Pinte":[("pupillin","Arbois Pupillin Vin Jaune")],
"Domaine Désiré Petit":[("pupillin","Arbois Pupillin Vin Jaune")],
"Henri Maire":[("arbois","Arbois Vin Jaune")],
"Domaine Berthet-Bondet":[("chalon","Château-Chalon"),("cdj","Rubis (red)"),("cdj","Naturé Savagnin"),("cdj","Chardonnay")],
"Domaine Baud":[("chalon","Château-Chalon"),("cdj","Vin Jaune")],
"La Maison du Vigneron":[("cdj","Côtes du Jura Vin Jaune")],
}
# names for keys that are not one drawn appellation
TOPNAME={"cdj":["Côtes du Jura",["cdj-nord","cdj-seille","cdj-lons","cdj-sud"]]}
