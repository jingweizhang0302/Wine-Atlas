# California atlas: the wines each AVA makes and its common grapes, for the panels and the map shading.
# Per AVA it all comes from avas.py; the regions and the whole page are summed up here.
#   st = styles, main one first: "r" red, "w" white, "p" rosé; gr = main grapes with the wine they go into
from avas import AVAS, REGIONS
def grapes(s):
    red,_,wh=s.partition(' / '); return [[x.strip(),'r'] for x in red.split(',') if x.strip()]+[[x.strip(),'w'] for x in wh.split(',') if x.strip()]
def _g(r,w): return [[x,'r'] for x in r.split(', ')]+[[x,'w'] for x in w.split(', ')]
RST=dict(napa="rw",sonoma="rwp",north="rw",bay="rw",monterey="rw",slo="rwp",sb="rwp",sierra="rwp",valley="rw")
RGR=dict(
 napa=_g("Cabernet Sauvignon, Merlot, Cabernet Franc, Petit Verdot, Zinfandel, Pinot Noir","Chardonnay, Sauvignon Blanc"),
 sonoma=_g("Pinot Noir, Cabernet Sauvignon, Zinfandel, Merlot, Syrah","Chardonnay, Sauvignon Blanc"),
 north=_g("Zinfandel, Cabernet Sauvignon, Pinot Noir, Carignan, Petite Sirah, Syrah","Chardonnay, Sauvignon Blanc, Gewürztraminer, Riesling"),
 bay=_g("Cabernet Sauvignon, Pinot Noir, Merlot, Syrah, Petite Sirah, Zinfandel","Chardonnay, Sauvignon Blanc"),
 monterey=_g("Pinot Noir, Merlot, Cabernet Sauvignon, Syrah","Chardonnay, Riesling, Pinot Blanc"),
 slo=_g("Cabernet Sauvignon, Zinfandel, Syrah, Merlot, Grenache, Petite Sirah, Pinot Noir","Chardonnay, Viognier, Roussanne, Albariño"),
 sb=_g("Pinot Noir, Syrah, Grenache, Cabernet Sauvignon, Cabernet Franc","Chardonnay, Sauvignon Blanc, Viognier"),
 sierra=_g("Zinfandel, Barbera, Syrah, Cabernet Sauvignon, Petite Sirah, Grenache","Viognier, Roussanne, Sauvignon Blanc"),
 valley=_g("Zinfandel, Cabernet Sauvignon, Petite Sirah, Merlot, Cinsault, Tempranillo","Chardonnay, Chenin Blanc, Sauvignon Blanc, Albariño"))
RNOTE=dict(
 napa="Cabernet Sauvignon and blends led by it are what Napa is known for, and most of what it plants. Chardonnay and Sauvignon Blanc are the main whites.",
 sonoma="Pinot Noir and Chardonnay near the ocean and along the Russian River, Zinfandel in Dry Creek, Cabernet Sauvignon in Alexander Valley and on the Sonoma side of the Mayacamas.",
 north="Pinot Noir, Gewürztraminer and sparkling wine in cool Anderson Valley; old-vine Zinfandel, Carignan and field blends inland; Cabernet Sauvignon and Sauvignon Blanc in Lake County.",
 bay="Mountain Cabernet Sauvignon, Chardonnay and Pinot Noir in the Santa Cruz Mountains; Chardonnay, Cabernet and Petite Sirah in Livermore; old Zinfandel and Mourvèdre in the sands of Contra Costa.",
 monterey="Chardonnay and Pinot Noir lead, in the cold wind of the northern Salinas Valley; Bordeaux grapes in the warmer south and in Carmel Valley.",
 slo="Cabernet Sauvignon, Zinfandel and Rhône grapes around Paso Robles; Pinot Noir and Chardonnay near the coast in Edna Valley and Arroyo Grande.",
 sb="Pinot Noir and Chardonnay at the cool ocean end of the valleys, Syrah and Grenache in the middle, Bordeaux grapes at the warm inland end.",
 sierra="Zinfandel, some of it from vines planted in the 1800s, Barbera and Rhône grapes on granite and volcanic slopes.",
 valley="Old-vine Zinfandel, and a great deal of everyday Cabernet, Chardonnay and Merlot; Chenin Blanc and Petite Sirah in Clarksburg.")
def build(apps):
    by={a['k']:a for a in AVAS}; ST={}; GR={}; NOTE={}
    for a in apps: x=by[a['k']]; ST[a['k']]=x['st']; GR[a['k']]=grapes(x['gr']); NOTE[a['k']]=x['note']
    for k,_ in REGIONS: ST['__'+k]=RST[k]; GR['__'+k]=RGR[k]; NOTE['__'+k]=RNOTE[k]
    ST['__california']="rwp"; GR['__california']=_g("Cabernet Sauvignon, Pinot Noir, Zinfandel, Merlot, Syrah, Petite Sirah","Chardonnay, Sauvignon Blanc")
    NOTE['__california']="Cabernet Sauvignon and Chardonnay are the most planted. A wine that names a grape holds at least 75% of it, and one that names an AVA is at least 85% from there (95% from a named vineyard)."
    return dict(st=ST,gr=GR,note=NOTE)
