/* v37 wines and main grapes per appellation, for build/appinfo.js. Written for this atlas from general
   knowledge of the appellation rules: main grapes only, not every permitted variety.
   st: styles made, main one first (r red, w white, p rosé). gr: [grape, the wine it goes into here]. */
window.APPINFO=(function(){
  const R=(...g)=>g.map(x=>[x,"r"]), W=(...g)=>g.map(x=>[x,"w"]);
  const LEFT=R("Cabernet Sauvignon","Merlot","Cabernet Franc","Petit Verdot");
  const SWEET=W("Sémillon","Sauvignon Blanc","Muscadelle");
  const JURA=R("Poulsard","Trousseau","Pinot Noir").concat(W("Chardonnay","Savagnin"));
  return {
  bordeaux:{
    "st-estephe":{st:"r",gr:LEFT,note:"Red only. Cabernet Sauvignon leads, with more Merlot than further south on the heavier soils."},
    "pauillac":{st:"r",gr:LEFT,note:"Red only, Cabernet Sauvignon-led blends."},
    "st-julien":{st:"r",gr:LEFT,note:"Red only, Cabernet Sauvignon-led blends."},
    "margaux":{st:"r",gr:LEFT,note:"Red only. Whites made here (such as Pavillon Blanc) are sold as Bordeaux Blanc."},
    "listrac":{st:"r",gr:R("Merlot","Cabernet Sauvignon","Cabernet Franc","Petit Verdot"),note:"Red only; Merlot does well on its clay and limestone."},
    "moulis":{st:"r",gr:LEFT,note:"Red only."},
    "haut-medoc":{st:"r",gr:LEFT,note:"Red only."},
    "pessac-leognan":{st:"rw",gr:R("Cabernet Sauvignon","Merlot","Cabernet Franc").concat(W("Sauvignon Blanc","Sémillon")),note:"Red and dry white."},
    "graves":{st:"rw",gr:R("Merlot","Cabernet Sauvignon").concat(W("Sémillon","Sauvignon Blanc")),note:"Red and dry white; the sweet whites of the area are Graves Supérieures, Sauternes and Barsac."},
    "sauternes":{st:"w",gr:SWEET,note:"Sweet white only, from grapes shrivelled by noble rot. The châteaux' dry whites are sold as Bordeaux Blanc."},
    "barsac":{st:"w",gr:SWEET,note:"Sweet white only; Barsac may also be labelled Sauternes."},
    "st-emilion":{st:"r",gr:R("Merlot","Cabernet Franc","Cabernet Sauvignon"),note:"Red only, Merlot-led with Cabernet Franc."},
    "pomerol":{st:"r",gr:R("Merlot","Cabernet Franc","Cabernet Sauvignon"),note:"Red only, mostly Merlot."},
  },
  loire:{
    "muscadet":{st:"w",gr:W("Melon de Bourgogne"),note:"Dry white only, often aged on its lees (sur lie)."},
    "savennieres":{st:"w",gr:W("Chenin Blanc"),note:"White only, mostly dry."},
    "roche-aux-moines":{st:"w",gr:W("Chenin Blanc"),note:"White only, dry to off-dry."},
    "coulee-de-serrant":{st:"w",gr:W("Chenin Blanc"),note:"White only; one estate's vineyard (Nicolas Joly)."},
    "layon":{st:"w",gr:W("Chenin Blanc"),note:"Sweet white only."},
    "quarts-de-chaume":{st:"w",gr:W("Chenin Blanc"),note:"Sweet white only (grand cru)."},
    "bonnezeaux":{st:"w",gr:W("Chenin Blanc"),note:"Sweet white only."},
    "saumur":{st:"rwp",gr:R("Cabernet Franc","Cabernet Sauvignon").concat(W("Chenin Blanc","Chardonnay")),note:"Red, white and rosé, and a great deal of sparkling Saumur."},
    "saumur-champigny":{st:"r",gr:R("Cabernet Franc","Cabernet Sauvignon","Pineau d'Aunis"),note:"Red only, almost all Cabernet Franc."},
    "chinon":{st:"rpw",gr:R("Cabernet Franc").concat(W("Chenin Blanc")),note:"Mostly red; some rosé and a little white Chenin."},
    "bourgueil":{st:"rp",gr:R("Cabernet Franc","Cabernet Sauvignon"),note:"Mostly red, some rosé."},
    "st-nicolas":{st:"rp",gr:R("Cabernet Franc"),note:"Mostly red, some rosé."},
    "vouvray":{st:"w",gr:W("Chenin Blanc"),note:"White only: dry, off-dry, sweet and sparkling."},
    "montlouis":{st:"w",gr:W("Chenin Blanc"),note:"White only: dry, off-dry, sweet and sparkling."},
    "sancerre":{st:"wrp",gr:W("Sauvignon Blanc").concat(R("Pinot Noir")),note:"Mostly white; red and rosé from Pinot Noir."},
    "pouilly-fume":{st:"w",gr:W("Sauvignon Blanc"),note:"White only."},
    "menetou-salon":{st:"wrp",gr:W("Sauvignon Blanc").concat(R("Pinot Noir")),note:"Mostly white; red and rosé from Pinot Noir."},
  },
  jura:{
    "pupillin":{st:"rw",gr:JURA,note:"Red and white, with vin jaune and vin de paille. Pupillin is best known for Poulsard."},
    "arbois":{st:"rw",gr:JURA,note:"Red and white, with vin jaune and vin de paille."},
    "chalon":{st:"w",gr:W("Savagnin"),note:"Vin jaune only: Savagnin aged at least six years under a film of yeast."},
    "etoile":{st:"w",gr:W("Chardonnay","Savagnin"),note:"White only, with vin jaune and vin de paille."},
    "cdj-nord":{st:"wr",gr:W("Chardonnay","Savagnin").concat(R("Poulsard","Trousseau","Pinot Noir")),note:"Mostly white; some red. Vin jaune and vin de paille too."},
    "cdj-seille":{st:"wr",gr:W("Chardonnay","Savagnin").concat(R("Poulsard","Trousseau","Pinot Noir")),note:"Mostly white; some red. Vin jaune and vin de paille too."},
    "cdj-lons":{st:"wr",gr:W("Chardonnay","Savagnin").concat(R("Poulsard","Trousseau","Pinot Noir")),note:"Mostly white; some red. Vin jaune and vin de paille too."},
    "cdj-sud":{st:"wr",gr:W("Chardonnay","Savagnin").concat(R("Poulsard","Trousseau","Pinot Noir")),note:"Mostly white; some red. Vin jaune and vin de paille too."},
  },
  savoie:{
    "apremont":{st:"w",gr:W("Jacquère"),note:"Dry white only. Jacquère leads; Aligoté, Altesse, Chardonnay, Mondeuse Blanche and Veltliner may join it."},
    "abymes":{st:"w",gr:W("Jacquère"),note:"Dry white only. Jacquère leads; Aligoté, Altesse, Chardonnay, Mondeuse Blanche and Veltliner may join it."},
    "sjeoire":{st:"w",gr:W("Jacquère"),note:"Dry white only, Jacquère-led."},
    "chignin":{st:"wr",gr:W("Jacquère","Roussanne").concat(R("Mondeuse","Gamay","Pinot Noir")),note:"White from Jacquère, and red. Chignin-Bergeron, on the same slopes, is Roussanne only (called Bergeron here)."},
    "monterminod":{st:"w",gr:W("Altesse"),note:"A cru of Roussette de Savoie: dry white from Altesse only."},
    "montmelian":{st:"w",gr:W("Jacquère"),note:"Dry white only, Jacquère-led."},
    "arbin":{st:"r",gr:R("Mondeuse"),note:"Red only, from Mondeuse alone."},
    "cruet":{st:"w",gr:W("Jacquère"),note:"Dry white only, Jacquère-led."},
    "sjp":{st:"r",gr:R("Mondeuse"),note:"Red only, from Mondeuse alone."},
    "sav-combe":{st:"wr",gr:W("Jacquère","Altesse","Roussanne").concat(R("Mondeuse","Persan","Gamay","Pinot Noir")),note:"No cru name here: plain Vin de Savoie in white and red, Roussette de Savoie from Altesse, and Crémant."},
    "jongieux":{st:"wr",gr:W("Jacquère","Altesse").concat(R("Gamay","Mondeuse","Pinot Noir")),note:"White from Jacquère, and red. Marestel, on the steepest slope above the village, is Altesse only."},
    "monthoux":{st:"w",gr:W("Altesse"),note:"A cru of Roussette de Savoie: dry white from Altesse only."},
    "sav-bourget":{st:"wr",gr:W("Jacquère","Altesse").concat(R("Mondeuse","Gamay","Pinot Noir")),note:"No cru name here: plain Vin de Savoie and Roussette de Savoie."},
    "chautagne":{st:"rw",gr:R("Gamay","Pinot Noir","Mondeuse").concat(W("Jacquère","Altesse")),note:"Best known for red, above all Gamay; some white."},
    "seyssel":{st:"w",gr:W("Altesse","Molette","Chasselas"),note:"White only, its own appellation: still wine from Altesse (or from Molette, sold as Seyssel Molette), and sparkling Seyssel."},
    "frangy":{st:"w",gr:W("Altesse"),note:"A cru of Roussette de Savoie: dry white from Altesse only."},
    "crepy":{st:"w",gr:W("Chasselas"),note:"Light dry white only, from Chasselas."},
    "marignan":{st:"w",gr:W("Chasselas"),note:"Light dry white only, from Chasselas."},
    "ripaille":{st:"w",gr:W("Chasselas"),note:"Light dry white only, from Chasselas."},
    "marin":{st:"w",gr:W("Chasselas"),note:"Light dry white only, from Chasselas."},
    "ayze":{st:"w",gr:W("Gringet","Altesse","Roussette d'Ayze"),note:"White only, still and sparkling, led by Gringet, a grape grown almost nowhere else."},
    "allobroges":{st:"wr",gr:W("Altesse","Jacquère","Roussanne").concat(R("Mondeuse","Persan")),note:"Outside the Savoie appellation: sold as Vin des Allobroges, in white and red."},
  }};
})();
