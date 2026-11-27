# Rioja atlas (v38): the wines each village makes and its common grapes, for the village panels and the
# map. Every village of the DOCa may make red, white and rosado, so this goes by subzone (main grapes
# only, our summary of the DOCa rules and of what is planted there, not the full list of permitted varieties).
#   ST = styles, main one first: "r" red, "w" white, "p" rosado; GR = main grapes with the wine they go into
R=lambda *g:[(x,"r") for x in g]; W=lambda *g:[(x,"w") for x in g]; P=lambda *g:[(x,"p") for x in g]
ZST={"alta":"rwp","alavesa":"rwp","oriental":"rwp"}
ZGR={"alta":R("Tempranillo","Garnacha","Graciano","Mazuelo")+W("Viura","Malvasía","Tempranillo Blanco")+P("Garnacha"),
     "alavesa":R("Tempranillo","Graciano","Garnacha","Mazuelo")+W("Viura","Malvasía"),
     "oriental":R("Garnacha","Tempranillo","Graciano","Mazuelo")+W("Viura","Garnacha Blanca")+P("Garnacha")}
ZNOTE={"alta":"Mostly red, Tempranillo-led blends from young to Gran Reserva; white and rosado are made too, and sparkling Rioja since 2017.",
       "alavesa":"Mostly red, Tempranillo with a little Graciano or Viura; some growers still make young carbonic-maceration 'cosechero' wine. White and rosado are made too.",
       "oriental":"Mostly red, with more Garnacha than elsewhere in Rioja; rosado from Garnacha is a local tradition. White is made too."}
def build(apps):
    ST={}; GR={}; NOTE={}
    for a in apps:
        ST[a['k']]=ZST[a['r']]; GR[a['k']]=ZGR[a['r']]; NOTE[a['k']]=ZNOTE[a['r']]
    for z in ZST: ST['__'+z]=ZST[z]; GR['__'+z]=ZGR[z]; NOTE['__'+z]=ZNOTE[z]
    ST['__rioja']="rwp"; GR['__rioja']=R("Tempranillo","Garnacha","Graciano","Mazuelo","Maturana Tinta")+W("Viura","Malvasía","Garnacha Blanca","Tempranillo Blanco")+P("Garnacha","Tempranillo")
    NOTE['__rioja']="About nine bottles in ten are red. Ageing terms: Crianza (2 years, 1 in oak), Reserva (3 years, 1 in oak), Gran Reserva (5 years, 2 in oak); Genérico wines carry no ageing term."
    return dict(st=ST,gr=GR,note=NOTE)
