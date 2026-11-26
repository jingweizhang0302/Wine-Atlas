# Leading Loire domaines for the Loire atlas, and how each is tied to the company land register
# (DGFiP "parcelles des personnes morales", situation 2026: Loire-Atlantique 44, Maine-et-Loire 49,
# Indre-et-Loire 37, Cher 18, Nièvre 58).
#   pat: regex searched in the registered company names (upper case, accents stripped) of the
#        appellation's communes. reg (filled after review, see process.py --find): list of
#        ("NAME|FORM", how), how = "n" the domaine's own name (or the family's) is in the company name,
#        "o" a known owner company named by us.
#   style: main wine, shown as the badge. tier: our rough standing (see wineinfo below).
# The Loire has no classification: the badge is the style, the tier is our reading of its standing.
REGIONS=[("nantais","Pays Nantais"),("anjou","Anjou"),("saumur","Saumur"),("touraine","Touraine"),("centre","Centre-Loire")]
APPS=[ # key, name, region, raw key in raw/aoc.json, filter on the INAO denomination list (None = all)
 ("muscadet","Muscadet Sèvre et Maine","nantais","muscadet",None),
 ("savennieres","Savennières","anjou","savennieres","-Roche"),
 ("roche-aux-moines","Savennières Roche aux Moines","anjou","savennieres","+Roche aux Moines"),
 ("coulee-de-serrant","Coulée de Serrant","anjou","serrant",None),
 ("layon","Coteaux du Layon","anjou","layon","-Quarts"),
 ("quarts-de-chaume","Quarts de Chaume","anjou","quarts",None),
 ("bonnezeaux","Bonnezeaux","anjou","bonnezeaux",None),
 ("saumur","Saumur","saumur","saumur","-Saumur-Champigny"),
 ("saumur-champigny","Saumur-Champigny","saumur","champigny",None),
 ("chinon","Chinon","touraine","chinon",None),
 ("bourgueil","Bourgueil","touraine","bourgueil","-Saint-Nicolas"),
 ("st-nicolas","Saint-Nicolas-de-Bourgueil","touraine","bourgueil","+Saint-Nicolas"),
 ("vouvray","Vouvray","touraine","vouvray",None),
 ("montlouis","Montlouis-sur-Loire","touraine","montlouis",None),
 ("sancerre","Sancerre","centre","sancerre",None),
 ("pouilly-fume","Pouilly-Fumé","centre","pouilly",None),
 ("menetou-salon","Menetou-Salon","centre","menetou",None),
]
STYLE={"MB":"Melon de Bourgogne · dry white","CB":"Chenin Blanc · dry white","CS":"Chenin Blanc · sweet white","CV":"Chenin Blanc · dry to sweet",
       "CF":"Cabernet Franc · red","CC":"Cabernet Franc and Chenin","SB":"Sauvignon Blanc · dry white","SP":"Sauvignon Blanc and Pinot Noir"}
C=[]
def d(name,app,style,tier,gv,price,pat,reg=(),note="",com=None,aka=(),lab=None,gb=None):
    C.append(dict(name=name,app=app,cls=style,tier=tier,gv=gv,price=price,pat=pat,reg=list(reg),note=note,com=com,aka=list(aka),lab=lab,gb=gb,near=None,zone=None))
# ---- Muscadet Sèvre et Maine
d("Domaine de la Pépière","muscadet","MB","top","Clos des Briords",22,r"PEPIERE|OLLIVIER|BRANGER")
d("Domaine Luneau-Papin","muscadet","MB","bench","Excelsior",35,r"LUNEAU")
d("Domaine de l'Écu","muscadet","MB","top","Granite",30,r"\bECU\b|BOSSARD|NIGER")
d("Domaine Michel Brégeon","muscadet","MB","top","Gorges",35,r"BREGEON")
d("Domaines Landron","muscadet","MB","val","Le Fief du Breil",20,r"LANDRON")
d("Domaine de la Haute Févrie","muscadet","MB","val","Excellence",22,r"HAUTE FEVRIE|SALMON")
d("Domaine Bonnet-Huteau","muscadet","MB","val","Les Gautronnières",20,r"BONNET HUTEAU|HUTEAU")
d("Domaine Jérémie Huchet","muscadet","MB","val","Clos les Montys",22,r"HUCHET")
# ---- Savennières
d("Nicolas Joly · Coulée de Serrant","coulee-de-serrant","CB","icon","Clos de la Coulée de Serrant",110,r"COULEE DE SERRANT|\bJOLY\b|ROCHE AUX MOINES",lab="Coulée de Serrant",aka=["Château de la Roche aux Moines","Nicolas Joly"])
d("Domaine aux Moines","roche-aux-moines","CB","top","Savennières Roche aux Moines",45,r"AUX MOINES|LAROCHE")
d("Domaine Damien Laureau","savennieres","CB","top","Les Genêts",45,r"LAUREAU")
d("Domaine du Closel","savennieres","CB","top","Clos du Papillon",40,r"CLOSEL|BAZIN")
d("Château d'Epiré","savennieres","CB","val","Cuvée Spéciale",30,r"EPIRE|BIZARD")
d("Domaine Éric Morgat","savennieres","CB","top","L'Enclos",55,r"MORGAT")
d("Thibaud Boudignon","savennieres","CB","star","Clos de la Hutte",70,r"BOUDIGNON")
# ---- Layon, Quarts de Chaume, Bonnezeaux
d("Domaine des Baumard","quarts-de-chaume","CV","top","Quarts de Chaume",60,r"BAUMARD")
d("Château Pierre-Bise","quarts-de-chaume","CV","top","Quarts de Chaume",60,r"PIERRE BISE|PAPIN")
d("Domaine Patrick Baudouin","quarts-de-chaume","CV","top","Quarts de Chaume",70,r"BAUDOUIN")
d("Domaine Belargus","quarts-de-chaume","CV","star","Quarts de Chaume",90,r"BELARGUS")
d("Château de Fesles","bonnezeaux","CS","top","Bonnezeaux",45,r"FESLES")
d("Domaine des Petits Quarts","bonnezeaux","CS","val","Bonnezeaux Le Malabé",35,r"PETITS QUARTS|GODINEAU")
d("Domaine Ogereau","layon","CV","top","Coteaux du Layon Saint-Lambert",35,r"OGEREAU")
d("Domaine Richard Leroy","layon","CB","icon","Les Noëls de Montbenault (Anjou)",90,r"LEROY RICHARD|RICHARD LEROY|\bR LEROY\b")
d("Château Soucherie","layon","CV","top","Coteaux du Layon Chaume",40,r"SOUCHERIE")
d("Domaine de Juchepie","layon","CS","top","Coteaux du Layon Faye",40,r"JUCHEPIE")
d("Château de la Roulerie","layon","CV","val","Coteaux du Layon Chaume",30,r"ROULERIE")
# ---- Saumur and Saumur-Champigny
d("Clos Rougeard","saumur-champigny","CF","icon","Le Bourg",300,r"ROUGEARD|NADY FOUCAULT|CHARLY FOUCAULT|FOUCAULT",note="The Foucault family sold Clos Rougeard to Martin and Olivier Bouygues in 2017.")
d("Domaine des Roches Neuves","saumur-champigny","CF","top","Les Mémoires",60,r"ROCHES NEUVES|GERMAIN")
d("Château de Villeneuve","saumur-champigny","CF","top","Le Grand Clos",45,r"CHATEAU DE VILLENEUVE|CHEVALLIER")
d("Château Yvonne","saumur-champigny","CC","top","Saumur-Champigny",45,r"YVONNE")
d("Domaine Filliatreau","saumur-champigny","CF","val","Vieilles Vignes",25,r"FILLIATREAU")
d("Château de Targé","saumur-champigny","CF","val","Saumur-Champigny",25,r"TARGE|PISANI")
d("Château du Hureau","saumur-champigny","CF","val","Fevettes",30,r"HUREAU|VATAN")
d("Domaine Antoine Sanzay","saumur-champigny","CF","star","Les Poyeux",45,r"SANZAY")
d("Domaine Guiberteau","saumur","CC","top","Brézé",90,r"GUIBERTEAU")
d("Arnaud Lambert (Château de Brézé, Domaine de Saint-Just)","saumur","CC","top","Clos du Midi",50,r"LAMBERT|SAINT JUST|ST JUST|BREZE",lab="Arnaud Lambert",aka=["Château de Brézé","Domaine de Saint-Just"])
d("Domaine du Collier","saumur","CB","star","La Charpenterie",70,r"COLLIER|ANTOINE FOUCAULT|FOUCAULT ANTOINE")
# ---- Chinon
d("Domaine Bernard Baudry","chinon","CF","top","La Croix Boissée",40,r"BAUDRY")
d("Domaine Charles Joguet","chinon","CF","top","Clos de la Dioterie",45,r"JOGUET")
d("Domaine Olga Raffault","chinon","CF","top","Les Picasses",30,r"RAFFAULT")
d("Domaine Philippe Alliet","chinon","CF","top","Coteau de Noiré",45,r"ALLIET")
d("Couly-Dutheil","chinon","CF","house","Clos de l'Écho",40,r"COULY")
d("Château de Coulaine","chinon","CF","val","Clos de Turpenay",25,r"COULAINE|BONNAVENTURE")
d("Domaine de la Noblaie","chinon","CF","top","Pierre de Tuf",30,r"NOBLAIE|MANZAGOL|BILLARD")
d("Domaine Fabrice Gasnier","chinon","CF","val","Vieilles Vignes",22,r"GASNIER")
# ---- Bourgueil, Saint-Nicolas-de-Bourgueil
d("Domaine Yannick Amirault","bourgueil","CF","top","La Petite Cave",40,r"AMIRAULT")
d("Domaine Pierre-Jacques Druet","bourgueil","CF","top","Vaumoreau",40,r"DRUET")
d("Catherine et Pierre Breton","bourgueil","CF","top","Les Perrières",35,r"BRETON")
d("Domaine de la Chevalerie","bourgueil","CF","top","Busardières",30,r"CHEVALERIE|CASLOT")
d("Domaine Lamé Delisle Boucard","bourgueil","CF","val","Bourgueil",25,r"LAME DELISLE|DELISLE BOUCARD")
d("Domaine de la Butte","bourgueil","CF","top","Mi-Pente",35,r"DE LA BUTTE|JACKY BLOT")
d("Domaine Frédéric Mabileau","st-nicolas","CF","val","Les Rouillères",25,r"MABILEAU")
d("Domaine Sébastien David","st-nicolas","CF","star","Hurluberlu",35,r"SEBASTIEN DAVID|DAVID SEBASTIEN")
d("Domaine du Mortier","st-nicolas","CF","val","Saint-Nicolas-de-Bourgueil",25,r"MORTIER|GAMBIER")
# ---- Vouvray
d("Domaine Huet","vouvray","CV","bench","Le Haut-Lieu Sec",50,r"\bHUET\b",note="Owned by the Hwang family since 2003; its three vineyards are Le Haut-Lieu, Le Mont and the Clos du Bourg.")
d("Domaine du Clos Naudin","vouvray","CV","bench","Vouvray Sec",50,r"FOREAU|CLOS NAUDIN")
d("Domaine Champalou","vouvray","CV","top","Cuvée des Fondraux",30,r"CHAMPALOU")
d("Domaine Vincent Carême","vouvray","CV","top","Le Clos",30,r"CAREME")
d("Domaine des Aubuisières","vouvray","CV","val","Le Bouchet",25,r"AUBUISIERES|FOUQUET")
d("Domaine François Pinon","vouvray","CV","top","Silex Noir",35,r"PINON")
d("Domaine Sébastien Brunet","vouvray","CV","val","Arpent",30,r"BRUNET")
d("Château Gaudrelle","vouvray","CV","val","Clos le Vigneau",25,r"GAUDRELLE|MONMOUSSEAU")
# ---- Montlouis
d("Domaine François Chidaine","montlouis","CV","top","Les Tuffeaux",40,r"CHIDAINE")
d("Domaine de la Taille aux Loups","montlouis","CV","top","Clos de Mosny",45,r"TAILLE AUX LOUPS|\bBLOT\b")
d("Domaine Frantz Saumon","montlouis","CV","star","Minéral +",35,r"SAUMON")
d("Domaine Lise et Bertrand Jousset","montlouis","CV","val","Montlouis Sec",30,r"JOUSSET")
d("Domaine de la Grange Tiphaine","montlouis","CV","top","Clef de Sol",35,r"GRANGE TIPHAINE|DELECHENEAU")
# ---- Sancerre
d("Domaine François Cotat","sancerre","SB","icon","Les Monts Damnés",80,r"FRANCOIS COTAT|COTAT FRANCOIS")
d("Domaine Pascal Cotat","sancerre","SB","icon","La Grande Côte",75,r"PASCAL COTAT|COTAT PASCAL")
d("Domaine Vacheron","sancerre","SP","bench","Les Romains",60,r"VACHERON")
d("Domaine Alphonse Mellot","sancerre","SP","bench","Edmond",70,r"MELLOT")
d("Henri Bourgeois","sancerre","SB","house","La Côte des Monts Damnés",55,r"BOURGEOIS")
d("Domaine Gérard Boulay","sancerre","SB","top","Clos de Beaujeu",55,r"BOULAY")
d("Domaine Lucien Crochet","sancerre","SB","top","Le Chêne Marchand",40,r"LUCIEN CROCHET|CROCHET LUCIEN")
d("Domaine François Crochet","sancerre","SB","top","Le Chêne Marchand",40,r"FRANCOIS CROCHET|CROCHET FRANCOIS")
d("Pascal Jolivet","sancerre","SB","house","Les Caillottes",35,r"JOLIVET")
d("Domaine Vincent Pinard","sancerre","SB","top","Chêne Marchand",45,r"PINARD")
d("Domaine Sébastien Riffault","sancerre","SB","star","Akmenine",40,r"SEBASTIEN RIFFAULT|RIFFAULT SEBASTIEN")
d("Domaine Claude Riffault","sancerre","SB","top","Les Chailloux",35,r"CLAUDE RIFFAULT|RIFFAULT CLAUDE")
d("Domaine Paul Prieur","sancerre","SB","val","Sancerre",30,r"PRIEUR")
# ---- Pouilly-Fumé
d("Domaine Didier Dagueneau","pouilly-fume","SB","icon","Silex",200,r"DIDIER DAGUENEAU|DAGUENEAU DIDIER|DAGUENEAU LOUIS|LOUIS BENJAMIN")
d("Château du Nozet (de Ladoucette)","pouilly-fume","SB","house","Baron de L",90,r"LADOUCETTE|NOZET")
d("Château de Tracy","pouilly-fume","SB","top","Haute Densité",40,r"TRACY|ESTUTT")
d("Domaine Michel Redde","pouilly-fume","SB","top","Les Bois de Saint-Andelain",35,r"REDDE")
d("Domaine Jonathan Pabiot","pouilly-fume","SB","star","Aubaine",35,r"PABIOT")
d("Domaine Alexandre Bain","pouilly-fume","SB","star","Pierre Précieuse",40,r"\bBAIN\b")
d("Domaine Serge Dagueneau et Filles","pouilly-fume","SB","val","Les Filles",30,r"SERGE DAGUENEAU|DAGUENEAU SERGE")
d("Domaine A. Cailbourdin","pouilly-fume","SB","val","Les Cris",30,r"CAILBOURDIN")
# ---- Menetou-Salon
d("Domaine Henry Pellé","menetou-salon","SB","top","Morogues",28,r"PELLE")
d("Domaine Philippe Gilbert","menetou-salon","SP","top","Les Renardières",35,r"GILBERT")
d("Domaine de Chatenoy","menetou-salon","SB","val","Menetou-Salon",22,r"CHATENOY|CLEMENT")
# ---- register companies, chosen by hand from process.py --find (2026-11-26). Only clear matches: a common family
# name with no domaine word (Luneau, Sanzay, Amirault, Mabileau, Raffault...) is left out rather than guessed.
REG={
 "Domaine de la Pépière":["EARL LA PEPIERE|EARL"],
 "Domaine de l'Écu":["DOMAINE DE L'ECU|SAS"],
 "Domaines Landron":["GFA PIERRE LANDRON|GFA"],
 "Domaine de la Haute Févrie":["GROUPEMENT FONCIER AGRICOLE SALMON|GFA"],
 "Domaine Bonnet-Huteau":["BONNET HUTEAU PINEAU|SCEA"],
 "Domaine Jérémie Huchet":["VIGNOBLE FAMILLE HUCHET|SCI"],
 "Domaine aux Moines":["GFA MADAME LAROCHE|GFA"],
 "Thibaud Boudignon":["DOMAINE THIBAUD BOUDIGNON|SCEA"],
 "Domaine des Baumard":["DOMAINE DES BAUMARD|SCEA"],
 "Château Pierre-Bise":["EARL CHATEAU PIERRE BISE|EARL","DU CHATEAU DE PIERRE BISE|SCI"],
 "Domaine Patrick Baudouin":["DOMAINE PATRICK BAUDOUIN|SAS"],
 "Domaine Belargus":["DOMAINE BELARGUS|SCEA"],
 "Château de Fesles":["DE FESLES|SAS"],
 "Domaine des Petits Quarts":["SAS DES PETITS QUARTS|SAS"],
 "Domaine Ogereau":["GFA OGEREAU VINCENT|GFA","SCEA DOMAINE OGEREAU|SCEA"],
 "Château Soucherie":["VIGNES ET TERRES SOUCHERIE|SCI","CHATEAU SOUCHERIE|SCEA"],
 "Clos Rougeard":["SCEA DU CLOS ROUGEARD|SCEA"],
 "Domaine des Roches Neuves":["SA DU DOMAINE DES ROCHES NEUVES|SAS"],
 "Château Yvonne":["CHATEAU YVONNE|SCEA"],
 "Domaine Filliatreau":["SA FILLIATREAU|SA","DOMAINE FILLIATREAU|SC"],
 "Château de Targé":["CHATEAU DE TARGE|GFA","SCEA PISANI-FERRY|SCEA"],
 "Arnaud Lambert (Château de Brézé, Domaine de Saint-Just)":["SCEA YVES LAMBERT|SCEA","SCI DU CHATEAU DE BREZE|SCI"],
 "Domaine Bernard Baudry":["GFA BERNARD BAUDRY|GFA","SCEA BERNARD BAUDRY|SCEA"],
 "Domaine Charles Joguet":["SCEA CHARLES JOGUET|SCEA"],
 "Couly-Dutheil":["SCEA COULY-DUTHEIL PERE ET FILS|SCEA"],
 "Château de Coulaine":[("GFA DE BONNAVENTURE|GFA","o")],
 "Domaine de la Noblaie":["GFA DU VAUBRETON LA NOBLAIE|GFA"],
 "Domaine de la Chevalerie":["DE LA CHEVALERIE|SCI",("CASLOT - PONTONNIER|EARL","o")],
 "Domaine de la Butte":[("J BLOT|SCEA","o")],
 "Domaine Frédéric Mabileau":["EARL FREDERIC MABILEAU|EARL"],
 "Domaine Vincent Carême":["DOMAINE VINCENT CAREME|SCEA","GFA VINCENT ET TANIA CAREME|GFA"],
 "Domaine des Aubuisières":[("FOUQUET BERNARD MICHELE|GFA","o"),("GROUPEMENT FONCIER AGRICOLE FOUQUET BERNARD  MICHELE|AUPM","o")],
 "Château Gaudrelle":["GROUPEMENT FONCIER VITICOLE GAUDRELLE|GFA"],
 "Domaine de la Grange Tiphaine":["GFA DELECHENEAU|GFA"],
 "Domaine Vacheron":["VACHERON PERE ET FILS|GFA","VACHERON VIGNERONS SAS|SAS"],
 "Domaine Alphonse Mellot":["SCEA ALPHONSE MELLOT|SCEA"],
 "Henri Bourgeois":["DOMAINE HENRI BOURGEOIS|SARL","SAS HENRI BOURGEOIS|SAS","HOLDING HENRI BOURGEOIS|SCI"],
 "Domaine Gérard Boulay":["FAMILLE BOULAY|GFA","GERARD BOULAY|SAS"],
 "Domaine Lucien Crochet":["LUCIEN CROCHET SA|SA"],
 "Pascal Jolivet":["GROUPEMENT FONCIER AGRICOLE LE PRIEURE JOLIVET|GFA"],
 "Domaine Paul Prieur":["SC D EXPLOITATION AGRICOLE PAUL PRIEUR ET FILS|AUPM"],
 "Domaine Didier Dagueneau":["DOMAINE DIDIER DAGUENEAU|SARL"],
 "Château de Tracy":["CHATEAU DE TRACY|GFA","GROUPEMENT FONCIER AGRICOLE DU CHATEAU DE TRACY II|AUPM"],
 "Domaine Michel Redde":["REDDE ET FILS|SCI","MICHEL REDDE ET FILS|SAS"],
 "Domaine A. Cailbourdin":["GROUPEMENT FONCIER AGRICOLE CAILBOURDIN|GFA","GFA CAILBOURDIN PRINCE SOCIETE CIVILE|AUPM"],
 "Domaine Henry Pellé":["EXPL AGR DU DOMAINE HENRY PELLE|SC"],
 "Domaine de Chatenoy":["DOMAINE DE CHATENOY|SCEA"],
}
for c in C:
    c['reg']=[(r,"n") if isinstance(r,str) else tuple(r) for r in REG.get(c['name'],[])]
assert all(k in {c['name'] for c in C} for k in REG), [k for k in REG if k not in {c['name'] for c in C}]
