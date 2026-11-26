# Loire atlas: notes and production assumptions, in our own words from general knowledge (not live data).
# YIELD: typical hl/ha actually made (not the legal maximum); bottles = company-held vine ha x yield x 133.
YIELD={"muscadet":50,"savennieres":30,"roche-aux-moines":28,"coulee-de-serrant":25,"layon":28,"quarts-de-chaume":18,"bonnezeaux":20,
       "saumur":48,"saumur-champigny":50,"chinon":50,"bourgueil":50,"st-nicolas":50,"vouvray":45,"montlouis":45,
       "sancerre":58,"pouilly-fume":58,"menetou-salon":55}
YDEF=50
# appellations too large to hatch the private vineyard everywhere: only round the domaines' own plots
BIG={"muscadet","saumur","layon","chinon"}
RGNOTE={
 "nantais":"By the Atlantic, south-east of Nantes: Melon de Bourgogne on granite, gneiss and gabbro, made into Muscadet, often aged on its lees.",
 "anjou":"Dark schist and volcanic rock of the Armorican Massif: dry Chenin at Savennières, sweet Chenin from botrytised grapes along the Layon.",
 "saumur":"White tuffeau limestone, the soft rock the châteaux are built of: Cabernet Franc reds at Champigny, Chenin whites at Brézé.",
 "touraine":"Tuffeau and flint-clay slopes and gravel terraces: Cabernet Franc reds at Chinon and Bourgueil, Chenin at Vouvray and Montlouis.",
 "centre":"Far upstream, near the centre of France: Sauvignon Blanc on Kimmeridgian marl, limestone and flint, with some Pinot Noir.",
}
APNOTE={
 "muscadet":"Melon de Bourgogne between the Sèvre and Maine rivers; the crus communaux (Clisson, Gorges, Le Pallet and others) are aged for longer on the lees.",
 "savennieres":"Dry Chenin Blanc on steep schist and volcanic slopes over the north bank of the Loire.",
 "roche-aux-moines":"A Savennières cru of about 35 ha on the slopes of the Roche aux Moines.",
 "coulee-de-serrant":"About 7 ha in a single valley, owned entirely by the Joly family: an appellation that is one estate.",
 "layon":"Sweet Chenin from grapes shrivelled by noble rot along the River Layon; Chaume is its premier cru.",
 "quarts-de-chaume":"A small grand cru of sweet Chenin on a south-facing bend of the Layon, at Rochefort-sur-Loire.",
 "bonnezeaux":"Sweet Chenin from schist slopes at Thouarcé, on the right bank of the Layon.",
 "saumur":"Reds, whites and sparkling wines on tuffeau; Brézé is its best-known hill for Chenin.",
 "saumur-champigny":"Cabernet Franc on tuffeau in nine communes just south-east of Saumur.",
 "chinon":"Cabernet Franc on the gravel terraces by the Vienne and the tuffeau and flint-clay slopes above.",
 "bourgueil":"Cabernet Franc on the north bank, from the gravel of the plain to the tuffeau slopes.",
 "st-nicolas":"The western end of the Bourgueil slopes, mostly sand and gravel, for lighter Cabernet Franc.",
 "vouvray":"Chenin Blanc from dry to sweet and sparkling, on clay and flint over tuffeau, on the north bank east of Tours.",
 "montlouis":"Chenin Blanc across the river from Vouvray, on the south bank, with sandier soils.",
 "sancerre":"Sauvignon Blanc on Kimmeridgian marl (terres blanches), hard limestone (caillottes) and flint (silex), and some Pinot Noir.",
 "pouilly-fume":"Sauvignon Blanc on the right bank opposite Sancerre, on limestone, marl and flint around Saint-Andelain.",
 "menetou-salon":"Sauvignon Blanc and Pinot Noir on Kimmeridgian limestone south-west of Sancerre.",
}
SOILN={
 "Nicolas Joly · Coulée de Serrant":"A steep valley of schist and volcanic rock above the Loire, farmed biodynamically since the 1980s.",
 "Clos Rougeard":"Old Cabernet Franc on tuffeau and clay at Chacé; Le Bourg is the oldest-vine parcel.",
 "Domaine Huet":"Three vineyards on the Première Côte of Vouvray: Le Haut-Lieu (clay), Le Mont (stony clay and flint) and the Clos du Bourg (shallow soil over limestone).",
 "Domaine Didier Dagueneau":"The Silex cuvée comes from flint-rich clay around Saint-Andelain.",
 "Domaine François Cotat":"Steep Kimmeridgian marl at Chavignol, on the Monts Damnés and La Grande Côte.",
 "Domaine Pascal Cotat":"Steep Kimmeridgian marl at Chavignol, on La Grande Côte and the Monts Damnés.",
 "Domaine Guiberteau":"The hill of Brézé: Chenin on tuffeau, once among the most prized whites of France.",
 "Domaine Charles Joguet":"The Clos de la Dioterie is old Cabernet Franc on clay over limestone at Sazilly.",
}
# v37: the well-known wines of domaines with vines in more than one appellation, by appellation key
# (our summary from general trade knowledge; not every cuvée). The producer card lists them, the
# appellation it was opened from first; an appellation with vines but no wine here says so.
# TOP[name] = [(appellation key, wine), ...]
TOP={
"Thibaud Boudignon":[("savennieres","Clos de la Hutte"),("savennieres","Savennières")],
"Domaine des Baumard":[("quarts-de-chaume","Quarts de Chaume"),("savennieres","Clos du Papillon"),("savennieres","Trié Spécial"),("layon","Clos de Sainte Catherine")],
"Domaine Patrick Baudouin":[("quarts-de-chaume","Quarts de Chaume"),("layon","Après Minuit")],
"Domaine Belargus":[("quarts-de-chaume","Quarts de Chaume"),("quarts-de-chaume","Ronceray")],
"Château de Fesles":[("bonnezeaux","Bonnezeaux")],
"Domaine des Petits Quarts":[("bonnezeaux","Bonnezeaux Le Malabé")],
"Domaine Ogereau":[("layon","Coteaux du Layon Saint-Lambert")],
"Château Soucherie":[("layon","Coteaux du Layon Chaume")],
"Clos Rougeard":[("saumur-champigny","Le Bourg"),("saumur-champigny","Les Poyeux"),("saumur-champigny","Le Clos"),("saumur","Brézé (white)")],
"Domaine Filliatreau":[("saumur-champigny","Vieilles Vignes"),("saumur-champigny","La Grande Vignolle")],
"Arnaud Lambert (Château de Brézé, Domaine de Saint-Just)":[("saumur","Clos du Midi")],
"Henri Bourgeois":[("sancerre","La Côte des Monts Damnés"),("sancerre","Étienne Henri"),("pouilly-fume","En Travertin")],
"Pascal Jolivet":[("sancerre","Les Caillottes"),("sancerre","Le Chêne Marchand"),("pouilly-fume","Pouilly-Fumé")],
"Domaine Didier Dagueneau":[("pouilly-fume","Silex"),("pouilly-fume","Pur Sang"),("pouilly-fume","Buisson Renard"),("sancerre","Le Mont Damné")],
}
