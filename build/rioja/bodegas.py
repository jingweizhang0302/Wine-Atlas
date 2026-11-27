# Bodegas of the Rioja atlas (v38). Spain publishes no register of who owns which vineyard (the Catastro
# keeps owners private, and there is no equivalent of France's company-land file), so a bodega is drawn
# at its winery, from OpenStreetMap/Overture places (`pl` = a pattern for the place name, `near` = its
# municipality), and its vineyards are described from published figures, not drawn.
# Fields: name, municipality (as on the map), kind, top wine, published vineyard ha (rough, our
#         reading of the bodegas' own figures), place-name pattern, VS promoter pattern, note, aka.
# kind (our market view; Rioja's only official classes are ageing and origin, not producers):
#   "L" benchmark house, "T" top estate, "S" new-wave star, "H" large house, "V" good value, "C" co-operative
# Subzones are by municipality (see data.py). Notes are in our own words, from general knowledge.
C=[]
def b(name,town,kind,top,ha,pl,vs=None,note="",aka=(),lab=None):
    C.append(dict(name=name,town=town,kind=kind,top=top,pha=ha,pl=pl,vs=vs,note=note,aka=list(aka),lab=lab))
# ---------------- Haro and the Barrio de la Estación
b("R. López de Heredia Viña Tondonia","Haro","L","Viña Tondonia Reserva",170,r"tondonia|lopez de heredia",None,
  "Founded 1877 in Haro's railway quarter and still run by the family. Long ageing in old American oak; the Tondonia vineyard is a single 100 ha site on a bend of the Ebro.",aka=["López de Heredia","Viña Tondonia"],lab="López de Heredia")
b("La Rioja Alta, S.A.","Haro","L","Gran Reserva 904",720,r"la rioja alta\b",None,
  "Founded 1890 in the Barrio de la Estación. Classic, long-aged Gran Reservas (890, 904) and Viña Ardanza; the group also owns Torre de Oña in Alavesa.",aka=["Gran Reserva 904","Viña Ardanza"],lab="La Rioja Alta")
b("CVNE","Haro","L","Imperial Gran Reserva",545,r"^cvne$|cune",None,
  "Compañía Vinícola del Norte de España, 1879. Makes Cune, Imperial and Viña Real (made at its Laguardia winery) and owns Contino.",aka=["Cune","Compañía Vinícola del Norte de España"])
b("Bodegas Muga","Haro","L","Prado Enea Gran Reserva",400,r"bodegas muga",None,
  "Family house in the Barrio de la Estación, known for its own cooperage and oak vats. Prado Enea is the classic wine; Aro and Torre Muga the modern ones.",lab="Muga")
b("Bodegas Roda","Haro","T","Cirsion",120,r"bodegas roda",None,
  "Founded 1987 on a cliff above the Ebro in Haro. Old bush-vine Tempranillo from about 17 sites; Roda I is the flagship, Cirsion its rarer top wine.",lab="Roda")
b("Bodegas Bilbaínas","Haro","H","Viña Pomal Gran Reserva",250,r"bilba[ií]nas","bilba",
  "One of Haro's oldest houses (1901), owned by Codorníu. Viña Pomal and the Viña Zaco single vineyard.",aka=["Viña Pomal"],lab="Bilbaínas")
b("Gómez Cruzado","Haro","S","Pancrudo",30,r"g[oó]mez cruzado",None,"Small Barrio de la Estación house, revived since 2008 with single-site wines.")
b("Bodegas Martínez Lacuesta","Haro","V","Reserva",60,r"mart[ií]nez lacuesta",None,"Family house in Haro since 1895, classic style.",lab="Martínez Lacuesta")
b("Bodegas Carlos Serres","Haro","V","Gran Reserva",150,r"carlos serres",None,"Founded 1896 by a Frenchman from Bordeaux; classic, oak-aged range.",lab="Carlos Serres")
b("Bodegas Ramón Bilbao","Haro","H","Mirto",250,r"ram[oó]n bilbao",None,"Large Haro house (Zamora group). Mirto is the top Tempranillo.",lab="Ramón Bilbao")
# ---------------- Rioja Alta, west
b("Bodegas Urbina","Cuzcurrita de Río Tirón","V","Gran Reserva Especial",75,r"bodegas urbina","urbina","Family estate in Cuzcurrita that keeps old vintages for sale.",lab="Urbina")
b("Castillo de Cuzcurrita","Cuzcurrita de Río Tirón","S","Cerrado del Castillo",20,r"castle cuzcurrita|castillo de cuzcurrita","cuzcurrita",
  "A walled vineyard round a 14th-century castle in the cool north-west of Rioja Alta.",lab="Cuzcurrita")
b("Señorío de Líbano","Sajazarra","V","Castillo de Sajazarra Reserva",40,r"se[nñ]or[ií]o del? l[ií]bano",None,"Estate round the castle of Sajazarra, one of the coolest corners of Rioja.",lab="Sajazarra")
b("Bodegas Tobía","Cuzcurrita de Río Tirón","S","Alma de Tobía",50,r"bodegas tob[ií]a\b",None,"Óscar Tobía's estate, a pioneer of oak-fermented whites and rosados.",lab="Tobía")
b("Valenciso","Ollauri","S","Reserva",30,r"valenciso",None,"Founded 1998 by two former Bilbaínas staff; one Reserva a year, fermented in concrete.")
b("Bodegas Beronia","Ollauri","H","Beronia III a.C.",40,r"beronia","beronia","González Byass's Rioja house since 1982.",lab="Beronia")
b("Conde de los Andes","Ollauri","T","Conde de los Andes Gran Reserva",20,r"conde de los andes",None,"Historic cellars cut under Ollauri, revived in 2013 by Bodegas Muriel's owners.",lab="Conde de los Andes")
b("Bodegas Marqués de Terán","Ollauri","V","Selección Especial",80,r"marqu[eé]s de ter[aá]n",None,"Regalía de Ollauri's family house.",lab="Marqués de Terán")
b("Bodegas Sierra Cantabria","San Vicente de la Sonsierra","T","Amancio",200,r"sierra cantabria|se[nñ]orio de san vicente|eguren",None,
  "The Eguren family's winery in San Vicente; their group also makes Señorío de San Vicente, Viñedos de Páganos (Laguardia) and Teso La Monja in Toro.",aka=["Eguren","Viñedos de Páganos"],lab="Sierra Cantabria")
b("Bodegas Sonsierra","San Vicente de la Sonsierra","C","Viñedos de Sonsierra Viñedo Singular",450,r"bodegas sonsierra","sonsierra",
  "The San Vicente growers' co-operative, with more Viñedo Singular sites than any other producer.",lab="Sonsierra co-op")
b("Bodega Contador","San Vicente de la Sonsierra","S","Contador",30,r"contador",None,"Benjamín Romeo's estate, founded 1999 after he left Artadi. Small, concentrated, high-priced.",aka=["Benjamín Romeo"],lab="Contador")
b("Bodegas Abel Mendoza","San Vicente de la Sonsierra","S","Grano a Grano Tempranillo",18,r"abel mendoza",None,"Grower couple in San Vicente known for single-variety and single-berry ('grano a grano') wines.",lab="Abel Mendoza")
b("Bodegas Baigorri","Samaniego","S","Baigorri de Garage",40,r"bodegas baigorri","baigorri","Glass-box gravity winery in Samaniego, opened 2002.",lab="Baigorri")
b("Bodegas Vivanco","Briones","H","Colección Vivanco 4 Varietales",400,r"vivanco","vivanco","The Vivanco family's winery at Briones, with a large wine-culture museum.",lab="Vivanco")
b("Finca Allende","Briones","T","Aurus",60,r"finca allende",None,"Miguel Ángel de Gregorio's estate in Briones; Calvario and Aurus are the single-site wines.",aka=["Miguel Ángel de Gregorio"],lab="Allende")
b("Bodega Miguel Merino","Briones","V","Mazuelo de la Quinta Cruz",14,r"miguel merino",None,"Small family winery in Briones making traditional single-vineyard wines.",lab="Miguel Merino")
b("Bodegas Hermanos Peciña","San Vicente de la Sonsierra","V","Señorío de P. Peciña Gran Reserva",50,r"hermanos peci[nñ]a",None,"Family estate with only its own grapes, classic long ageing.",lab="Peciña")
b("Bodegas Perica","San Asensio","V","Mi Villa",120,r"bodegas perica","perica","San Asensio family house.",lab="Perica")
b("Bodegas David Moreno","Badarán","V","Vado de la Reina",40,r"david moreno","david moreno","Family bodega in Badarán with a Viñedo Singular.",lab="David Moreno")
b("Bodegas Riojanas","Cenicero","L","Monte Real Gran Reserva",300,r"bodegas riojanas",None,"Founded 1890 in Cenicero. Monte Real and Viña Albina are its classic lines.",aka=["Monte Real"],lab="Bodegas Riojanas")
b("Marqués de Cáceres","Cenicero","H","Gaudium",350,r"marqu[eé]s de c[aá]ceres",None,"Founded 1970 by Enrique Forner, who brought fresher Bordeaux methods to Rioja.",lab="Marqués de Cáceres")
b("Bodegas Lan","Fuenmayor","H","Lan Culmen",350,r"bodegas lan\b",None,"Large Fuenmayor house; Culmen is its top wine, from the Viña Lanciano estate.",lab="Lan")
b("Finca Valpiedra","Fuenmayor","T","Finca Valpiedra Reserva",80,r"finca valpiedra",None,"Single estate on a meander of the Ebro, owned by the Martínez Bujanda family.",lab="Valpiedra")
b("Bodegas Montecillo","Navarrete","H","Gran Reserva Selección Especial",0,r"bodegas montecillo",None,"Old house (1874), now part of Grupo Emperador; it buys most of its grapes.",lab="Montecillo")
b("Bodegas Altanza","Fuenmayor","V","Reserva",200,r"altanza",None,"Modern winery at Fuenmayor working its own vineyards.",lab="Altanza")
b("Bodegas Vallemayor","Fuenmayor","V","Reserva",60,r"vallemayor","vallemayor","Family bodega with a Viñedo Singular, La Cerradilla.",lab="Vallemayor")
b("Bodegas Patrocinio","Uruñuela","C","Zinio Parcela 624",900,r"patrocinio","patrocinio","Growers' co-operative of the Najerilla valley.",lab="Patrocinio co-op")
b("Bodegas Leza García","Uruñuela","V","Los Natos",60,r"leza garc[ií]a","leza garc","Family bodega with several Viñedo Singular sites.",lab="Leza García")
# ---------------- Logroño
b("Marqués de Murrieta","Logroño","L","Castillo Ygay Gran Reserva Especial",300,r"marqu[eé]s de murrieta",None,
  "Founded 1852, one of Rioja's first houses. Its Finca Ygay estate south of Logroño is one large block of vines; Castillo Ygay is the flagship.",aka=["Castillo Ygay","Finca Ygay"],lab="Murrieta")
b("Bodegas Franco-Españolas","Logroño","V","Diamante",0,r"franco[- ]espa[nñ]olas",None,"Logroño house from 1890, known for the semi-sweet white Diamante; buys most grapes.",lab="Franco-Españolas")
b("Campo Viejo","Logroño","H","Campo Viejo Gran Reserva",0,r"campo viejo",None,"Rioja's biggest-selling brand (Pernod Ricard), made in a vast underground winery near Logroño.",lab="Campo Viejo")
b("Bodegas Valdemar","Oyón","H","Conde de Valdemar Finca Alto de Cantabria",300,r"bodegas valdemar","valdemar","The Martínez Bujanda family's winery in Oyón.",aka=["Conde de Valdemar"],lab="Valdemar")
b("Marqués de Vargas","Logroño","T","Hacienda Pradolagar",65,r"marqu[eé]s de vargas","marqu.s de vargas","Single estate on the edge of Logroño.",lab="Marqués de Vargas")
b("Bodegas Olarra","Logroño","V","Cerro Añón Reserva",0,r"olarra",None,"Logroño winery known for its Y-shaped building of 111 domes.",lab="Olarra")
b("Bodegas Ontañón","Logroño","V","Ontañón Reserva",250,r"onta[nñ][oó]n",r"quei|onta","The Pérez Cuevas family's bodega; its vineyards are in Quel and the Sierra de Yerga.",lab="Ontañón")
# ---------------- Rioja Alavesa
b("Marqués de Riscal","Elciego","L","Barón de Chirel",500,r"riscal","riscal",
  "Founded 1858 in Elciego, the first Rioja house to work in the Bordeaux way. The Frank Gehry hotel stands beside the old cellars.",aka=["Herederos del Marqués de Riscal","Barón de Chirel"],lab="Riscal")
b("Remírez de Ganuza","Samaniego","T","Remírez de Ganuza Reserva",80,r"rem[ií]rez de ganuza",None,"Fernando Remírez de Ganuza's estate (1989), known for sorting each bunch's 'shoulders' from its tip.",lab="Remírez de Ganuza")
b("Artadi","Laguardia","T","Viña El Pisón",80,r"artadi",None,"Juan Carlos López de Lacalle's estate. Since 2015 it labels as Álava rather than Rioja, to stress single villages and sites.",aka=["Viña El Pisón"],lab="Artadi")
b("Contino","Laguardia","T","Viña del Olivo",62,r"contino",None,"CVNE's single estate at Laserna (Laguardia), on a bend of the Ebro; Rioja's first single-vineyard 'château' (1973).",lab="Contino")
b("Bodegas Ysios","Laguardia","T","Ysios Finca La Pedrera",75,r"ysios","pernod|ysios","Pernod Ricard's Alavesa winery under its wave-roofed building by Santiago Calatrava; several Viñedo Singular sites.",lab="Ysios")
b("Viña Real","Laguardia","H","Viña Real Gran Reserva",0,r"vi[nñ]a real\b",None,"CVNE's Alavesa winery (2004), a barrel hall dug into a hill near Laguardia.",lab="Viña Real")
b("Bodegas Luis Cañas","Villabuena de Álava","T","Hiru 3 Racimos",300,r"luis ca[nñ]as","luis ca","Family estate with ten Viñedo Singular sites in the 2022 list, more than any other family winery.",lab="Luis Cañas")
b("Bodegas Izadi","Villabuena de Álava","V","El Regalo",100,r"izadi","izadi","The Anda family's (Artevino) winery.",lab="Izadi")
b("Bodegas Palacio","Laguardia","V","Cosme Palacio",100,r"bodegas palacio|cosme palacio","bodegas palacio","Laguardia house since 1894.",lab="Palacio")
b("Eguren Ugarte","Laguardia","V","Anastasio",130,r"eguren ugarte","eguren ugarte","Family estate whose cellars run in tunnels under its vines.",lab="Eguren Ugarte")
b("Bodegas Ostatu","Samaniego","S","Gloria de Ostatu",35,r"ostatu","ostatu","The Sáenz de Samaniego family estate.",lab="Ostatu")
b("Bodegas Valdelana","Elciego","V","Juan Valdelana",80,r"valdelana","valdelana","The Valdelana family, with eleven Viñedo Singular sites in Elciego, Navaridas, Laguardia and Leza.",lab="Valdelana")
b("Bodegas Mitarte","Labastida","V","Mitarte Vendimia Seleccionada",60,r"mitarte","mitarte","Family bodega of Labastida.",lab="Mitarte")
b("Tierra (Agrícola La Bastida)","Labastida","S","Tierra Fidel",30,r"bodegas tierra|^tierra$","agr.cola la bastida","Fernando Gómez's estate in Labastida.",lab="Tierra")
b("Remelluri","Labastida","T","Remelluri Gran Reserva",105,r"remelluri",None,"Ancient monastic estate under the Sierra de Cantabria, run by Telmo Rodríguez and his sister Amaia; a leader of village and site wines.",aka=["Telmo Rodríguez"],lab="Remelluri")
b("Bodegas Zuazo Gastón","Oyón","V","Reserva",50,r"zuazo gast[oó]n",None,"Oyón family estate.",lab="Zuazo Gastón")
b("Bodegas Campillo","Laguardia","V","Campillo Finca Cuesta Clara",50,r"bodegas campillo","campillo","Laguardia estate of the Faustino group.",lab="Campillo")
b("Bodegas Faustino","Oyón","H","Faustino I Gran Reserva",650,r"bodegas faustino\b",None,"Large family house; Faustino I Gran Reserva is one of Rioja's best-known labels.",lab="Faustino")
b("Bodegas Lavalle","Navaridas","V","La Viña de Plácido",20,r"bodegas lavalle","lavalle","Small Navaridas grower.",lab="Lavalle")
b("Bodegas Murua","Elciego","V","Murua Reserva",110,r"bodegas murua",None,"Elciego estate of the Masaveu group.",lab="Murua")
b("Torre de Oña","Laguardia","T","Finca San Martín",65,r"torre de o[nñ]a",None,"La Rioja Alta S.A.'s Alavesa estate at Páganos.",lab="Torre de Oña")
# ---------------- Rioja Oriental
b("Palacios Remondo","Alfaro","T","Quiñón de Valmira",150,r"palacios remondo",None,"Álvaro Palacios's family estate at Alfaro, where he champions Garnacha from the slopes of Monte Yerga.",aka=["Álvaro Palacios"],lab="Palacios Remondo")
b("Bodegas Ilurce","Alfaro","V","Ilurce El Sueño de Amado",30,r"ilurce","ilurce","Alfaro family estate with old Garnacha.",lab="Ilurce")
b("Viñedos de Alfaro","Alfaro","V","Eralena",150,r"vi[nñ]edos de alfaro","vi.edos de alfaro","Estate on the Yerga slopes.",lab="Viñedos de Alfaro")
b("Bodegas Viñedos de Aldeanueva","Aldeanueva de Ebro","C","Coscojares",2500,r"vi[nñ]edos de aldeanueva","aldeanueva","One of Rioja's largest growers' co-operatives.",lab="Aldeanueva co-op")
b("Bodegas Manzanos","Azagra","H","Palacio de Manzanos",400,r"bodegas manzanos","manzanos","Family group based at Azagra in Navarra, with wineries across the zone.",lab="Manzanos")
b("Bodegas Arizcuren","Logroño","S","Arizcuren Solomazuelo",10,r"arizcuren","arizcuren","Architect Javier Arizcuren's small winery in Logroño, with old vines in Quel on the Sierra de Yerga.",lab="Arizcuren")
b("Bodegas Queirón","Quel","S","Queirón Mi Lugar",80,r"queir[oó]n","dominio de queir","The Pérez Cuevas family's estate at Quel.",lab="Queirón")
b("Bodegas Ondarre","Viana","V","Ondarre Reserva",0,r"ondarre","ondarre","Navarra bodega of the zone.",lab="Ondarre")
b("Bodegas Fernández de Piérola","Moreda","V","Piérola Reserva",30,r"pi[eé]rola","pi.rola","Moreda family estate.",lab="Piérola")
