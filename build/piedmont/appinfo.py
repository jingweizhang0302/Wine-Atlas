# Piedmont atlas: the wines each appellation area makes and its main grapes, for the appellation panels
# (owner's request of 26 Nov: "label what the common grapes are and style of wine (white, red, rose) and
# color code them"). General knowledge of the disciplinari (production rules), main grapes only.
#   ST[k] = styles made under the DOCG, main one first: "r" red, "w" white, "p" rosé
#   GR[k] = main grapes, each with the wine it goes into here
#   NOTE[k] = a line on the styles, and the other wines the same vineyards make under Langhe/Alba DOCs
BAROLO_NOTE="Barolo DOCG is red only, 100% Nebbiolo: at least 38 months' ageing (62 for Riserva). The same hills also make Dolcetto d'Alba, Barbera d'Alba and Langhe Nebbiolo."
BBR_NOTE="Barbaresco DOCG is red only, 100% Nebbiolo: at least 26 months' ageing (50 for Riserva). The same hills also make Dolcetto, Barbera d'Alba and Langhe Nebbiolo."
ST={}; GR={}; NOTE={}
for k in ["b-lamorra","b-barolo","b-castiglione","b-serralunga","b-monforte","b-verduno","b-novello","b-grinzane","b-diano","b-roddi"]:
    ST[k]="r"; GR[k]=[("Nebbiolo","r")]; NOTE[k]=BAROLO_NOTE
ST["b-verduno"]="r"; GR["b-verduno"]=[("Nebbiolo","r"),("Pelaverga Piccolo","r")]
NOTE["b-verduno"]=BAROLO_NOTE+" Verduno also has its own red, Verduno Pelaverga, from the Pelaverga Piccolo grape."
ST["b-diano"]="r"; GR["b-diano"]=[("Nebbiolo","r"),("Dolcetto","r")]
NOTE["b-diano"]=BAROLO_NOTE+" Most of Diano's vines make Dolcetto di Diano d'Alba DOCG; only its western edge is Barolo."
for k in ["bb-barbaresco","bb-neive","bb-treiso","bb-sanrocco"]:
    ST[k]="r"; GR[k]=[("Nebbiolo","r")]; NOTE[k]=BBR_NOTE
ST["bb-neive"]="rw"; GR["bb-neive"]=[("Nebbiolo","r"),("Moscato Bianco","w")]
NOTE["bb-neive"]=BBR_NOTE+" Neive's southern slopes also grow Moscato for Moscato d'Asti."
ST["roero"]="rw"; GR["roero"]=[("Nebbiolo","r"),("Arneis","w")]
NOTE["roero"]="Roero DOCG makes red from Nebbiolo (at least 95%) and white Roero Arneis, still or sparkling, on sandier soils than the Langhe across the Tanaro."
ST["dogliani"]="r"; GR["dogliani"]=[("Dolcetto","r")]
NOTE["dogliani"]="Dogliani DOCG is red, 100% Dolcetto; the Superiore is aged at least a year."
ST["nizza"]="r"; GR["nizza"]=[("Barbera","r")]
NOTE["nizza"]="Nizza DOCG (since 2014) is red, 100% Barbera, aged at least 18 months. The wider Asti hills make Barbera d'Asti, Moscato d'Asti (white, sweet, lightly sparkling) and Ruchè."
