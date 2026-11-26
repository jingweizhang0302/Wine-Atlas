# Rhône atlas (v30): regions, appellations and famous domaines, and how each domaine is tied to the
# company land register (DGFiP "parcelles des personnes morales", situation 2026, départements 07, 26,
# 30, 42, 69, 84). Same scheme as build/bordeaux/chateaux.py:
#   reg: list of (register name as "NAME|FORM", how). how = "n": the domaine's own (or family) name is
#        in the registered company's name. "o": the company is the domaine's known owner, named by us.
#   Only companies are public: vines a family holds in its own name are not in the register, so many
#   growers (Allemand, Gonon, Graillot, Barge, Levet, Bonneau, Charvin's private land...) show little
#   or nothing. The page says so.
# Tier (no official Rhône classification exists; this is OUR market view, see wineinfo.py):
#   "L" legend, "T" top estate, "S" rising star / cult grower, "H" big house, "V" good value, "C" co-operative
REGIONS=[("north","Northern Rhône"),("south","Southern Rhône")]
APPS=[ # key, name, region, INAO denomination (exact, as in the IGN AOC-VITICOLES layer)
 ("cote-rotie","Côte-Rôtie","north","Côte Rôtie"),
 ("condrieu","Condrieu","north","Condrieu"),
 ("chateau-grillet","Château-Grillet","north","Château-Grillet"),
 ("st-joseph","Saint-Joseph","north","Saint-Joseph"),
 ("hermitage","Hermitage","north","Hermitage ou Ermitage ou l'Hermitage ou l'Ermitage"),
 ("crozes","Crozes-Hermitage","north","Crozes-Hermitage ou Crozes-Ermitage"),
 ("cornas","Cornas","north","Cornas"),
 ("st-peray","Saint-Péray","north","Saint-Péray"),
 ("chateauneuf","Châteauneuf-du-Pape","south","Châteauneuf-du-Pape"),
 ("gigondas","Gigondas","south","Gigondas"),
 ("vacqueyras","Vacqueyras","south",None),          # not in the IGN layer: drawn from the vines of Vacqueyras and Sarrians (data.py)
 ("beaumes","Beaumes-de-Venise","south","Beaumes de Venise"),
 ("rasteau","Rasteau","south","Rasteau"),
 ("cairanne","Cairanne","south","Cairanne"),
 ("vinsobres","Vinsobres","south","Vinsobres"),
 ("tavel","Tavel","south","Tavel"),
 ("lirac","Lirac","south","Lirac"),
 ("cdr","Côtes du Rhône","south","Côtes du Rhône"),   # v36: the southern part of the regional appellation only (process.py)
]
# a plot inside two appellations' areas goes to the first one listed here (Château-Grillet sits inside
# Condrieu, Condrieu's land is also entitled to Saint-Joseph, Cornas overlaps Saint-Péray)
ORDER=["chateau-grillet","hermitage","cote-rotie","condrieu","cornas","st-peray","crozes","st-joseph",
       "chateauneuf","gigondas","vacqueyras","beaumes","rasteau","cairanne","vinsobres","tavel","lirac","cdr"]
C=[]
def d(name,tier,reg,note="",aka=(),lab=None,app=None,com=None):
    # com: only the company's plots in these communes (INSEE codes) count for this domaine (one company, two estates)
    C.append(dict(name=name,cls=tier,reg=reg,note=note,aka=list(aka),lab=lab,app=app,com=com,near=None,zone=None))
n=lambda *a:[(x,"n") for x in a]
o=lambda *a:[(x,"o") for x in a]
# ---------------- Northern Rhône ----------------
d("E. Guigal","H",n("DOMAINE GUIGAL AMPUIS COTE ROTIE|GFA","E GUIGAL|SAS","DOMAINE GUIGAL ET FILS|EARL","GFA FAMILIAL GUIGAL|GFA"),
  "Four Guigal family companies. Together they hold Côte-Rôtie (the La Mouline, La Landonne and La Turque sites), Condrieu, Saint-Joseph and Hermitage vines. Guigal also owns Domaine de Bonserine and Château de Nalys, shown separately.",app="cote-rotie",aka=["Guigal","Château d'Ampuis"])
d("Domaine de Bonserine","T",n("DOMAINE DE BONSERINE|SAS"),"Owned by the Guigal family since 2006.",app="cote-rotie")
d("Domaine Jamet","S",n("JEAN-PAUL JAMET|GFA"),"Registered to Jean-Paul Jamet's land company.",app="cote-rotie")
d("Domaine René Rostaing","T",n("G F A VIGNOBLES DERVIEUX-ROSTAING|GFA"),"Registered as the Dervieux-Rostaing vineyards company (Rostaing took over his father-in-law Albert Dervieux's vines).",app="cote-rotie",aka=["Rostaing"])
d("Domaine Michel & Stéphane Ogier","S",n("EARL DOMAINE MICHEL OGIER|SCEA"),app="cote-rotie",aka=["Stéphane Ogier"])
d("Domaine Yves Gangloff","S",n("GFA ELSA ET YVES GANGLOFF|SC"),"Only the family land company's plots; much of the estate is not in the register.",app="cote-rotie")
d("Domaine Georges Vernay","T",n("GEORGES VERNAY|SARL"),app="condrieu")
d("Domaine Yves Cuilleron","T",n("EARL DOMAINE CUILLERON|EARL","YVES CUILLERON|SARL"),app="condrieu",aka=["Cuilleron"])
d("Domaine Pierre Gaillard","T",n("GROUPEMENT FONCIER AGRICOLE GAILLARD|SC"),"Registered to a Gaillard family land company (matched by name).",app="condrieu")
d("Domaine François Villard","T",n("EARL DOMAINE FRANCOIS VILLARD|EARL"),app="condrieu")
d("Domaine André Perret","T",n("MAISON ANDRE PERRET|SAS"),app="condrieu")
d("Domaine Faury","V",n("FAURY|GFA"),"Registered to the Faury family land company (matched by name).",app="st-joseph")
d("Château-Grillet","L",n("CHATEAU GRILLET GROUPEMENT FONCIER AGRICOLE   GROUPEMENT FON|AUPM"),"A monopole and its own appellation; owned by François Pinault's Artémis Domaines since 2011.",app="chateau-grillet")
d("M. Chapoutier","H",n("M CHAPOUTIER|SA","GFA CHAPOUTIER|GFA","GROUPEMENT FONCIER VITICOLE M  CHAPOUTIER SEPTENTRIONAL I|GFA","GROUPEMENT FONCIER AGRICOLE CHAPOUTIER|AUPM","GFV M CHAPOUTIER MALLEVAL|GFA","SARL ALLENO ET CHAPOUTIER|SARL"),
  "Six Chapoutier companies, including the land companies; Chapoutier also owns Ferraton, shown separately.",app="hermitage",aka=["Chapoutier"])
d("Ferraton Père & Fils","H",n("FERRATON PERE ET FILS|SAS"),"Owned by M. Chapoutier.",app="hermitage")
d("Paul Jaboulet Aîné","H",n("PAUL JABOULET AINE|SAS","DOMAINES JABOULET|SNC"),"Owned by the Frey family since 2006. Other Jaboulet family estates (Philippe & Vincent Jaboulet, Jean Jaboulet) are separate companies and are not included.",app="hermitage",aka=["Jaboulet","La Chapelle"])
d("Domaine Jean-Louis Chave","L",n("DOMAINE JEAN LOUIS CHAVE|SCEA"),"Only the farming company's plots; part of the family's Hermitage is held privately.",app="hermitage",aka=["Chave"])
d("Cave de Tain","C",n("CAVE TAIN L'HERMITAGE UNION DES PROPRIE|SCA"),"The co-operative's own vines; most of what it makes comes from its members' land, which is not shown.",app="hermitage")
d("Domaine du Colombier","V",n("GFA DU COLOMBIER|GFA"),"Matched by name to the Viale family estate in Mercurol.",app="crozes")
d("Domaine Combier","V",n("DOMAINE COMBIER|EARL"),app="crozes")
d("Château Curson (Domaine Pochon)","V",n("GROUPEMENT FONCIER AGRICOLE DU CHATEAU DE CURSON|GFA","EARL ETIENNE POCHON|EARL"),app="crozes",aka=["Domaine Pochon"])
d("Domaine Emmanuel Darnaud","S",n("EARL EMMANUEL DARNAUD|SCEA"),app="crozes")
d("Domaine Auguste Clape","L",n("A CLAPE SCEA|SCEA"),"Only the farming company's plots; much of the family's land is held privately.",app="cornas",aka=["Clape"])
d("Domaine Courbis","T",n("COURBIS|GFA"),app="cornas")
d("Domaine Alain Voge","T",n("SARL ALAIN VOGE|SARL"),"Only the company's own plots; most of the estate's vines are not in the register.",app="cornas")
d("Domaine du Coulet (Matthieu Barret)","S",n("DOMAINE DU COULET|GFA"),app="cornas",aka=["Matthieu Barret"])
d("Domaine Eric & Joël Durand","V",n("GROUPEMENT FONCIER AGRIC DURAND|GFA","GFV DOMAINE DURAND|GFA"),"Two Durand family land companies (matched by name).",app="cornas")
# ---------------- Southern Rhône ----------------
d("Château de Beaucastel","L",n("PIERRE PERRIN|GFA","SC PERRIN PIERRE|SC"),"Registered to the Perrin family land companies. Their other estates are a separate entry (Famille Perrin).",app="chateauneuf",aka=["Beaucastel","Perrin"])
d("Famille Perrin (other estates)","H",n("JEAN PIERRE ET FRANCOIS PERRIN|GFA","VINS ET DOMAINES PERRIN|SC","SOCIETE FERMIERE DES VIGNOBLES P PERRIN|SC"),"The Perrin family's companies other than Beaucastel's: vines in Gigondas, Vinsobres, Cairanne, Rasteau and around Orange.",app="gigondas",lab="Perrin")
d("Domaine du Vieux Télégraphe","T",n("SCEA HENRI BRUNIER ET FILS|SCEA","BRUNIER DES MARRONS|GFA","GROUPEMENT FONCIER AGRICOLE BRUNIER DES MARRONS|AUPM"),"The Brunier family companies; they also own Domaine La Roquète and Les Pallières (shown separately).",app="chateauneuf",aka=["Vieux Telegraphe","Brunier"])
d("Domaine Les Pallières","T",n("SCEA DOMAINE DES PALLIERES|SCEA"),"Owned by the Brunier family (Vieux Télégraphe) with Kermit Lynch.",app="gigondas")
d("Château Rayas","L",n("GFA CHATEAU RAYAS|GFA"),"The Reynaud family also own Château de Fonsalette and Château des Tours (both shown separately). The same land company holds Fonsalette's vines; only its Châteauneuf and Courthézon plots are counted here.",app="chateauneuf",com=["84037","84039"])
d("Château de Fonsalette","T",n("GFA CHATEAU RAYAS|GFA"),"The Reynaud family's (Rayas) Côtes du Rhône estate at Lagarde-Paréol, made at Rayas. Its vines are held by the Château Rayas land company; the plots in Lagarde-Paréol are shown here. Sister estates: Château Rayas and Château des Tours.",app="cdr",com=["84061"],aka=["Fonsalette"])
d("Château des Tours","T",n("GFA DU CHATEAU DES TOURS|GFA"),"The Reynaud family's (Rayas) Vacqueyras estate. Sister estates: Château Rayas and Château de Fonsalette.",app="vacqueyras")
d("Domaine du Pégau","T",n("EARL LE DOMAINE DU PEGAU|EARL"),"Includes the vines of Château Pégau and Pégau's other estates around Sorgues, outside Châteauneuf.",app="chateauneuf",aka=["Pegau"])
d("Château Mont-Redon","T",n("PLANTIN MONT REDON|GFA","SA D'EXPLOITATION CHATEAU MONT-REDON|SA"),"Includes the estate's Lirac vines.",app="chateauneuf")
d("Château La Nerthe","T",n("SC DU DOM DE LA NERTHE|SC","CHATEAU DE LA NERTHE|SC"),app="chateauneuf")
d("Château de la Gardine","T",n("BRUNEL ET FILS CHATEAU DE LA GARDINE|GFA","SCA CHATEAU DE LA GARDINE BRUNEL ET FILS|SC"),app="chateauneuf")
d("Domaine de Beaurenard","T",n("GFA DOM DE BEAURENARD|AUPM","GFA DU DOMAINE DE BEAURENARD|GFA"),app="chateauneuf")
d("Clos des Papes","L",n("SCEA DU CLOS DES PAPES PAUL AVRIL|SCEA","GFA PAUL AVRIL ET FILS|GFA"),"Only the Avril companies' plots; part of the estate is held privately.",app="chateauneuf")
d("Domaine de Saint-Préfert","S",n("DOMAINE DE SAINT PREFERT|SAS"),app="chateauneuf")
d("Domaine Pierre Usseglio","T",n("EARL DOMAINE PIERRE USSEGLIO|EARL"),app="chateauneuf")
d("Domaine Roger Sabon","T",n("DOMAINE ROGER SABON|SCEA"),"Only the farming company's plots.",app="chateauneuf")
d("Château de Vaudieu","V",n("SC VIGNOBLE DE VAUDIEU|SC"),app="chateauneuf")
d("Château de Nalys","V",n("CHATEAU DE NALYS|SCI"),"Owned by E. Guigal since 2017.",app="chateauneuf")
d("Château des Fines Roches","V",n("DU CHATEAU DES FINES ROCHES|GFA"),app="chateauneuf")
d("Domaine de la Solitude","V",n("DU DOMAINE DE LA SOLITUDE|GFA"),app="chateauneuf")
d("Domaine Font de Michelle","V",n("GPT FONCIER VITCOL DOMAINE FONT MICHELLE|GFA"),app="chateauneuf")
d("Domaine de Cristia","S",n("CHATEAU CRISTIA|SCEA","GROUPEMENT FONCIER VITICOLE LES HAUTS DE CRISTIA|GFA","GROUPEMENT FONCIER VITICOLE LES VIGNES DE CRISTIA|SC"),app="chateauneuf")
d("Domaine du Grand Tinel","V",n("DOMAINE DU GRAND TINEL|GFA"),app="chateauneuf")
d("Clos Saint-Jean","S",n("CLOS SAINT JEAN|SCEA","GROUPEMENT FONCIER VITICOLE CLOS SAINT JEAN|SC"),app="chateauneuf")
d("Domaine des Sénéchaux","V",n("DOMAINE DES SENECHAUX|SCEA"),app="chateauneuf")
d("Domaine Charvin","S",n("EARL CHARVIN G ET FILS|EARL"),"Only the company's plots; most of the family's vines are held privately.",app="chateauneuf")
d("Clos de l'Oratoire des Papes","V",n("CLOS DE L'ORATOIRE DES PAPES|SCEA"),app="chateauneuf")
d("Château Maucoil","V",n("SCEA CHATEAU MAUCOIL|SCEA"),app="chateauneuf")
d("Domaine de la Mordorée","T",n("SCA DOMAINE DE LA MORDOREE|SCEA"),"Only the farming company's plots; the estate farms more in Tavel, Lirac and Châteauneuf.",app="tavel")
d("Château de Saint Cosme","T",n("GFA DES VIGNOBLES DE ST COSME|AUPM"),app="gigondas",aka=["Saint Cosme"])
d("Domaine Santa Duc","T",n("GROUPEMENT FONCIER VITICOLE SANTA DUC|SC"),app="gigondas")
d("Domaine du Grand Montmirail","V",n("GFA DU GRAND MONTMIRAIL|GFA","SCEA DU GRAND MONTMIRAIL|SCEA"),app="gigondas")
d("Domaine des Bosquets","S",n("DOMAINE DES BOSQUETS|SCEA"),app="gigondas")
d("Domaine Notre Dame des Pallières","V",n("GFA DOMAINE NOTRE DAME DES PAILLERES|AUPM"),app="gigondas")
d("Domaine du Trignon","V",n("SCEA DES VIGNOBLES DU TRIGNON|SCEA"),app="gigondas")
d("Domaine de Longue Toque (Gabriel Meffre)","V",n("LONGUE TOQUE - GABRIEL MEFFRE|SCEA"),app="gigondas")
d("Domaine de la Monardière","V",n("DOMAINE DE LA MONARDIERE|EARL"),app="vacqueyras")
d("Domaine des Amouriers","V",n("DOMAINE DES AMOURIERS|SCEA"),app="vacqueyras")
d("Clos de Caveau","V",n("SC AGRICOLE NOUVELLE DU CLOS DE CAVEAU|SC","DOMAINE CLOS DE CAVEAU|SC"),app="vacqueyras")
d("Domaine de Coyeux","V",n("S C E A DU DOMAINE DE COYEUX|SCEA"),app="beaumes")
d("Domaine des Escaravailles","V",n("GAEC RECONNU DU DOMAINE DES ESCARAVAILLES|AUPM"),"Only the farming company's plots.",app="rasteau")
d("Domaine de l'Oratoire Saint-Martin","T",n("ORATOIRE SAINT MARTIN|SCI"),app="cairanne")
d("Domaine Marcel Richaud","T",n("SOC MARCEL RICHAUD|SAS"),"Only the company's plots; the family's vines are mostly held privately.",app="cairanne")
d("Château de Rouanne","V",n("VIGNOBLES DE ROUANNE|SCI"),app="vinsobres")
d("Domaine Jaume","V",n("GFA PASCAL ET RICHARD JAUME|GFA","GFV DE VINSOBRES JAUME|AUPM"),app="vinsobres")
d("Château d'Aquéria","T",n("SCA CHATEAU D'AQUERIA|SCEA"),app="tavel")
d("Château La Genestière","V",n("CHATEAU LA GENESTIERE|SCEA"),app="tavel")
d("Prieuré de Montézargues","V",n("GFA DOMAINE DE MONTEZARGUES|AUPM"),app="tavel")
d("Domaine de l'Anglore","S",n("L'ANGLORE|EARL"),app="tavel")
d("Château de Ségriès","V",n("CHATEAU SEGRIES|GFA"),app="lirac")
d("Château Saint-Roch","V",n("CHATEAU SAINT ROCH BRUNEL FRERES|EARL"),"The Brunel brothers' Lirac estate (the Brunels also own Château de la Gardine).",app="lirac")
d("Château de Montfaucon","T",n("DOMAINE DE MONTFAUCON|EARL"),app="lirac")
d("Domaine du Castel Oualou","V",n("CASTEL OUALOU|GFA","SCI DOMAINE CASTEL OUALOU|SCI"),app="lirac")
# Not in the company register under any name we could find (held by the families themselves):
MISSING=["Domaine Thierry Allemand (Cornas)","Domaine Gonon (Saint-Joseph)","Domaine Alain Graillot (Crozes-Hermitage)",
 "Domaine Gilles Barge (Côte-Rôtie)","Domaine Levet (Côte-Rôtie)","Domaine Jean-Michel Gerin (Côte-Rôtie)","Domaine Clusel-Roch (Côte-Rôtie)",
 "Domaine Marc Sorrel (Hermitage)","Domaine Henri Bonneau (Châteauneuf)","Domaine du Vieux Donjon (Châteauneuf)","Domaine de la Janasse (Châteauneuf)",
 "Bosquet des Papes (Châteauneuf)","Domaine de Marcoux (Châteauneuf)","Domaine Gourt de Mautens (Rasteau)","Domaine Raspail-Ay (Gigondas)",
 "Domaine Moulin-la-Viguerie (Gaël Petit, La Combe des Rieu) (Tavel)"]
