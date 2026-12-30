# Critics' published scores for Savoie producers, read on 30 Dec 2026 from the critics' own public pages (no Vivino,
# no user scores). Savoie is thinly covered: Vinous and the Wine Advocate have little or nothing that is free to read,
# Jancis Robinson's scores and most of Decanter's are behind a membership. Sources in handoff/SOURCES.md.
# Wine Enthusiast's come from raw/we_scores.tsv (points and title as listed) and are added to SC at the end of this file.
#   SC: producer -> [vintage, wine, points out of 100, critic]
#   SN: producer -> [vintage, wine, words, critic] for Vinography (Alder Yarrow), who scores out of 10
G,D,F,V="Jamie Goode","Decanter","Falstaff","Vinography"
SC={
"Domaine du Gringet":[[2022,"Le Feu",96,G],[2022,"Étraz",95,G],[2022,"Le Paille",95,G],[2022,"La Bergerie",94,G],[2022,"Chez Édouard",94,G]],
"La Grange d'Ernest":[[2023,"Aux Sources du Lac Blanc",96,G],[2023,"Aux Sources du Lac Rouge",95,G],[2024,"L'Ernest",93,G]],
"Domaine des Ardoisières":[[2022,"Quartz",97,F],[2022,"Argile Blanc",92,F]],
"Domaine Louis Magnin":[[2003,"Arbin Mondeuse Vieilles Vignes",93,G]],
"Domaine Vendange":[[2019,"Chardonnay Montée des Crémaillères",92,G],[2019,"Jacquère La Côte",91,G],[2018,"Roussette de Savoie Madame de M",91,G],[2018,"Mondeuse Le Coz",89,G]],
"Jean Perrier et Fils":[[2019,"Apremont Altus Vieilles Vignes",91,G],[2016,"Apremont Cuvée Gastronomie",89,D]],
"Maison Adrien Vacher":[[2022,"Apremont Cuvée Réservée",88,D]],
"Domaine Philippe et Sylvain Ravier":[[2019,"Abymes Electrik",91,D],[2017,"Les Abymes",90,D],[2014,"Apremont Le Clos Saint-André",91,D]],
"Domaine Paul Gadenne":[[2020,"Chignin-Bergeron La Débaroule",92,D]],
"Domaine Jean-François Quénard":[[2019,"Mondeuse Terres Rouges",90,D],[2018,"Mondeuse Terres Rouges",88,D]],
"Domaine André et Michel Quenard":[[2018,"Chignin Les Éboulis de la Savoyarde",89,D],[2016,"Chignin Vieilles Vignes",89,D]],
"Domaine Pascal et Annick Quenard":[[2016,"Chignin Vieille Vigne 1903",90,D]],
"Domaine Adrien Berlioz (Cellier des Cray)":[[2016,"Chignin La Cuvée des Gueux",90,D]],
"Domaine Dupraz":[[2016,"Apremont Terres Blanches",90,D]],
"Domaine de l'Idylle":[["NV","Crémant de Savoie Pétille Idylle",91,D]],
}
SN={
"Domaine des Ardoisières":[[2020,"Argile Blanc","9 to 9.5",V],[2019,"Quartz","about 9.5",V],[2019,"Schiste","about 9.5",V],[2019,"Argile Rouge","9 to 9.5",V],[2018,"Améthyste","about 9.5",V],[2016,"Améthyste","about 9.5",V],[2012,"Quartz","9.5 to 10",V]],
"Domaine Curtet":[[2019,"Tonnerre de Grès","9 to 9.5",V],[2019,"Frisson des Cimes","9 to 9.5",V]],
"Domaine de Chevillard":[[2018,"Apremont","about 9.5",V],[2018,"Roussette de Savoie Monthoux","9 to 9.5",V],[2018,"Roussette de Savoie","9 to 9.5",V],[2018,"Saint-Jean-de-la-Porte Mondeuse","about 9",V],[2017,"Saint-Jean-de-la-Porte Mondeuse","9 to 9.5",V],[2016,"Saint-Jean-de-la-Porte Mondeuse","about 9.5",V],[2018,"Mondeuse Le Bérillon","about 9",V],[2017,"Mondeuse Le Bérillon","9 to 9.5",V],[2016,"Mondeuse Le Bérillon","9 to 9.5",V]],
"Domaine Bruno Lupin":[[2019,"Frangy Cuvée du Pépé","9 to 9.5",V],[2019,"Frangy Cuvée Les Barriques","about 9",V],[2019,"Frangy","8.5 to 9",V],[2018,"Frangy Cuvée de l'Acacia","about 9.5",V],[2019,"Mondeuse","9 to 9.5",V]],
}
# ---- Wine Enthusiast: "<producer> <year> <wine> <grape> (<appellation>)" -> [year, wine, points, critic]
import os,re
W="Wine Enthusiast"
WE={"Maison Philippe Viallet":["Maison Philippe Viallet","Philippe Viallet"],"Jean Perrier et Fils":["Jean Perrier et Fils"],"Maison Adrien Vacher":["Adrien Vacher"],
    "Domaine de l'Idylle":["Domaine de l'Idylle"],"Domaine Carrel et Senger":["Domaine Carrel & Senger"],"Domaine André et Michel Quenard":["A. M. Quénard"],"Domaine G. et G. Bouvet":["GG Bouvet"],
    "Domaine Les Rocailles (Pierre Boniface)":["Les Rocailles","Pierre Boniface"],"Famille Richel":["Famille Richel","Bernard et Christophe Richel"]}
FIX=[("Aprémont","Apremont"),("Gastronimique","Gastronomie"),("Gastronomique","Gastronomie"),("Chinin Bergeron","Chignin-Bergeron"),("Chignin Bergeron","Chignin-Bergeron"),("Chignin-Bergeron Cuvée Gastronomie Jacquère","Chignin-Bergeron Cuvée Gastronomie Roussanne"),
     ("Vielle Vigne","Vieille Vigne"),("Arbin-Mondeuse","Arbin"),("Coteau d'Albert Arbin","Coteau d'Albert, Arbin"),(" Cru "," "),("Sainte-Dominique","Chignin-Bergeron Sainte-Dominique"),("le Tithonien","Le Tithonien")]
GR=["Sparkling Blend","Pinot Noir","Jacquère","Mondeuse","Altesse","Roussanne","Gamay","Sparkling","White","Rosé"]
def we_wine(rest,app):
    for a,b in FIX: rest=(" "+rest+" ").replace(a,b).strip()
    g=next((g for g in GR if rest.endswith(g)),""); nm=rest[:len(rest)-len(g)].strip()
    if app=="Roussette de Savoie": nm=re.sub(r"\bAltesse\b","",nm).replace("  "," ").strip(); return ("Roussette de Savoie "+nm).strip()
    if g=="White" and nm in("","Blanc","Savoie Blanc"): return "Savoie Blanc"
    if g=="Rosé": return "Savoie Rosé" if nm in("","Savoie","Rosé","Rosé de") else nm if "Rosé" in nm else nm+" (rosé)"
    if g.startswith("Sparkling") and nm: return nm if re.search("Crémant|Brut",nm) else nm+" (sparkling)"
    if g=="White" or not nm: return nm or {"Sparkling":"Crémant de Savoie"}.get(g,g)
    return nm if g.lower() in nm.lower() else f"{nm} ({g})"
_seen=set()
for ln in open(os.path.dirname(os.path.abspath(__file__))+"/raw/we_scores.tsv",encoding="utf-8"):
    if ln.startswith("#"): continue
    p,t=ln.rstrip("\n").split("\t"); hit=[(k,x) for k,v in WE.items() for x in v if re.match(re.escape(x)+r" (NV|\d{4}) ",t)]; assert len(hit)==1,t
    k,x=hit[0]; y,rest=t[len(x)+1:].split(" ",1); m=re.match(r"(.*) \(([^()]*)\)$",rest); assert m,t
    wine=we_wine(m[1],m[2]); y=int(y) if y!="NV" else y
    if (k,y,wine) in _seen: continue                                     # listed twice under two spellings: the newer review
    _seen.add((k,y,wine)); SC.setdefault(k,[]).append([y,wine,int(p),W])
