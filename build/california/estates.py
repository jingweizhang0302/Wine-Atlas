# California atlas: what we had to settle by hand to draw each winery's land (CC-043). land.py finds the rest itself.
# Names are the ones in producers.py.

# A cellar or tasting room in a town street or a business park: only the building is drawn, never the lot as "its land".
TOWN={'Kosta Browne','DuMOL','Arnot-Roberts','Bedrock Wine Co.','Laurel Glen Vineyard','Steven Kent Winery','Morgan Winery',
 'Ramey Wine Cellars','Sea Smoke','Brewer-Clifton','Domaine de la Côte','Stolpman Vineyards'}

# Names on Napa County's public winery list (2018), which gives a point and the acres of the winery's parcel.
NAPA={'Opus One':['OPUS ONE WINERY'],'Robert Mondavi Winery':['ROBERT MONDAVI WINERY'],'Screaming Eagle':['SCREAMING EAGLE WINERY'],
 'Harlan Estate':['HARLAN ESTATE I','HARLAN ESTATE II'],'Far Niente':['FAR NIENTE WINERY'],'Nickel & Nickel':['NICKEL AND NICKEL WINERY'],
 'Gargiulo Vineyards':['GARGIULO WINERY'],'Silver Oak Cellars':['SILVER OAK WINE CELLARS'],'Groth Vineyards & Winery':['GROTH WINERY AND OAKCROSS VINEYARDS'],
 'Dalla Valle Vineyards':['DALLA VALLE VINEYARDS'],'Caymus Vineyards':['CAYMUS VINEYARDS'],'Beaulieu Vineyard':['BEAULIEU VINEYARDS'],
 'Inglenook':['NIEBAUM COPPOLA ESTATE HWY 29','NIEBAUM COPPOLA ESTATE NIEBAUM LN'],'Cakebread Cellars':['CAKEBREAD CELLARS'],'Quintessa':['QUINTESSA WINERY'],
 "Frog's Leap":['FROGS LEAP WINERY'],'Staglin Family Vineyard':['STAGLIN WINERY'],'Grgich Hills Estate':['GRGICH HILLS CELLARS'],
 "Stag's Leap Wine Cellars":['STAGS LEAP WINE CELLARS'],'Chimney Rock':['CHIMNEY ROCK VINEYARDS'],'Shafer Vineyards':['SHAFER VINEYARDS'],
 'Clos Du Val':['CLOS DU VAL WINE CO'],'Cliff Lede Vineyards':['CLIFF LEDE VINEYARDS'],'Young Inglewood Vineyards':['YOUNG INGLEWOOD VINEYARDS'],
 'Sabina Vineyards':['SABINA VINEYARDS'],'Corison Winery':['CORISON WINERY'],'Joseph Phelps Vineyards':['JOSEPH PHELPS VINEYARDS'],
 'Heitz Cellar':['HEITZ WINE CELLARS'],'Duckhorn Vineyards':['DUCKHORN VINEYARDS'],'Freemark Abbey':['FREEMARK ABBEY'],'Turley Wine Cellars':['TURLEY WINE CELLARS'],
 'Hall Wines':['HALL WINERY'],'Chateau Montelena':['CHATEAU MONTELENA WINERY'],'Eisele Vineyard Estate':['ARAUJO ESTATES WINERY'],   # its name until 2016
 'Larkmead Vineyards':['LARKMEAD VINEYARDS'],'Schramsberg':['SCHRAMSBERG VINEYARDS WINERY'],'Diamond Creek Vineyards':['DIAMOND CREEK VINEYARDS'],
 'Pride Mountain Vineyards':['PRIDE MOUNTAIN VINEYARDS'],'Smith-Madrone':['SMITH MADRONE VINEYARDS'],'Philip Togni Vineyard':['PHILIP VINEYARD'],   # 3780 Spring Mountain Rd
 'Dunn Vineyards':['DUNN VINEYARDS'],"O'Shaughnessy Estate":["O'SHAUGHNESSY WINERY"],'Mayacamas Vineyards':['MAYACAMAS VINEYARDS'],
 'Hess Persson Estates':['HESS COLLECTION WINERY'],'Dominus Estate':['DOMINUS ESTATE WINERY'],'Domaine Chandon':['DOMAINE CHANDON'],
 'Trefethen Family Vineyards':['TREFETHEN VINEYARDS'],'Domaine Carneros':['DOMAINE CARNEROS'],'Saintsbury':['SAINTSBURY'],'Hyde de Villaine':['HDV'],
 'Colgin Cellars':['COLGIN PARTNERS WINERY'],'Continuum Estate':['CONTINUUM WINERY'],'Chappellet':['CHAPPELLET WINERY'],'Bryant Family Vineyard':['BRYANT FAMILY WINERY'],
 'Antica Napa Valley':['ANTICA NAPA VALLEY'],'Palmaz Vineyards':['PALMAZ WINERY']}

# Monterey County's ranch map (2017) names who farms each ranch: (operator, ranch or None for all of its ranches).
RANCH={'Talbott Vineyards':[('TALBOTT WINERY',None)],'Hahn Family Wines':[('SMITH & HOOK WINERY',None)],   # Hahn's first winery and name there
 'Chalone Vineyard':[('CHALONE VINEYARD MANAGEMENT',None)],'ROAR Wines':[('GARY FRANSCIONI, INC.',None)],   # the family behind ROAR
 'Pisoni Vineyards':[('PISONI FARMS, LLC',None)],'Bernardus':[('BERNARDUS VINEYARDS',None)],
 'Morgan Winery':[('ADVANCED VINEYARD SERVICES','MORGAN VINEYARD')],'Wrath Wines':[('MONTEREY PACIFIC INC.','SAN SABA VINEYARDS')]}   # Wrath's estate is San Saba

# The winery's own address where Overture has another one or none (from the winery's site), with a point near it (lat, lon).
ADDR={'Peay Vineyards':('33201 Annapolis Rd',38.7204,-123.3462),   # 113.6 ha, 21.8 ha of vines: its site says 280 acres bought in 1996, 53 planted
 'Ridge Vineyards':('17100 Montebello Rd',None,None),'Philip Togni Vineyard':('3780 Spring Mountain Rd',None,None),
 'Pisoni Vineyards':('',None,None)}   # Pisoni's address is the farm office in Gonzales, so only its ranch is drawn

# The point we had for the winery lies on a neighbour's property, so that property is not drawn.
NOT={'Bryant Family Vineyard','Alban Vineyards','Philip Togni Vineyard','Chalone Vineyard','Pisoni Vineyards','Bernardus','Peay Vineyards'}

# No property we could settle on: the winery keeps its dot.
NONE={'Jonata':'The state\'s property lines and its crop map do not agree on where its vines are.'}
