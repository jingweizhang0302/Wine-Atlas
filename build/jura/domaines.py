# Producers of the Jura atlas, and how each is tied to the company land register
# (DGFiP "parcelles des personnes morales", situation 2026, département 39).
#   reg: list of (register name, how). how = "n": the domaine's own name is in the registered company's
#        name. "o": the company is the domaine's known owner or its family's land company, named by us.
#        An empty list: no company in the register holds this domaine's vines (they are held by the
#        family in their own names, which is not public). It is listed with its wine facts and no plots.
# kind: "L" cult grower, "T" top estate, "E" established family estate, "H" large house / négociant,
#       "F" co-operative (fruitière).
# Sectors (REGIONS) follow the Revermont from north to south. Côtes du Jura covers the whole length,
# so it is split by sector; each INAO polygon goes to a sector by where it lies (latitude bands
# drawn between the villages, see process.py).
REGIONS=[("nord","Arbois & Poligny"),("seille","Château-Chalon & the Seille"),("etoile","L'Étoile & Lons"),("sud","Sud Revermont")]
APPS=[ # key, name, sector, INAO denomination that defines it
 ("pupillin","Arbois Pupillin","nord","Arbois Pupillin"),
 ("arbois","Arbois","nord","Arbois"),
 ("cdj-nord","Côtes du Jura (Poligny)","nord","Côtes du Jura"),
 ("chalon","Château-Chalon","seille","Château-Chalon"),
 ("cdj-seille","Côtes du Jura (Seille)","seille","Côtes du Jura"),
 ("etoile","L'Étoile","etoile","L'Etoile"),
 ("cdj-lons","Côtes du Jura (Lons)","etoile","Côtes du Jura"),
 ("cdj-sud","Côtes du Jura (Sud Revermont)","sud","Côtes du Jura"),
]
# latitude bands for the Côtes du Jura sectors (north edge of each, degrees)
BANDS=[("cdj-nord",99),("cdj-seille",46.815),("cdj-lons",46.733),("cdj-sud",46.628)]
C=[]
def d(name,app,kind,reg,note="",com=None,aka=(),lab=None,pha=None,town=""):
    C.append(dict(name=name,app=app,kind=kind,reg=reg,note=note,com=com,aka=list(aka),lab=lab,pha=pha,town=town))
# ---------------- Arbois & Poligny
d("Domaine André et Mireille Tissot","arbois","T",[("ANDRE ET MIREILLE TISSOT","n"),("GFA DE LA TOUR DE CURON","o")],
  "Run by Stéphane Tissot and Bénédicte Tissot, biodynamic since 1999. The GFA de la Tour de Curon holds the family's land (named after their walled Clos de la Tour de Curon); its plots sit on the same parcels as the farming company's.",
  aka=["Bénédicte et Stéphane Tissot","Stéphane Tissot","Tissot"],lab="A. & M. Tissot",town="Montigny-lès-Arsures")
d("Domaine Jacques Tissot","arbois","E",[("DOMAINE JACQUES TISSOT","n")],"A separate Tissot family estate in the town of Arbois.",lab="Jacques Tissot",town="Arbois")
d("Domaine Rolet Père et Fils","arbois","E",[("SCEA DOMAINE ROLET PERE ET FILS","n"),("DOMAINE ROLET","n")],"One of the larger family estates, with vines in Arbois, Côtes du Jura and L'Étoile.",lab="Rolet",aka=["Rolet"],town="Arbois")
d("Domaine de la Pinte","pupillin","E",[("SOC VITICOLE DOMAINE DE LA PINTE","n"),("STE VINICOLE DU DOMAINE DE LA PINTE","n")],"Organic since 1999, centred on Pupillin.",lab="La Pinte",town="Arbois")
d("Domaine du Pélican","arbois","T",[("DOMAINE DU PELICAN","n")],"Founded in 2012 by the Marquis d'Angerville family of Volnay; took over Jacques Puffeney's vines in 2014.",lab="Pélican",aka=["Pelican","Marquis d'Angerville"],town="Montigny-lès-Arsures")
d("Domaine Désiré Petit","pupillin","E",[("GROUPEMENT AGRICOLE D'EXPLOITATION EN COMMUN DESIRE PETIT","n"),("ANNE LAURE ET DAMIEN PETIT","o")],"Run by Damien Petit in Pupillin. The GFA in the names of Anne-Laure and Damien Petit holds the family's land.",lab="Désiré Petit",town="Pupillin")
d("Henri Maire","arbois","H",[("SOCIETE CIVILE VITICOLE DOMAINE MAIRE ET FILS","n"),("HENRI MAIRE SA","n"),("SOCIETE CIVILE DES VIGNOBLES DU DOMAINE DU CHATEAU MONTFORT","o")],
  "The Jura's largest wine house, part of Grands Chais de France since 2015. Its estates include the Domaine de Montfort in Arbois, held by its own company.",aka=["Château Montfort","Domaine de Montfort"],lab="Henri Maire",town="Arbois")
d("Domaine Foret","arbois","E",[("DOMAINE FORET","n")],"Family estate in Arbois.",lab="Foret",town="Arbois")
d("Domaine Villet","arbois","E",[("DOMAINE VILLET","n")],"Small family estate in Arbois.",lab="Villet",town="Arbois")
d("Domaine de Saint-Pierre","arbois","T",[("DU DOMAINE DE SAINT PIERRE","n")],"Fabrice Dodane's biodynamic estate at Mathenay, north of Arbois.",lab="Saint-Pierre",aka=["Fabrice Dodane"],town="Mathenay")
d("Domaine Rijckaert","arbois","E",[("RIJCKAERT","n")],"Started by Jean Rijckaert, now Florent Rouve; mostly whites.",lab="Rijckaert",town="Arbois")
d("Maison Pierre Overnoy","pupillin","L",[],"Pierre Overnoy and Emmanuel Houillon's few hectares in Pupillin are family-owned, not held by a company, so their plots are not public.",aka=["Overnoy","Emmanuel Houillon","Overnoy-Houillon"],pha=6,town="Pupillin")
d("Domaine Jacques Puffeney","arbois","L",[],"Jacques Puffeney retired in 2014 and his vines went to Domaine du Pélican; old bottles still trade.",aka=["Puffeney"],pha=7,town="Montigny-lès-Arsures")
d("Domaine de la Tournelle","arbois","E",[],"Pascal and Évelyne Clairet's natural-wine estate in Arbois.",pha=7,town="Arbois")
d("Lucien Aviet (Caveau de Bacchus)","arbois","E",[],"Famous for Trousseau from Montigny-lès-Arsures.",aka=["Aviet","Caveau de Bacchus"],pha=5,town="Montigny-lès-Arsures")
d("Philippe Bornard","pupillin","E",[],"Pupillin grower known for Ploussard; now run by his son Tony.",aka=["Bornard"],pha=8,town="Pupillin")
d("Fruitière Vinicole d'Arbois","arbois","F",[],"The oldest wine co-operative in France (1906); its members' vines are their own.",aka=["Fruitiere Vinicole","Arbois co-operative"],pha=200,town="Arbois")
d("Domaine Badoz","cdj-nord","E",[],"Family estate in Poligny.",aka=["Badoz"],pha=10,town="Poligny")
# ---------------- Château-Chalon & the Seille
d("Château d'Arlay","cdj-seille","T",[("GROUPEMENT FONCIER AGRICOLE DES DOMAINES DU CHATEAU D'ARLAY","n")],"One of the oldest estates in the Jura, around the château and its ruined castle at Arlay.",aka=["Arlay"],lab="Château d'Arlay",town="Arlay")
d("Domaine Berthet-Bondet","chalon","T",[("GFA BERTHET BONDET","n")],"Château-Chalon estate of Jean Berthet-Bondet, now with his daughter Hélène.",lab="Berthet-Bondet",town="Château-Chalon")
d("Domaine Baud","cdj-seille","E",[("BAUD PERE ET FILS","n"),("SOCIETE CIVILE VITICOLE BAUD PERE ET FILS","n")],"Family estate at Le Vernois, by Voiteur.",aka=["Baud Père et Fils"],lab="Baud",town="Le Vernois")
d("Domaine Hubert Clavelin et Fils","cdj-seille","E",[("HUBERT CLAVELIN ET FILS","n")],"Le Vernois estate known for Crémant and Château-Chalon.",aka=["Clavelin"],lab="Clavelin",town="Le Vernois")
d("Domaine Grand","cdj-seille","E",[("SOCIETE CIVILE VITICOLE GRAND","n")],"Grand frères at Passenans.",lab="Grand",town="Passenans")
d("Domaine Jean Macle","chalon","L",[],"The reference for Château-Chalon; the Macle family's vines are held in their own names.",aka=["Macle"],pha=12,town="Château-Chalon")
d("Domaine Jean Bourdy","cdj-seille","E",[],"Arlay estate famous for its library of old vin jaune.",aka=["Bourdy"],pha=10,town="Arlay")
d("Domaine Courbet","chalon","E",[],"Family estate at Nevy-sur-Seille, below Château-Chalon.",aka=["Courbet"],pha=8,town="Nevy-sur-Seille")
# ---------------- L'Étoile & Lons
d("Domaine Pignier","cdj-lons","T",[("PIGNIER","n")],"Biodynamic estate in the old Chartreuse cellars at Montaigu, above Lons-le-Saunier.",lab="Pignier",town="Montaigu")
d("La Maison du Vigneron","cdj-lons","H",[("LA MAISON DU VIGNERON","n")],"A wine house at Crançot, part of the Grands Chais de France group; its vineyards are spread over the Côtes du Jura.",lab="Maison du Vigneron",town="Crançot")
d("Domaine de Montbourgeau","etoile","T",[],"The leading estate of L'Étoile, run by Nicole Deriaux and family.",aka=["Montbourgeau"],pha=9,town="L'Étoile")
d("Château de l'Étoile","etoile","E",[],"Vandelle family estate at L'Étoile.",aka=["Vandelle"],pha=25,town="L'Étoile")
# ---------------- Sud Revermont
d("Château Gréa","cdj-sud","E",[("CHATEAU GREA","n")],"Estate at Rotalier, in the south.",lab="Gréa",town="Rotalier")
d("Domaine Ganevat","cdj-sud","L",[],"Jean-François Ganevat's estate at La Combe de Rotalier, sold in 2021 to a group of investors with Ganevat still making the wines.",aka=["Ganevat","Jean-François Ganevat"],pha=13,town="Rotalier")
d("Domaine Labet","cdj-sud","L",[],"Julien, Charline and Romain Labet's estate at Rotalier, known for single-plot Chardonnays.",aka=["Labet","Julien Labet"],pha=13,town="Rotalier")
d("Domaine des Marnes Blanches","cdj-sud","E",[],"Géraldine and Pierre Cuny's estate at Sainte-Agnès.",aka=["Marnes Blanches"],pha=11,town="Sainte-Agnès")
d("Domaine des Miroirs","cdj-sud","L",[],"Kenjiro Kagami's tiny estate at Grusse; very small production.",aka=["Kagami","Miroirs"],pha=3,town="Grusse")
