# The communes of the Savoie appellations, from the official rules (INAO cahiers des charges of Vin de Savoie,
# Roussette de Savoie and Seyssel; read 30 Dec 2026). DGC = the named crus. Names are today's communes: Francin and
# Les Marches are now Porte-de-Savoie, Saint-Germain-la-Chambotte is part of Entrelacs, Clarafond is Clarafond-Arcine.
SAVOIE73=["Apremont","Arbin","Barby","Billième","Le Bourget-du-Lac","Brison-Saint-Innocent","Challes-les-Eaux","Chanaz","Chignin","Chindrieux","Cruet","Entrelacs","Fréterive","Jongieux","Lucey","Montmélian","Motz","Myans","Porte-de-Savoie","Ruffieux","Saint-Alban-Leysse","Saint-Baldoph","Saint-Jean-de-Chevelu","Saint-Jean-de-la-Porte","Saint-Jeoire-Prieuré","Saint-Pierre-d'Albigny","Serrières-en-Chautagne","Yenne"]
HSAVOIE74=["Ayse","Ballaison","Bassy","Bonneville","Challonges","Chaumont","Chessenaz","Clarafond-Arcine","Desingy","Douvaine","Franclens","Frangy","Loisin","Marignier","Marin","Massongy","Musièges","Publier","Sciez","Seyssel","Thonon-les-Bains","Usinens","Vanzy","Ville-la-Grand"]
AIN01=["Corbonod","Seyssel"]
ISERE38=["Chapareillan"]
ALL=set(SAVOIE73+HSAVOIE74+AIN01+ISERE38)
# key: (name, communes it may come from)
DGC={
 "abymes":("Abymes",["Apremont","Chapareillan","Porte-de-Savoie","Myans"]),
 "apremont":("Apremont",["Apremont","Porte-de-Savoie","Saint-Baldoph"]),
 "arbin":("Arbin",["Arbin","Cruet","Montmélian"]),
 "ayze":("Ayze",["Ayse","Bonneville","Marignier"]),
 "chautagne":("Chautagne",["Chindrieux","Motz","Ruffieux","Serrières-en-Chautagne"]),
 "chignin":("Chignin",["Chignin"]),
 "bergeron":("Chignin-Bergeron",["Chignin","Porte-de-Savoie","Montmélian"]),
 "crepy":("Crépy",["Ballaison","Douvaine","Loisin"]),
 "cruet":("Cruet",["Cruet"]),
 "jongieux":("Jongieux",["Billième","Jongieux","Lucey","Saint-Jean-de-Chevelu","Yenne"]),
 "marignan":("Marignan",["Sciez"]),
 "marin":("Marin",["Marin","Publier"]),
 "montmelian":("Montmélian",["Porte-de-Savoie","Montmélian"]),
 "ripaille":("Ripaille",["Thonon-les-Bains"]),
 "sjp":("Saint-Jean-de-la-Porte",["Saint-Jean-de-la-Porte"]),
 "sjeoire":("Saint-Jeoire-Prieuré",["Saint-Jeoire-Prieuré"]),
 "frangy":("Frangy",["Chaumont","Desingy","Frangy"]),
 "marestel":("Marestel",["Jongieux","Lucey"]),
 "monterminod":("Monterminod",["Saint-Alban-Leysse"]),
 "monthoux":("Monthoux",["Saint-Jean-de-Chevelu"]),
 "seyssel":("Seyssel",["Seyssel","Corbonod"]),
}
