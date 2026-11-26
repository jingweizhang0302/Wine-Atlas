# Famous châteaux of the Bordeaux atlas, and how each is tied to the company land register
# (DGFiP "parcelles des personnes morales", situation 2026, Gironde).
#   reg: list of (register name as "NAME|FORM", how). how = "n": the château's own name is in the
#        registered company's name. "o": the company is the château's known owner (public record,
#        e.g. owner's group), named by us; its plots may include sister estates (note says so).
# Classification keys: 1855 Médoc growths (1..5), "S1"/"S2" 1855 Sauternes-Barsac (P = premier cru
# supérieur), "G" Graves cru classé (1959), "SA"/"SB" St-Émilion premier grand cru classé A/B (2022),
# "SX" left the St-Émilion classification in 2021-22, "PO" Pomerol (never classified), "CB" cru bourgeois / other famous.
REGIONS=[("medoc","Médoc"),("pessac","Pessac-Léognan"),("graves","Graves & Sauternes"),("stem","Saint-Émilion"),("pomerol","Pomerol")]
APPS=[ # key, name, region, INAO denomination that defines it
 ("st-estephe","Saint-Estèphe","medoc","Saint-Estèphe"),
 ("pauillac","Pauillac","medoc","Pauillac"),
 ("st-julien","Saint-Julien","medoc","Saint-Julien"),
 ("margaux","Margaux","medoc","Margaux"),
 ("listrac","Listrac-Médoc","medoc","Listrac-Médoc"),
 ("moulis","Moulis-en-Médoc","medoc","Moulis ou Moulis-en-Médoc"),
 ("haut-medoc","Haut-Médoc","medoc","Haut-Médoc"),
 ("pessac-leognan","Pessac-Léognan","pessac","Pessac-Léognan"),
 ("graves","Graves","graves","Graves"),
 ("sauternes","Sauternes","graves","Sauternes"),
 ("barsac","Barsac","graves","Barsac"),
 ("st-emilion","Saint-Émilion Grand Cru","stem","Saint-Emilion grand cru"),
 ("pomerol","Pomerol","pomerol","Pomerol"),
]
C=[]
def ch(name,app,cls,reg,note="",com=None,aka=(),lab=None,near=None,zone=None):
    C.append(dict(name=name,app=app,cls=cls,reg=reg,note=note,com=com,aka=list(aka),lab=lab,near=near,zone=zone))
# v25 zone=(group, [(lon,lat,place name),...], published ha, source): estates of one company that the register cannot tell apart.
#   process.py gives each of the group's plots to the nearest of its estates' places (weighted, so each estate ends up with its
#   published share of the company's vines). An inference, labelled as such on the page.   # near: (château, metres): of a shared company, the plots within that distance of that château go here   # com: only plots in this commune (INSEE code without 33)
n=lambda *a:[(x,"n") for x in a]
# ---- Pauillac
ch("Château Lafite Rothschild","pauillac",1,n("CHATEAU LAFITE ROTHSCHILD|SC"),"The company's few Saint-Estèphe plots sit just over the commune line from Lafite.")
ch("Château Latour","pauillac",1,n("SOC CIVILE DU VIGNOBLE DE CHATEAU LATOUR|SC"))
ch("Château Mouton Rothschild","pauillac",1,[("GROUPEMENT FONCIER AGRICOLE DES VIGNOBLES DE LA BARONNE PHIL|GFA","o")],"All three Rothschild Pauillac estates are registered to one land company (the Baronne Philippine de Rothschild GFA), and the register does not say which plot belongs to which. The split shown is our inference: each plot goes to the nearest of the estate's own places, with the borders moved until each estate gets its published share of the company's vines. The company's registered vines (about 220 ha) come to about 12% more than the three published areas together (195 ha), so each estate here comes out a little larger than published. Mouton: about 84 ha around the château at Le Pouyalet.",zone=("rothschild",[(-0.76847,45.21529,"Château Mouton Rothschild")],84,"published vineyard area"))
ch("Château d'Armailhac","pauillac",5,[("GROUPEMENT FONCIER AGRICOLE DES VIGNOBLES DE LA BARONNE PHIL|GFA","o")],"All three Rothschild Pauillac estates are registered to one land company (the Baronne Philippine de Rothschild GFA), and the register does not say which plot belongs to which. The split shown is our inference: each plot goes to the nearest of the estate's own places, with the borders moved until each estate gets its published share of the company's vines. The company's registered vines (about 220 ha) come to about 12% more than the three published areas together (195 ha), so each estate here comes out a little larger than published. D'Armailhac: about 70 ha; historically its vines ran from Mouton south to Pibran, and its château (the old Mouton Baron Philippe) stands just south of Mouton.",zone=("rothschild",[(-0.76985,45.21107,"Château Mouton Baron Philippe (d'Armailhac)"),(-0.76548,45.2035,"Pibran")],70,"published vineyard area"))
ch("Château Clerc Milon","pauillac",5,[("GROUPEMENT FONCIER AGRICOLE DES VIGNOBLES DE LA BARONNE PHIL|GFA","o")],"All three Rothschild Pauillac estates are registered to one land company (the Baronne Philippine de Rothschild GFA), and the register does not say which plot belongs to which. The split shown is our inference: each plot goes to the nearest of the estate's own places, with the borders moved until each estate gets its published share of the company's vines. The company's registered vines (about 220 ha) come to about 12% more than the three published areas together (195 ha), so each estate here comes out a little larger than published. Clerc Milon: about 41 ha on the rises of Milon and Mousset, next to Lafite.",zone=("rothschild",[(-0.7805,45.2211,"Milon"),(-0.7651,45.22349,"Mousset")],41,"published vineyard area"))
ch("Château Pichon Baron","pauillac",2,[("SOCIETE DE PICHON LONGUEVILLE|SNC","n")],"Pichon Longueville Baron, owned by AXA Millésimes.")
ch("Château Pichon Longueville Comtesse de Lalande","pauillac",2,n("CHAT PICHON LONGUEVILLE COMTESSE LALANDE|SC"))
ch("Château Lynch-Bages","pauillac",5,n("SOCIETE CIVILE DE LYNCH BAGES|SC","CHATEAU LYNCH BAGES|SAS"))
ch("Château Pontet-Canet","pauillac",5,n("CHATEAU PONTET CANET|SAS"))
ch("Château Grand-Puy-Lacoste","pauillac",5,n("GFA DU CHATEAU GRAND PUY LACOSTE|GFA"))
ch("Château Duhart-Milon","pauillac",4,n("SOC CIVILE CHATEAU DUHART MILON|SC"))
ch("Château Batailley","pauillac",5,n("SOCIETE CIVILE DU CHATEAU BATAILLEY|SC"))
ch("Château Haut-Batailley","pauillac",5,n("CHATEAU HAUT-BATAILLEY|SAS"))
ch("Château Grand-Puy-Ducasse","pauillac",5,n("SOCIETE CIVILE CHATEAU GRAND PUY DUCASSE|SC"))
ch("Château Pédesclaux","pauillac",5,n("CHATEAU PEDESCLAUX|SAS"))
ch("Château Lynch-Moussas","pauillac",5,n("SOCIETE CIVILE DU CHATEAU LYNCK MOUSSAS|SCEA"))
ch("Château Croizet-Bages","pauillac",5,n("SCEA CHATEAU CROIZET-BAGES|SCEA"))
ch("Château Haut-Bages Libéral","pauillac",5,n("SOCIETE HAUT BAGES LIBERAL|SAS","CHATEAU HAUT BAGES LIBERAL SA|SA"))
# ---- Saint-Julien
ch("Château Léoville Las Cases","st-julien",2,n("DU CHATEAU LEOVILLE LAS CASES|SCEA"))
ch("Château Léoville Barton","st-julien",2,n("SOCIETE DES CHATEAUX LANGOA ET LEOVILLE BARTON|SAS"),"Both Barton estates are registered to one company, and the register does not say which plot is which. The split shown is our inference: plots near the Langoa château (the old Pontet-Langlois estate) go to Langoa, the rest to Léoville Barton, sized to their published areas. Léoville Barton (about 50 ha) has no château of its own; its wine is made at Langoa. Its land was part of the old Léoville estate.",zone=("barton",[(-0.74102,45.1631,"Léoville")],50,"published vineyard area"))
ch("Château Langoa Barton","st-julien",3,n("SOCIETE DES CHATEAUX LANGOA ET LEOVILLE BARTON|SAS"),"Both Barton estates are registered to one company, and the register does not say which plot is which. The split shown is our inference: plots near the Langoa château (the old Pontet-Langlois estate) go to Langoa, the rest to Léoville Barton, sized to their published areas. Langoa Barton: about 17 ha.",zone=("barton",[(-0.74009,45.15775,"Château Langoa Barton")],17,"published vineyard area"))
ch("Château Gruaud Larose","st-julien",2,n("CHATEAU GRUAUD LAROSE|SA"))
ch("Château Ducru-Beaucaillou","st-julien",2,n("DUCRU BEAUCAILLOU SA|SA","DU CHATEAU DUCRU BEAUCAILLOU|GFA","GFA DUCRU BEAUCAILLOU BORIE|GFA"),"Three Borie-family companies. Their plots outside Saint-Julien (Listrac, Cussac) belong to the family's other estates and are shown grey.",com=("423",))
ch("Château Lagrange","st-julien",3,n("CHATEAU LAGRANGE|SAS"))
ch("Château Talbot","st-julien",4,n("CHATEAU TALBOT SA|SAS"))
ch("Château Beychevelle","st-julien",4,n("CHATEAU BEYCHEVELLE|SC"))
ch("Château Léoville Poyferré","st-julien",2,[],"Its farming company is in the register, but no vine plots stand in its name; the land is held some other way (for example by family members), which the register does not show.")
ch("Château Branaire-Ducru","st-julien",4,[],"Not found under its own name in the company register.")
# ---- Saint-Estèphe
ch("Château Cos d'Estournel","st-estephe",2,[("DOMAINES REYBIER|SA","o")],"Registered to Domaines Reybier, Michel Reybier's company that owns Cos d'Estournel; may include its other Saint-Estèphe holdings.")
ch("Château Montrose","st-estephe",2,n("FONCIERE DU CHATEAU MONTROSE|SCEA"))
ch("Château Calon-Ségur","st-estephe",3,n("SCEA DU CHATEAU CALON SEGUR|SCEA"))
ch("Château Lafon-Rochet","st-estephe",4,n("CHATEAU LAFON ROCHET|SAS"))
ch("Château Phélan Ségur","st-estephe","CB",n("SCEA CHATEAU PHELAN SEGUR|SCEA"))
ch("Château Haut-Marbuzet","st-estephe","CB",[("GFA VIGNOBLES DUBOSCQ ET FILS|GFA","o"),("LES FILS D HENRI DUBOSCQ|GFA","o")],"Registered to the Duboscq family companies, which own Haut-Marbuzet and neighbouring estates.")
ch("Château Les Ormes de Pez","st-estephe","CB",n("CHATEAU LES ORMES DE PEZ|SAS"))
ch("Château Meyney","st-estephe","CB",n("PRIEURE DE MEYNEY|SC"))
# ---- Margaux
ch("Château Margaux","margaux",1,n("SCA CHATEAU MARGAUX|SC"))
ch("Château Palmer","margaux",3,n("SOCIETE CIVILE DU CHATEAU PALMER|SC"))
ch("Château Rauzan-Ségla","margaux",2,n("CHATEAU RAUZAN-SEGLA|SAS"))
ch("Château Rauzan-Gassies","margaux",2,n("SOC CIVILE DU CHATEAU RAUZAN GASSIES|SCEA"))
ch("Château Durfort-Vivens","margaux",2,n("CHATEAU DURFORT|SAS"))
ch("Château Lascombes","margaux",2,n("CHATEAU LASCOMBES|SAS"))
ch("Château Brane-Cantenac","margaux",2,[("SOCIETE VITICOLE HENRI LURTON|SCEA","o")],"Registered to Henri Lurton's company, owner of Brane-Cantenac.")
ch("Château d'Issan","margaux",3,n("SOCIETE CIVILE DU CHATEAU D ISSAN|SC"))
ch("Château Kirwan","margaux",3,[("SCHRODER ET SCHYLER ET COMPAGNIE|SA","o")],"Registered to Schröder & Schÿler, the négociant house that owns Kirwan.")
ch("Château Giscours","margaux",3,n("CHATEAU GISCOURS|SAS"),"Includes vines in Arsac and Macau, some outside the Margaux appellation.")
ch("Château Cantenac Brown","margaux",3,n("CHATEAU BROWN CANTENAC|SCEA"))
ch("Château Malescot St-Exupéry","margaux",3,n("ZUGER MALESCOT|GFA","SCEA CHATEAU MALESCOT ST EXUPERY|SCEA"))
ch("Château Boyd-Cantenac & Pouget","margaux",3,n("GFA CHATEAU BOYD CANTENAC CHATEAU POUGET|GFA","SCE DES CHATEAUX BOYD CANTENAC ET POUGET|SC"),"One family company holds both estates, Boyd-Cantenac (third growth) and Pouget (fourth growth), and the register does not say which plot is which, so they are drawn together.",aka=["Château Pouget"],lab="Boyd-Cantenac & Pouget")
ch("Château Ferrière","margaux",3,n("SOCIETE DU CHATEAU FERRIERE|SAS"))
ch("Château du Tertre","margaux",5,n("SCI CHATEAU DU TERTRE|SCI"))
ch("Château Prieuré-Lichine","margaux",4,n("CHATEAU PRIEURE LICHINE|SAS"))
ch("Château Marquis de Terme","margaux",4,n("MARQUIS DE TERME SENECLAUZE|SC","CHATEAU MARQUIS DE TERME SAS|SAS"))
ch("Château Dauzac","margaux",5,n("CHATEAU DAUZAC|SCEA"))
ch("Château d'Angludet","margaux","CB",n("GFA CHATEAU D ANGLUDET|GFA"))
# ---- Haut-Médoc / Listrac / Moulis
ch("Château La Lagune","haut-medoc",3,n("AGRICOLE DU CHATEAU LA LAGUNE|STE"))
ch("Château Cantemerle","haut-medoc",5,n("SOC CIV DU CHATEAU CANTEMERLE|SC"))
ch("Château La Tour Carnet","haut-medoc",4,n("BERNARD MAGREZ-CHATEAU LA TOUR CARNET|SAS"))
ch("Château Belgrave","haut-medoc",5,n("GPA DE CHATEAU BELGRAVE|GFA"))
ch("Château de Camensac","haut-medoc",5,n("SOCIETE FERMIERE DU CHATEAU DE CAMENSAC|SA"))
ch("Château Chasse-Spleen","moulis","CB",n("CHATEAU CHASSE SPLEEN|SAS"))
ch("Château Poujeaux","moulis","CB",n("CHATEAU POUJEAUX|SCEA"))
ch("Château Clarke","listrac","CB",[("EXPLOIT VINICOLE EDMOND ROTHSCHILD|SAS","o")],"Registered to the Edmond de Rothschild wine company. Only its Listrac plots are shown as Clarke; its Moulis plots (its other estate there) are shown grey.",com=("248",))
ch("Château Fourcas Hosten","listrac","CB",n("SOC CIVILE DU CHATEAU FOURCAS HOSTEN|SC"))
# ---- Pessac-Léognan
# Both estates are registered to the one company, Domaine Clarence Dillon. The register cannot tell
# their plots apart, so they are split by commune: Pessac plots to Haut-Brion (about 49 ha), Talence
# plots to La Mission (about 29 ha), close to the published sizes (51 ha and 29 ha). Inferred, said so on the page.
ch("Château Haut-Brion","pessac-leognan","1G",[("DOMAINE CLARENCE DILLON|SAS","o")],"The same company owns La Mission Haut-Brion across the road. The register does not say which plot belongs to which estate, so the Pessac plots are shown as Haut-Brion and the Talence plots as La Mission; this is close to the published sizes (about 51 and 29 ha), but the line between them is inferred.",com=("318",))
ch("Château La Mission Haut-Brion","pessac-leognan","G",[("DOMAINE CLARENCE DILLON|SAS","o")],"The same company owns Haut-Brion across the road. The register does not say which plot belongs to which estate, so the Talence plots are shown as La Mission and the Pessac plots as Haut-Brion; this is close to the published sizes (about 29 and 51 ha), but the line between them is inferred.",com=("522",))
ch("Château Pape Clément","pessac-leognan","G",n("CHATEAU PAPE CLEMENT|SAS"),"Only the Pessac plots are shown as Pape Clément; the company's Martillac vines are shown grey.",com=("318",))
ch("Château Smith Haut Lafitte","pessac-leognan","G",n("SOCIETE CIVILE DU CHATEAU SMITH HAUT LAFITTE|SC"))
ch("Château Haut-Bailly","pessac-leognan","G",n("CHATEAU HAUT BAILLY|SAS"))
ch("Domaine de Chevalier","pessac-leognan","G",n("DOMAINE DE CHEVALIER|SC"),"Only the Léognan plots are shown; the company's vines in Martillac and Sauternes belong to its other estates and are shown grey.",com=("238",))
ch("Château Malartic-Lagravière","pessac-leognan","G",n("SOC CIVILE CHATEAU MALARTIC-LAGRAVIERE|SC"))
ch("Château Carbonnieux","pessac-leognan","G",[("A PERRIN ET FILS|SCEA","o")],"Registered to A. Perrin et Fils, the Perrin family company. Only its plots in Léognan and Villenave-d'Ornon, where Carbonnieux lies, are shown; the family's other vines are grey.",com=("238","550"))
ch("Château de Fieuzal","pessac-leognan","G",n("CHATEAU DE FIEUZAL|SC"))
ch("Château Olivier","pessac-leognan","G",n("CHATEAU D OLIVIER|SAS"))
ch("Château Bouscaut","pessac-leognan","G",n("SOCIETE DU CHATEAU BOUSCAUT|SAS"))
ch("Château Latour-Martillac","pessac-leognan","G",n("GFA DU CHATEAU LATOUR MARTILLAC|GFA"))
ch("Château Couhins","pessac-leognan","G",[("INSTITUT NATIONAL DE RECHERCHE POUR L'AGRICULTURE L'ALIMENTA|EPA","o")],"Owned by INRAE, the national agricultural research institute.")
ch("Château Les Carmes Haut-Brion","pessac-leognan","CB",n("CHATEAU LES CARMES HAUT BRION|SCEA"),"Only the plots in Pessac and Bordeaux, where the estate's walled vineyard lies, are shown; the company's Martillac vines belong to another estate and are grey.",com=("318","063"))
ch("Château Larrivet Haut-Brion","pessac-leognan","CB",n("CHATEAU LARRIVET HAUT BRION|SAS"))
ch("Château La Louvière","pessac-leognan","CB",[("LES VIGNOBLES ANDRE LURTON|SAS","o")],"Registered to André Lurton's company. Only its Léognan plots are shown as La Louvière; its Martillac and other vines belong to its other estates and are grey, so La Louvière may be undercounted.",com=("238",))
# ---- Sauternes / Barsac
ch("Château d'Yquem","sauternes","SP",n("CIVILE CHATEAU YQUEM|STE"))
ch("Château Guiraud","sauternes","S1",n("SOC CIVIL AGRI CHATEAU GUIRAUD|SC"))
ch("Château Suduiraut","sauternes","S1",n("CHATEAU SUDUIRAUT|SAS"))
ch("Château de Rayne Vigneau","sauternes","S1",n("DU CHATEAU RAYNE VIGNEAU|SC"))
ch("Château La Tour Blanche","sauternes","S1",[("REGION D'AQUITAINE|COLL","o"),("REGION NOUVELLE-AQUITAINE|COLL","o")],"Owned by the region, which runs a wine school there.")
ch("Château Lafaurie-Peyraguey","sauternes","S1",n("CHATEAU LAFAURIE PEYRAGUEY|SARL"))
ch("Clos Haut-Peyraguey","sauternes","S1",n("BERNARD MAGREZ - CLOS HAUT PEYRAGUEY|SAS"))
ch("Château Rabaud-Promis","sauternes","S1",n("CHATEAU-RABAUD-PROMIS|SCEA"))
ch("Château Sigalas Rabaud","sauternes","S1",n("GFA DU CHATEAU SIGALAS RABAUD|GFA"))
ch("Château Filhot","sauternes","S2",n("DU CHATEAU FILHOT|GFA"))
ch("Château d'Arche","sauternes","S2",n("CHATEAU D'ARCHE|SAS"))
ch("Château Rieussec","sauternes","S1",[],"Société du Château Rieussec is in the register, but no vine plots stand in its name; the land is held some other way, which the register does not show.")
ch("Château Climens","barsac","S1",n("SOC FERMIERE CHATEAU CLIMENS|SC"))
ch("Château Coutet","barsac","S1",n("CHATEAU COUTET SOC CIVILE|SC"))
ch("Château Doisy-Védrines","barsac","S2",n("CHATEAU DOISY VEDRINES|SC"))
ch("Château Nairac","barsac","S2",n("CHATEAU NAIRAC|SCEA"))
# ---- Saint-Émilion
ch("Château Cheval Blanc","st-emilion","SX",n("CHATEAU CHEVAL BLANC|SAS"),"The company's Libourne plots are mostly Château Quinault l'Enclos.")
ch("Château Ausone","st-emilion","SX",n("SCEA CHATEAU AUSONE|SCEA"))
ch("Château Angélus","st-emilion","SX",n("GFA CHATEAUX MAZERAT ET ANGELUS|GFA"))
ch("Château Figeac","st-emilion","SA",n("CHATEAU FIGEAC-MANONCOURT PROPRIETAIRE|GFA"))
ch("Château Pavie","st-emilion","SA",n("CHATEAU PAVIE|SAS"))
ch("Château Troplong Mondot","st-emilion","SB",[("CHATEAU MONDOT|SA","n")])
ch("Château Canon","st-emilion","SB",n("CHATEAU CANON|SC"))
ch("Château Bélair-Monange","st-emilion","SB",n("S C  CHATEAU BELAIR-MONANGE|SCEA"))
ch("Clos Fourtet","st-emilion","SB",n("SCEA CLOS FOURTET|SCEA"))
ch("Château Beau-Séjour Bécot","st-emilion","SB",n("GFA DE BEAUSEJOUR BECOT|GFA","SCEA DE BEAU-SEJOUR BECOT|SCEA"))
ch("Château Beauséjour (Duffau-Lagarrosse)","st-emilion","SB",[("BEAUSEJOUR COURTIN|SAS","o")],"Bought by the Courtin family in 2021; registered as Beauséjour Courtin.")
ch("Château Pavie Macquin","st-emilion","SB",n("CHAT PAVIE MACQUIN|GFA"))
ch("Château Trottevieille","st-emilion","SB",n("SOCIETE CIVILE DU CHATEAU TROTTEVIEILLE|SC"))
ch("Château de Valandraud","st-emilion","SB",[("THUNEVIN|SAS","o")],"Registered to Thunevin SAS, Jean-Luc Thunevin's company; may include his other estates.")
ch("Château Canon-la-Gaffelière","st-emilion","SB",[],"Not found under its own name in the company register.")
ch("La Mondotte","st-emilion","SB",[],"Not found under its own name in the company register.")
ch("Château Larcis Ducasse","st-emilion","SB",[],"Not found under its own name in the company register.")
ch("Château La Gaffelière","st-emilion","SX",n("SA CHATEAU DE LA GAFFELIERE|SAS","S C A DU CHATEAU LA GAFFELIERE|SC"))
ch("Château Grand Mayne","st-emilion","CB",n("CHATEAU GRAND MAYNE|SC"))
ch("Château Soutard","st-emilion","CB",n("STE D EXP CHATEAU SOUTARD|SC"))
# ---- Pomerol
ch("Petrus","pomerol","PO",n("PETRUS|SC"))
ch("Château Lafleur","pomerol","PO",[("SOCIETE AGRICOLE DE LAFLEUR|SCEA","n")])
ch("Château La Croix de Gay","pomerol","PO",n("GFA CHATEAU LA CROIX DE GAY|GFA"),"The estate's land company also holds the small parcel that makes Château Lafleur de Gay, drawn separately.")
ch("Château Lafleur de Gay","pomerol","PO",[("GFA CHATEAU LA CROIX DE GAY|GFA","o")],"Lafleur de Gay is made from a parcel of Château La Croix de Gay next to Château Lafleur. Both are registered to the La Croix de Gay land company, so the register cannot say which plot is which: the plot shown here (cadastre Pomerol B 1275, 1.1 ha) is the only one of that company's plots that touches Lafleur's vines, so it is taken as the Lafleur de Gay parcel (inferred).",near=("Château Lafleur",30),aka=["Lafleur de Gay"])
ch("Vieux Château Certan","pomerol","PO",n("SOC CIVILE AGRICOLE VIEUX CHATEAU CERTAN|SCEA"))
ch("Château L'Évangile","pomerol","PO",n("CHATEAU L'EVANGILE|SC","SC CHAT L EVANGILE|SC"))
ch("Château La Conseillante","pomerol","PO",[("HERITIERS NICOLAS VITICULTURE|SC","o")],"Registered to the Nicolas heirs' company, the family that owns La Conseillante.")
ch("Château L'Église-Clinet","pomerol","PO",n("SCEA CHATEAU L'EGLISE CLINET|SCEA"))
ch("Château Trotanoy","pomerol","PO",n("CHATEAU TROTANOY|SC"))
ch("Château La Fleur-Pétrus","pomerol","PO",n("S C  DU CHATEAU LA FLEUR PETRUS|SC"))
ch("Ets Jean-Pierre Moueix (other Pomerol vines)","pomerol","PO",[("ETABLISSEMENTS JEAN PIERRE MOUEIX|SAS","o")],"The Moueix house, owner of Trotanoy, La Fleur-Pétrus, Hosanna and others; the register does not split these plots by estate.")
ch("Château Clinet","pomerol","PO",n("CHATEAU CLINET|SCEA"))
ch("Château Gazin","pomerol","PO",n("GFA CHATEAU GAZIN|GFA"))
ch("Château Nénin","pomerol","PO",n("SOC CIVILE CHATEAU NENIN|SC"))
ch("Château Beauregard","pomerol","PO",n("SCEA DU CHATEAU DE BEAUREGARD|SCEA"))
ch("Château Petit-Village","pomerol","PO",n("SOCIETE CIVILE D EXPLOITATION AGRICOLE PETIT VILLAGE|SC"))
ch("Château Le Bon Pasteur","pomerol","PO",n("LE BON PASTEUR|SAS"))
ch("Château Certan de May","pomerol","PO",n("CHATEAU CERTAN DE MAY|GFA"))
ch("Clos L'Église","pomerol","PO",n("GFA CLOS L EGLISE|GFA"))
ch("Château Feytit-Clinet","pomerol","PO",n("FEYTIT CLINET|GFA"))
ch("Le Pin","pomerol","PO",[],"Not found in the company register; likely held by the Thienpont family privately.")
