# Wine facts for each Rioja bodega: our rough estimates from general trade knowledge (not live data).
# P[name] = rough US retail price in USD of the top wine (bodegas.py `top`), recent release.
# Bottles a year are worked out in data.py from the published vineyard ha x YIELD hl/ha x 133 bottles/hl
# (Rioja's limit is 6,500 kg/ha for red grapes, about 45 hl/ha; 40 is used as a typical figure).
# Houses that buy most of their grapes (published ha 0) get no bottle estimate.
YIELD=40
P={"R. López de Heredia Viña Tondonia":60,"La Rioja Alta, S.A.":60,"CVNE":90,"Bodegas Muga":75,"Bodegas Roda":300,
"Bodegas Bilbaínas":45,"Gómez Cruzado":60,"Bodegas Martínez Lacuesta":25,"Bodegas Carlos Serres":30,"Bodegas Ramón Bilbao":65,
"Bodegas Urbina":35,"Castillo de Cuzcurrita":70,"Señorío de Líbano":25,"Bodegas Tobía":35,"Valenciso":30,"Bodegas Beronia":70,
"Conde de los Andes":60,"Bodegas Marqués de Terán":25,"Bodegas Sierra Cantabria":120,"Bodegas Sonsierra":40,"Bodega Contador":350,
"Bodegas Abel Mendoza":90,"Bodegas Baigorri":70,"Bodegas Vivanco":60,"Finca Allende":300,"Bodega Miguel Merino":50,
"Bodegas Hermanos Peciña":45,"Bodegas Perica":15,"Bodegas David Moreno":35,"Bodegas Riojanas":40,"Marqués de Cáceres":70,
"Bodegas Lan":60,"Finca Valpiedra":45,"Bodegas Montecillo":40,"Bodegas Altanza":20,"Bodegas Vallemayor":15,"Bodegas Patrocinio":40,
"Bodegas Leza García":60,"Marqués de Murrieta":150,"Bodegas Franco-Españolas":12,"Campo Viejo":25,"Bodegas Valdemar":45,
"Marqués de Vargas":90,"Bodegas Olarra":20,"Bodegas Ontañón":25,"Marqués de Riscal":70,"Remírez de Ganuza":75,"Artadi":400,
"Contino":90,"Bodegas Ysios":90,"Viña Real":60,"Bodegas Luis Cañas":100,"Bodegas Izadi":45,"Bodegas Palacio":20,"Eguren Ugarte":50,
"Bodegas Ostatu":70,"Bodegas Valdelana":38,"Bodegas Mitarte":20,"Tierra (Agrícola La Bastida)":60,"Remelluri":90,
"Bodegas Zuazo Gastón":20,"Bodegas Campillo":50,"Bodegas Faustino":35,"Bodegas Lavalle":30,"Bodegas Murua":30,"Torre de Oña":25,
"Palacios Remondo":120,"Bodegas Ilurce":50,"Viñedos de Alfaro":35,"Bodegas Viñedos de Aldeanueva":30,"Bodegas Manzanos":50,
"Bodegas Arizcuren":50,"Bodegas Queirón":35,"Bodegas Ondarre":20,"Bodegas Fernández de Piérola":25}
