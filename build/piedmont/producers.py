# Producers of the Piedmont atlas (v1, 2026-11-26).
#
# Italy has no public register of who owns which vineyard (France's DGFiP "personnes morales" file has no
# Italian equivalent), so producers are NOT drawn plot by plot. Instead each producer is tied to the crus
# (MGA, menzioni geografiche aggiuntive) it bottles under its own label: that is public, on the labels.
#   crus: list of (cru name as on the label, village key). The village key is the MGA village (comune) the
#         cru lies in; a cru that spans two villages is given the one where most of it lies.
#   app:  the producer's home appellation area (the village of its flagship cru, or its region).
#   town: the commune where the winery is (for its marker on the map).
#   kind: "L" legend / benchmark name, "T" top estate, "S" rising star, "H" large house, "C" co-operative,
#         "V" good value.
#   pha:  published estate size in ha, where known (rough), for the bottles-a-year estimate.
# Cru lists are the main bottlings from general trade knowledge (labels, producer sites); they are not a
# full record of each estate's holdings, and some estates own vines they blend or declassify.
REGIONS=[("barolo","Barolo"),("barbaresco","Barbaresco"),("roero","Roero"),("dogliani","Dogliani"),("nizza","Nizza & Asti")]
# Appellation areas. Barolo and Barbaresco are drawn by village: the village names are themselves official
# MGAs ("Barolo del Comune di ..."), the level-one subzones of the DOCG.
#   key, name, region, communes (Overture/OSM commune names), how ("w" whole commune, "p" part of it, edge
#   approximate, see process.py)
APPS=[
 ("b-lamorra","La Morra","barolo",["La Morra"],"w"),
 ("b-barolo","Barolo (village)","barolo",["Barolo"],"w"),
 ("b-castiglione","Castiglione Falletto","barolo",["Castiglione Falletto"],"w"),
 ("b-serralunga","Serralunga d'Alba","barolo",["Serralunga d'Alba"],"w"),
 ("b-monforte","Monforte d'Alba","barolo",["Monforte d'Alba"],"w"),
 ("b-verduno","Verduno","barolo",["Verduno"],"w"),
 ("b-novello","Novello","barolo",["Novello"],"p"),
 ("b-grinzane","Grinzane Cavour","barolo",["Grinzane Cavour"],"p"),
 ("b-diano","Diano d'Alba","barolo",["Diano d'Alba"],"p"),
 ("b-roddi","Roddi","barolo",["Roddi"],"p"),
 ("bb-barbaresco","Barbaresco (village)","barbaresco",["Barbaresco"],"w"),
 ("bb-neive","Neive","barbaresco",["Neive"],"w"),
 ("bb-treiso","Treiso","barbaresco",["Treiso"],"w"),
 ("bb-sanrocco","San Rocco Seno d'Elvio","barbaresco",["Alba"],"p"),
 ("roero","Roero","roero",["Baldissero d'Alba","Canale","Castagnito","Castellinaldo d'Alba","Corneliano d'Alba","Govone","Guarene","Montà","Montaldo Roero","Monteu Roero","Monticello d'Alba","Piobesi d'Alba","Pocapaglia","Priocca","Santa Vittoria d'Alba","Santo Stefano Roero","Sommariva Perno","Vezza d'Alba"],"w"),
 ("dogliani","Dogliani","dogliani",["Dogliani","Farigliano","Clavesana","Belvedere Langhe","Somano","Cigliè","Rocca Cigliè","Bastia Mondovì","Monchiero","Bonvicino"],"w"),
 ("nizza","Nizza","nizza",["Agliano Terme","Belveglio","Bruno","Calamandrana","Castel Boglione","Castelnuovo Belbo","Castelnuovo Calcea","Castel Rocchero","Cortiglione","Incisa Scapaccino","Moasca","Mombaruzzo","Mombercelli","Nizza Monferrato","Rocchetta Palafea","San Marzano Oliveto","Vaglio Serra","Vinchio"],"w"),
]
# The main crus of each village, as listed in the village pane (well-known ones, not the full official list:
# Barolo has 170 crus plus the 11 villages, Barbaresco 66).
CRUS={
 "b-lamorra":["Brunate","Cerequio","Rocche dell'Annunziata","Arborina","Fossati","La Serra","Conca","Gattera","Giachini","Bricco San Biagio","Case Nere","Berri","Roggeri","Torriglione","Serradenari","Bricco Luciani","Capalot","Sarmassa (part)"],
 "b-barolo":["Cannubi","Cannubi Boschis","Sarmassa","Brunate (part)","Cerequio (part)","Bricco delle Viole","Coste di Rose","Ravera (part)","Liste","Terlo","Castellero","Rué","San Lorenzo","Paiagallo","Fossati (part)","Vignane","Via Nuova","Zonchetta"],
 "b-castiglione":["Monprivato","Rocche di Castiglione","Villero","Bricco Boschis","Fiasco","Scarrone","Bricco Rocche","Vignolo","Pira","Mariondino","Solanotto","Codana","Parussi (part)","Montanello","Brea (part)"],
 "b-serralunga":["Vignarionda","Falletto","Francia","Lazzarito","Prapò","Cerretta","Gabutti","Parafada","Margheria","Marenca","Ornato","Baudana","Sorano","Serra","Badarina","Arione","Collaretto","Fontanafredda","Meriame","Boscareto","Brea","Damiano","San Rocco","Teodoro","Parussi (part)"],
 "b-monforte":["Bussia","Ginestra","Mosconi","Le Coste di Monforte","Castelletto","Perno","Gramolere","Santo Stefano di Perno","Bricco San Pietro","Ravera di Monforte","Mosconi","Rocchettevino","Visette (in Bussia)"],
 "b-verduno":["Monvigliero","Massara","Neirane","Pisapola","Rocche dell'Olmo","Breri","Riva Rocca","San Lorenzo di Verduno","Campasso"],
 "b-novello":["Ravera","Bergera-Pezzole","Panerole","Sottocastello di Novello","Cerviano-Merli"],
 "b-grinzane":["Canova","Castello","Garretti","Raviole"],
 "b-diano":["Sorano","Gallaretto","La Vigna","Calleri"],
 "b-roddi":["Bricco Ambrogio"],
 "bb-barbaresco":["Asili","Rabajà","Martinenga","Montestefano","Ovello","Pajè","Pora","Rio Sordo","Montefico","Muncagota","Roncaglie","Secondine","Faset","Roccalini","Cars","Ronchi","Trifolera"],
 "bb-neive":["Gallina","Starderi","Santo Stefano","Albesani","Serraboella","Basarin","Cottà","Currà","Bricco di Neive","Marcorino","Balluri","San Cristoforo"],
 "bb-treiso":["Pajoré","Bernadot","Marcarini","Rombone","Valeirano","Casot","Ausario","Garassino","Giacone","Nervo","Rizzi","Bricco di Treiso"],
 "bb-sanrocco":["Montersino","Rocche Massalupo","Meruzzano","Rongallo"],
 "roero":["Ròche d'Ampsèj (estate cru, Canale)","Sru (Monteu Roero)","Valmaggiore (Vezza d'Alba)","Renesio (Canale)","Mompissano (Canale)","Trinità (Canale)"],
 "dogliani":["San Luigi","Bricco Botti","Siri d'Jermu","Pianezzo","San Fereolo"],
 "nizza":["La Court (Castelnuovo Calcea)","Bricco Cremosina","Vigne Bricco Sereno"],
}
C=[]
def d(name,app,kind,crus,note="",town="",aka=(),lab=None,pha=None):
    C.append(dict(name=name,app=app,kind=kind,crus=[list(x) for x in crus],note=note,town=town,aka=list(aka),lab=lab,pha=pha))
L,M,B,CF,S,V,N,G,D,R="b-lamorra","b-monforte","b-barolo","b-castiglione","b-serralunga","b-verduno","b-novello","b-grinzane","b-diano","b-roddi"
BB,NE,TR,SR="bb-barbaresco","bb-neive","bb-treiso","bb-sanrocco"
# ---------------- Barolo
d("Giacomo Conterno",S,"L",[("Monfortino (from Francia)",S),("Francia",S),("Cerretta",S),("Arione",S)],
  "Roberto Conterno's estate. Monfortino, the Riserva, comes from the Cascina Francia vineyard in Serralunga, bought in 1974; Cerretta and Arione were added in 2008 and 2015.",town="Monforte d'Alba",aka=["Conterno Monfortino"],lab="G. Conterno",pha=25)
d("Bartolo Mascarello",B,"L",[("Cannubi",B),("San Lorenzo",B),("Rué",B),("Rocche dell'Annunziata",L)],
  "Maria Teresa Mascarello keeps her father's way: one Barolo blended from four crus, aged in large old casks.",town="Barolo",lab="B. Mascarello",pha=5)
d("Giuseppe Mascarello e Figlio",CF,"L",[("Monprivato",CF),("Villero",CF),("Santo Stefano di Perno",M),("Bricco",CF)],
  "Mauro Mascarello and his son Giuseppe. The family owns most of Monprivato; the cellars are at Monchiero, by the Tanaro.",town="Monchiero",aka=["Mauro Mascarello"],lab="G. Mascarello",pha=13)
d("Giuseppe Rinaldi",B,"L",[("Brunate",L),("Tre Tine (Cannubi San Lorenzo, Ravera, Le Coste)",B),("Bussia",M)],
  "Run by Marta and Carlotta Rinaldi since their father Beppe's death in 2024.",town="Barolo",lab="G. Rinaldi",pha=6.5)
d("Roberto Voerzio",L,"L",[("Brunate",L),("Cerequio",L),("Rocche dell'Annunziata (Torriglione)",L),("La Serra",L),("Sarmassa",B),("Fossati",L),("Ravera",N)],
  "Very low yields and many single-cru bottlings, some in magnum only.",town="La Morra",lab="R. Voerzio",pha=22)
d("Bruno Giacosa",S,"L",[("Falletto",S),("Rocche del Falletto",S),("Asili",BB),("Rabajà",BB)],
  "Founded by Bruno Giacosa (died 2018), now run by his daughter Bruna. The winery is at Neive; the estate's own vines are Falletto in Serralunga and Asili and Rabajà in Barbaresco.",town="Neive",aka=["Falletto di Bruno Giacosa"],lab="B. Giacosa",pha=20)
d("Vietti",CF,"T",[("Rocche di Castiglione",CF),("Villero",CF),("Brunate",L),("Lazzarito",S),("Ravera",N),("Monvigliero",V),("Cerequio",L),("Castiglione (blend)",CF)],
  "A historic Castiglione Falletto house, owned since 2016 by the Krause family; Luca Currado was winemaker until 2023.",town="Castiglione Falletto",pha=70)
d("Elio Altare",L,"T",[("Arborina",L),("Cerretta",S),("Unoperuno (Arborina)",L)],
  "One of the 'Barolo Boys' who brought short maceration and small barrels in the 1980s; now run by his daughter Silvia.",town="La Morra",lab="E. Altare",pha=10)
d("Paolo Scavino",CF,"T",[("Bric del Fiasc (Fiasco)",CF),("Rocche dell'Annunziata",L),("Cannubi",B),("Monvigliero",V),("Ravera",N),("Prapò",S),("Bricco Ambrogio",R)],
  "Enrico Scavino's daughters Enrica and Elisa now run it; 'Bric del Fiasc' is its signature.",town="Castiglione Falletto",lab="P. Scavino",pha=30)
d("Poderi Aldo Conterno",M,"L",[("Granbussia (Romirasco, Cicala, Colonnello)",M),("Romirasco",M),("Cicala",M),("Colonnello",M)],
  "Founded by Aldo Conterno in 1969 after leaving his family's estate (Giacomo Conterno); all in the Bussia cru of Monforte.",town="Monforte d'Alba",aka=["Aldo Conterno"],lab="A. Conterno",pha=25)
d("G.D. Vajra",B,"T",[("Bricco delle Viole",B),("Ravera",N),("Coste di Rose",B),("Albe (blend)",B)],
  "Aldo Vaira's family estate in Vergne, the highest part of Barolo; also Luigi Baudana in Serralunga.",town="Barolo",aka=["Vajra"],lab="Vajra",pha=60)
d("Comm. G.B. Burlotto",V,"T",[("Monvigliero",V),("Cannubi",B),("Acclivi (blend)",V)],
  "Fabio Alessandria's Verduno estate. The Monvigliero is made with whole bunches, crushed by foot.",town="Verduno",aka=["G.B. Burlotto","Burlotto"],lab="Burlotto",pha=15)
d("Cavallotto",CF,"T",[("Bricco Boschis",CF),("Vignolo",CF),("San Giuseppe (in Bricco Boschis)",CF)],
  "The Cavallotto family has farmed the Bricco Boschis hill in Castiglione since 1928; one of the first organic estates in Barolo.",town="Castiglione Falletto",aka=["Tenuta Bricco Boschis"],lab="Cavallotto",pha=25)
d("Brovia",CF,"T",[("Rocche di Castiglione",CF),("Villero",CF),("Garblèt Sué (Fiasco)",CF),("Brea Vigna Ca' Mia",S)],
  "Family estate since 1863, run by Elena and Cristina Brovia and Alex Sánchez.",town="Castiglione Falletto",lab="Brovia",pha=19)
d("Luciano Sandrone",B,"T",[("Aleste (Cannubi Boschis)",B),("Le Vigne (blend)",B)],
  "Started in 1978 by Luciano Sandrone; 'Aleste' was called Cannubi Boschis until 2013.",town="Barolo",lab="Sandrone",pha=27)
d("Giacomo Fenocchio",M,"T",[("Bussia",M),("Villero",CF),("Cannubi",B),("Castellero",B)],
  "Claudio Fenocchio's traditional estate in Bussia, aged in large casks.",town="Monforte d'Alba",lab="G. Fenocchio",pha=17)
d("Elvio Cogno",N,"T",[("Ravera",N),("Bricco Pernice (Ravera)",N),("Cascina Nuova",N)],
  "Valter Fissore and Nadia Cogno's estate on the Ravera hill at Novello.",town="Novello",lab="E. Cogno",pha=16)
d("Massolino",S,"T",[("Vigna Rionda",S),("Parafada",S),("Margheria",S),("Parussi",CF)],
  "Serralunga family estate founded in 1896; its Vigna Rionda Riserva is the benchmark for the cru.",town="Serralunga d'Alba",aka=["Massolino Vigna Rionda"],lab="Massolino",pha=50)
d("Ettore Germano",S,"T",[("Cerretta",S),("Prapò",S),("Lazzarito",S),("Vignarionda",S)],
  "Sergio Germano's Serralunga estate; also known for Alta Langa sparkling wine and Riesling.",town="Serralunga d'Alba",lab="E. Germano",pha=20)
d("Giovanni Rosso",S,"T",[("Vigna Rionda Ester Canale Rosso",S),("Serra",S),("Cerretta",S)],
  "Davide Rosso's estate. Its Vignarionda vines came from the old Tommaso Canale estate.",town="Serralunga d'Alba",lab="G. Rosso",pha=17)
d("Cappellano",S,"T",[("Pie Rupestris (Gabutti)",S),("Pie Franco (Gabutti, own-rooted)",S)],
  "Augusto Cappellano's tiny traditional estate; famous for its ungrafted Nebbiolo, and for refusing critics' scores.",town="Serralunga d'Alba",lab="Cappellano",pha=5)
d("Oddero",L,"T",[("Brunate",L),("Rocche di Castiglione",CF),("Villero",CF),("Vignarionda",S),("Bussia Vigna Mondoca",M)],
  "One of the oldest family estates in La Morra (1878), run by Mariacristina Oddero.",town="La Morra",lab="Oddero",pha=35)
d("Renato Ratti",L,"T",[("Rocche dell'Annunziata",L),("Conca",L),("Marcenasco (blend)",L)],
  "Renato Ratti drew the first map of Barolo's crus in the 1970s; the abbey cellars are at Annunziata.",town="La Morra",lab="R. Ratti",pha=35)
d("Domenico Clerico",M,"T",[("Ciabot Mentin (Ginestra)",M),("Pajana (Ginestra)",M),("Aeroplanservaj (Baudana)",S)],
  "A leading modernist of the 1980s; Domenico died in 2017 and his wife Giuliana carries on.",town="Monforte d'Alba",lab="D. Clerico",pha=21)
d("Elio Grasso",M,"T",[("Ginestra Casa Maté",M),("Gavarini Chiniera",M),("Rüncot (Gavarini)",M)],
  "Elio and Gianluca Grasso's estate at the Ginestra and Gavarini crus of Monforte.",town="Monforte d'Alba",lab="E. Grasso",pha=18)
d("Conterno Fantino",M,"T",[("Sorì Ginestra",M),("Vigna del Gris (Ginestra)",M),("Mosconi",M),("Castelletto",M)],
  "Founded in 1982 by Guido Fantino and Claudio Conterno at the top of the Ginestra hill.",town="Monforte d'Alba",lab="Conterno Fantino",pha=27)
d("Ceretto",S,"H",[("Bricco Rocche",CF),("Brunate",L),("Prapò",S),("Cannubi San Lorenzo",B),("Bernardot",TR),("Asili (Bricco Asili)",BB)],
  "The Ceretto family's house in Alba, now organic, with the Bricco Rocche cellar at Castiglione and Bricco Asili in Barbaresco.",town="Alba",lab="Ceretto",pha=160)
d("Pio Cesare",S,"H",[("Ornato",S),("Pio (classic blend)",S),("Il Bricco",TR)],
  "Alba house founded in 1881; its classic Barolo is a blend from several villages.",town="Alba",lab="Pio Cesare",pha=75)
d("Marchesi di Barolo",B,"H",[("Cannubi",B),("Sarmassa",B),("Coste di Rose",B)],
  "Large house opposite the castle of Barolo, heir to the Falletti cellars where Barolo was first made dry.",town="Barolo",lab="Marchesi di Barolo",pha=200)
d("Giacomo Borgogno e Figli",B,"T",[("Cannubi",B),("Fossati",B),("Liste",B),("Riserva (blend)",B)],
  "Historic house of 1761, owned by the Farinetti family since 2008.",town="Barolo",aka=["Borgogno"],lab="Borgogno",pha=31)
d("E. Pira e Figli (Chiara Boschis)",B,"T",[("Cannubi",B),("Mosconi",M),("Via Nuova",B)],
  "Chiara Boschis, one of the first women to run a Barolo estate (1990), farms organically.",town="Barolo",aka=["Chiara Boschis","E. Pira"],lab="E. Pira",pha=8)
d("Fontanafredda",S,"H",[("Vigna La Rosa (Fontanafredda)",S),("Proprietà in Fontanafredda",S),("Serralunga d'Alba",S)],
  "The estate of the first King of Italy's son, now owned by Oscar Farinetti; one of the largest Barolo producers.",town="Serralunga d'Alba",lab="Fontanafredda",pha=120)
d("Luigi Pira",S,"S",[("Vignarionda",S),("Margheria",S),("Marenca",S)],
  "Giampaolo Pira's small Serralunga estate.",town="Serralunga d'Alba",lab="L. Pira",pha=12)
d("Schiavenza",S,"V",[("Prapò",S),("Broglio",S),("Cerretta",S)],
  "Family estate and trattoria at Serralunga; traditional Barolos at fair prices.",town="Serralunga d'Alba",lab="Schiavenza",pha=9)
d("Fratelli Alessandria",V,"S",[("Monvigliero",V),("Gramolere",M),("San Lorenzo di Verduno",V)],
  "Vittore Alessandria's Verduno estate, known for Monvigliero and Verduno Pelaverga.",town="Verduno",lab="F.lli Alessandria",pha=14)
d("Giovanni Canonica",B,"S",[("Paiagallo",B),("Grinzane (Castello)",G)],
  "Giovanni Canonica's tiny estate in the village of Barolo; a cult name for traditional Barolo.",town="Barolo",lab="Canonica",pha=3)
d("Trediberri",L,"S",[("Rocche dell'Annunziata",L),("Berri",L)],
  "Nicola Oberto's young estate (2007) in the Berri hamlet of La Morra.",town="La Morra",lab="Trediberri",pha=12)
d("Mauro Veglio",L,"V",[("Arborina",L),("Gattera",L),("Rocche dell'Annunziata",L),("Castelletto",M)],
  "Family estate at Cascina Nuova, La Morra.",town="La Morra",lab="M. Veglio",pha=15)
d("Francesco Rinaldi e Figli",B,"V",[("Cannubi",B),("Brunate",L)],
  "Traditional estate run by Paola and Piera Rinaldi, cousins of Giuseppe Rinaldi.",town="Barolo",lab="F. Rinaldi",pha=10)
d("Rocche dei Manzoni",M,"T",[("Big 'd Big (Perno)",M),("Vigna Cappella di Santo Stefano",M),("Vigna d'la Roul",M)],
  "Large Monforte estate with a brick cellar; known also for Metodo Classico sparkling wine.",town="Monforte d'Alba",lab="Rocche dei Manzoni",pha=50)
d("Paolo Conterno",M,"S",[("Ginestra",M),("Riva del Bric (Ginestra)",M)],
  "Giorgio Conterno's family estate on the Ginestra hill since 1886.",town="Monforte d'Alba",lab="P. Conterno",pha=16)
d("Castello di Verduno",V,"V",[("Monvigliero",V),("Massara",V)],
  "Mario Andrion and Gabriella Burlotto's estate in Verduno castle.",town="Verduno",lab="Castello di Verduno",pha=11)
# ---------------- Barbaresco
d("Gaja",BB,"L",[("Sorì San Lorenzo (Secondine)",BB),("Sorì Tildin (Roncaglie)",BB),("Costa Russi (Roncaglie)",BB),("Barbaresco (blend)",BB),("Sperss (Marenca)",S),("Conteisa (Cerequio)",L)],
  "Angelo Gaja's family estate. Its single-vineyard wines left the Barbaresco and Barolo DOCGs in 1996 and returned from the 2013 vintage.",town="Barbaresco",lab="Gaja",pha=100)
d("Produttori del Barbaresco",BB,"C",[("Asili",BB),("Rabajà",BB),("Montestefano",BB),("Ovello",BB),("Pora",BB),("Rio Sordo",BB),("Montefico",BB),("Muncagota",BB),("Pajè",BB)],
  "The village co-operative (1958): about 50 members, nine cru Riservas in good years.",town="Barbaresco",aka=["Produttori"],lab="Produttori",pha=100)
d("Roagna",BB,"L",[("Pajè",BB),("Asili",BB),("Montefico",BB),("Crichët Pajè",BB),("Pira (Barolo)",CF)],
  "Luca Roagna's estate: very long macerations and old vines; Barolo from Pira in Castiglione Falletto.",town="Barbaresco",lab="Roagna",pha=15)
d("Bruno Rocca",BB,"T",[("Rabajà",BB),("Maria Adelaide (Rabajà)",BB),("Currà",NE)],
  "Francesco and Luisa Rocca's family estate on the Rabajà hill.",town="Barbaresco",lab="Bruno Rocca",pha=15)
d("Albino Rocca",BB,"T",[("Ronchi",BB),("Ovello Vigna Loreto",BB),("Montersino",SR)],
  "Family estate run by Daniela, Monica and Paola Rocca.",town="Barbaresco",lab="Albino Rocca",pha=21)
d("Marchesi di Grésy",BB,"T",[("Martinenga",BB),("Gaiun (Martinenga)",BB),("Camp Gros (Martinenga)",BB)],
  "The di Grésy family owns the Martinenga cru outright, between Asili and Rabajà.",town="Barbaresco",lab="Marchesi di Grésy",pha=38)
d("Ca' del Baio",TR,"V",[("Asili",BB),("Pora",BB),("Vallegrande",TR),("Marcarini",TR)],
  "The Grasso family's Treiso estate; very good value Barbaresco.",town="Treiso",lab="Ca' del Baio",pha=28)
d("Sottimano",NE,"T",[("Currà",NE),("Cottà",NE),("Fausoni",NE),("Pajoré",TR),("Basarin",NE)],
  "Andrea Sottimano's Neive estate.",town="Neive",lab="Sottimano",pha=18)
d("Castello di Neive",NE,"V",[("Santo Stefano",NE),("Gallina",NE)],
  "The Stupino family own the castle of Neive and most of the Santo Stefano cru.",town="Neive",lab="Castello di Neive",pha=60)
d("La Spinetta",NE,"T",[("Gallina",NE),("Starderi",NE),("Bordini",NE),("Campè (Barolo, Grinzane)",G)],
  "Giorgio Rivetti's modern estate; its labels carry Dürer's rhinoceros.",town="Castagnole delle Lanze",lab="La Spinetta",pha=100)
d("Cascina delle Rose",BB,"S",[("Rio Sordo",BB),("Tre Stelle",BB)],
  "Giovanna Rizzolio's small estate in the Rio Sordo valley.",town="Barbaresco",lab="Cascina delle Rose",pha=5)
d("Fiorenzo Nada",TR,"T",[("Rombone",TR),("Manzola",TR)],
  "Bruno Nada's family estate at Treiso.",town="Treiso",lab="F. Nada",pha=10)
d("Rizzi",TR,"V",[("Pajoré",TR),("Nervo",TR),("Rizzi",TR)],
  "The Dellapiana family's estate at the Rizzi cru of Treiso.",town="Treiso",lab="Rizzi",pha=35)
d("Cigliuti",NE,"V",[("Serraboella",NE),("Vie Erte (Serraboella)",NE)],
  "Small family estate on the Serraboella hill at Neive.",town="Neive",lab="Cigliuti",pha=7)
d("Giuseppe Cortese",BB,"V",[("Rabajà",BB)],
  "Pier Carlo Cortese's traditional estate in the middle of Rabajà.",town="Barbaresco",lab="G. Cortese",pha=8)
# ---------------- Roero
d("Matteo Correggia","roero","T",[("Ròche d'Ampsèj",'roero')],
  "Ornella Correggia carries on the estate of her husband Matteo (died 2001), who showed what Roero Nebbiolo could be.",town="Canale",lab="Correggia",pha=20)
d("Malvirà",'roero',"T",[("Renesio",'roero'),("Mombeltramo",'roero'),("Trinità",'roero')],
  "The Damonte brothers' Canale estate, known for Arneis and Roero Riserva.",town="Canale",lab="Malvirà",pha=42)
d("Cascina Ca' Rossa",'roero',"S",[("Mompissano",'roero'),("Audinaggio",'roero')],
  "Angelo Ferrio's estate at Canale; steep sandy slopes.",town="Canale",lab="Ca' Rossa",pha=15)
d("Giovanni Almondo",'roero',"V",[("Bricco delle Ciliegie (Arneis)",'roero'),("Bric Valdiana",'roero')],
  "Domenico Almondo's Montà estate, a reference for Roero Arneis.",town="Montà",lab="Almondo",pha=20)
# ---------------- Dogliani
d("San Fereolo",'dogliani',"T",[("San Fereolo",'dogliani'),("Austri",'dogliani')],
  "Nicoletta Bocca's biodynamic estate; long-aged Dolcetto that ages like Nebbiolo.",town="Dogliani",lab="San Fereolo",pha=12)
d("Pecchenino",'dogliani',"T",[("Sirì d'Jermu",'dogliani'),("Bricco Botti",'dogliani')],
  "Orlando and Attilio Pecchenino's estate; also Barolo from Monforte.",town="Dogliani",lab="Pecchenino",pha=30)
d("Anna Maria Abbona",'dogliani',"V",[("San Bernardo",'dogliani'),("Superiore (blend)",'dogliani')],
  "Family estate at Moncucco, Farigliano, with old Dolcetto vines.",town="Farigliano",lab="A.M. Abbona",pha=20)
d("Poderi Luigi Einaudi",'dogliani',"T",[("Vigna Tecc",'dogliani'),("Cannubi (Barolo)",B),("Terlo (Barolo)",B),("Bussia (Barolo)",M)],
  "Founded in 1897 by Luigi Einaudi, later President of Italy; Dogliani plus Barolo from Cannubi and Terlo.",town="Dogliani",aka=["Einaudi"],lab="Einaudi",pha=52)
d("Chionetti",'dogliani',"S",[("San Luigi",'dogliani'),("Briccolero",'dogliani')],
  "Quinto Chionetti's estate (he died in 2014 at 89), now run by his grandson Nicola.",town="Dogliani",lab="Chionetti",pha=15)
# ---------------- Nizza & Asti
d("Braida (Giacomo Bologna)",'nizza',"T",[("Bricco dell'Uccellone",'nizza'),("Bricco della Bigotta",'nizza'),("Ai Suma",'nizza')],
  "Giacomo Bologna showed with Bricco dell'Uccellone (1982) that Barbera could be a great wine. Its vineyards are at Rocchetta Tanaro, just outside the Nizza zone; the wines are Barbera d'Asti.",town="Rocchetta Tanaro",aka=["Braida","Giacomo Bologna"],lab="Braida",pha=55)
d("Michele Chiarlo",'nizza',"H",[("La Court",'nizza'),("Cipressi",'nizza'),("Cerequio (Barolo)",L),("Cannubi (Barolo)",B)],
  "Large house at Calamandrana with the La Court estate in Nizza, and Barolo crus.",town="Calamandrana",lab="Chiarlo",pha=110)
d("Tenuta Olim Bauda",'nizza',"S",[("Nizza",'nizza'),("Bricco Cremosina",'nizza')],
  "The Bertolino family's estate at Incisa Scapaccino.",town="Incisa Scapaccino",lab="Olim Bauda",pha=30)
d("Scarpa",'nizza',"T",[("La Bogliona",'nizza'),("Nizza",'nizza')],
  "Historic Nizza Monferrato house, known for long-aged Barbera and Barolo from Monforte.",town="Nizza Monferrato",lab="Scarpa",pha=50)
