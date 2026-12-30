# California atlas: the wineries on the page. California has no open statewide file of who owns which
# vineyard, so a winery is put at its winery (or its cellar door, where that is all it has), found among
# OpenStreetMap / Overture places by name. land.py then draws the property it stands on (CC-043).
# b(name, AVAs (the first is the one it is filed under, then others its wines come from), kind, top wine,
#   rough price in $, rough bottles a year in thousands, place-name pattern, (lat, lon) near which to look,
#   town, note, aka=other names, lab=short name for the map, at=(lat,lon) when no place was found or it was an office)
# kind, our own view (California has no official ranking of its wineries):
#   "L" landmark, "T" top estate, "S" small and sought after, "H" large house, "V" good value
# Prices and bottles are rough estimates from general trade knowledge, as on the other tabs.
C=[]
def b(name,avas,kind,top,price,kb,pl,near,town,note,aka=(),lab=None,at=None):
    C.append(dict(name=name,avas=[x.strip() for x in avas.split(',')],kind=kind,top=top,price=price,kb=kb,pl=pl,near=near,town=town,note=note,aka=list(aka),lab=lab,at=at))
# ================= Napa Valley
b("Opus One","oakville,napa-valley","L","Opus One",430,300,r"^opus one winery",(38.44,-122.40),"Oakville",
  "Founded in 1979 by Baron Philippe de Rothschild of Château Mouton Rothschild and Robert Mondavi. One Cabernet-led blend a year from its own vines round Oakville, part of them in To Kalon, and a second wine, Overture.",aka=["Overture"])
b("Robert Mondavi Winery","oakville,napa-valley,los-carneros","L","The Reserve To Kalon Cabernet Sauvignon",225,1500,r"zzz",(38.44,-122.41),"Oakville",
  "Opened in 1966 and did more than any other winery to make Napa known. Farms a large part of the To Kalon vineyard behind the winery, which gives its Reserve Cabernet and its Fumé Blanc.",lab="Robert Mondavi",at=(38.4408,-122.4098))
b("Screaming Eagle","oakville","T","Cabernet Sauvignon",3500,9,r"^screaming eagle",(38.447,-122.363),"Oakville",
  "The most expensive wine in Napa. Jean Phillips's first vintage was 1992; a small estate at the foot of the eastern hills, sold only by mailing list.")
b("Harlan Estate","oakville","T","Harlan Estate",1300,24,r"^harlan estate$",(38.415,-122.409),"Oakville",
  "Bill Harlan's hillside estate above the west side of Oakville. First vintage 1990; its second wine is The Maiden.",aka=["The Maiden"])
b("Far Niente","oakville,napa-valley,coombsville","T","Estate Cabernet Sauvignon Oakville",200,450,r"^far niente",(38.426,-122.403),"Oakville",
  "A stone winery of 1885, empty for sixty years and restored from 1979. Oakville Cabernet and a rich Chardonnay; Nickel & Nickel is its sister house.",aka=["Far Niente Winery"])
b("Nickel & Nickel","oakville,rutherford,st-helena,yountville,calistoga,howell-mountain,oak-knoll,los-carneros,napa-valley","T","John C. Sullenger Vineyard Cabernet Sauvignon",150,400,r"^nickel nickel|^nickel and nickel",(38.443,-122.407),"Oakville",
  "Founded in 1997 by the Far Niente partners to make wine from one grape and one vineyard at a time. About sixteen single-vineyard Cabernets, among them Branding Iron (western Oakville) and Quicksilver (Rutherford).",lab="Nickel & Nickel")
b("Gargiulo Vineyards","oakville","S","OVX G Major Seven Study",250,65,r"^gargiulo",(38.454,-122.367),"Oakville",
  "Jeff and Valerie Gargiulo's two Oakville sites: Money Road Ranch, on the Rutherford side, and 575 OVX, round the winery on Oakville Cross Road. First vintage 2000.",aka=["575 OVX","Money Road Ranch"],lab="Gargiulo")
b("Silver Oak Cellars","oakville,alexander-valley,napa-valley","L","Napa Valley Cabernet Sauvignon",170,1200,r"^silver oak cellars$",(38.44,-122.38),"Oakville",
  "Cabernet only, since 1972, aged in American oak and sold when ready to drink. One wine from Napa and one from Alexander Valley, where it has a second winery.",lab="Silver Oak")
b("Groth Vineyards & Winery","oakville","T","Reserve Cabernet Sauvignon Oakville",200,600,r"^groth",(38.449,-122.380),"Oakville",
  "Family estate on Oakville Cross Road. Its 1985 Reserve was the first California Cabernet to be given 100 points by Robert Parker.",lab="Groth")
b("PlumpJack Estate Winery","oakville","T","Reserve Cabernet Sauvignon Oakville",350,130,r"^plumpjack estate",(38.455,-122.374),"Oakville",
  "A small Oakville estate at the foot of the eastern hills, and one of the first to put a wine of this price under screw cap.",lab="PlumpJack")
b("Dalla Valle Vineyards","oakville","T","Maya",650,36,r"^dalla valle",(38.457,-122.359),"Oakville",
  "On red volcanic soil on the east side of Oakville. Maya blends Cabernet Sauvignon with a large share of Cabernet Franc.",aka=["Maya"],lab="Dalla Valle")
b("MacDonald Vineyards","oakville","S","MacDonald Cabernet Sauvignon",500,10,r"^macdonald vineyards",(38.431,-122.416),"Oakville",
  "Two brothers bottle a little wine from their family's own piece of the To Kalon bench, planted in the 1950s and sold for decades to others.",lab="MacDonald")
b("Caymus Vineyards","rutherford,napa-valley","H","Special Selection Cabernet Sauvignon",200,1500,r"^caymus vineyards",(38.471,-122.398),"Rutherford",
  "The Wagner family's winery, founded in 1972. A soft, ripe, sweet-fruited Cabernet that is everywhere, and the rarer Special Selection.",lab="Caymus")
b("Beaulieu Vineyard","rutherford,napa-valley,los-carneros","L","Georges de Latour Private Reserve Cabernet Sauvignon",150,3000,r"^beaulieu vineyard$",(38.461,-122.424),"Rutherford",
  "Founded in 1900 and kept going through Prohibition on altar wine. The Private Reserve, made since 1936, set the model for ageworthy Napa Cabernet.",aka=["BV"])
b("Inglenook","rutherford","L","Rubicon",230,200,r"^inglenook",(38.454,-122.430),"Rutherford",
  "The Finnish sea captain Gustave Niebaum's estate of 1879, put back together by Francis Ford Coppola from 1975. Rubicon is the Cabernet blend from its own bench-land vines.",aka=["Rubicon Estate","Niebaum-Coppola"])
b("Cakebread Cellars","rutherford,napa-valley,howell-mountain,anderson-valley","H","Dancing Bear Ranch Cabernet Sauvignon",175,2000,r"^cakebread cellars",(38.448,-122.411),"Rutherford",
  "Family winery of 1973, best known for its Napa Chardonnay and Sauvignon Blanc.",lab="Cakebread")
b("Quintessa","rutherford","T","Quintessa",250,120,r"^quintessa",(38.487,-122.411),"Rutherford",
  "One estate, one red wine. A 113 ha property of hills, a lake and vines on the Silverado Trail, planted by the Huneeus family from 1990 and farmed biodynamically.")
b("Frog's Leap","rutherford,napa-valley","T","Estate Grown Cabernet Sauvignon Rutherford",100,700,r"^frogs leap",(38.475,-122.400),"Rutherford",
  "John Williams's winery, founded in 1981. Organic since the 1980s and dry-farmed; fresher, lower-alcohol wine than most of its neighbours.")
b("Staglin Family Vineyard","rutherford","T","Estate Cabernet Sauvignon",350,90,r"^staglin",(38.442,-122.425),"Rutherford",
  "On the gravel fan under the hills at the west side of Rutherford, in the family since 1985.",lab="Staglin")
b("Scarecrow","rutherford","S","Scarecrow Cabernet Sauvignon",800,20,r"^scarecrow",(38.447,-122.435),"Rutherford",
  "From the old J.J. Cohn ranch beside Inglenook, with some Cabernet vines planted in 1945. First vintage 2003.")
b("Grgich Hills Estate","rutherford,napa-valley,los-carneros","L","Estate Chardonnay",55,800,r"^grgich hills estate",(38.466,-122.429),"Rutherford",
  "Founded in 1977 by Mike Grgich, who made the Montelena Chardonnay that won in Paris in 1976. All from its own organic vineyards.",lab="Grgich Hills")
b("Stag's Leap Wine Cellars","stags-leap-district,napa-valley,atlas-peak","L","Cask 23",390,1500,r"^stags leap wine cellars",(38.399,-122.324),"Stags Leap",
  "Warren Winiarski's 1973 S.L.V. Cabernet beat the Bordeaux first growths in the 1976 Paris tasting. S.L.V. and FAY are the two vineyards at the winery, Cask 23 the best of both; Artemis is the Napa Valley blend.",aka=["Cask 23","Artemis","S.L.V.","FAY","Heart of Fay"])
b("Chimney Rock","stags-leap-district","T","Tomahawk Vineyard Cabernet Sauvignon",175,350,r"^chimney rock winery",(38.3905,-122.3136),"Stags Leap",
  "A white Cape Dutch winery on the Silverado Trail, planted on a former golf course from 1980. All Stags Leap District fruit; Elevage is the blend.",aka=["Chimney Rock Winery","Elevage"])
b("Shafer Vineyards","stags-leap-district,los-carneros","T","Hillside Select Cabernet Sauvignon",400,380,r"^shafer vineyards",(38.420,-122.327),"Stags Leap",
  "John Shafer planted the hills here from 1972. Hillside Select, only from the slopes behind the winery, is one of Napa's reference Cabernets.",aka=["Hillside Select"],lab="Shafer")
b("Clos Du Val","stags-leap-district,los-carneros","T","Hirondelle Vineyard Cabernet Sauvignon",150,400,r"^clos du val$",(38.387,-122.313),"Stags Leap",
  "Founded in 1972 with a winemaker from Bordeaux, Bernard Portet, and one of the six Cabernets from California in the 1976 Paris tasting.")
b("Cliff Lede Vineyards","stags-leap-district,howell-mountain","T","Poetry Cabernet Sauvignon",325,250,r"^cliff lede",(38.424,-122.344),"Stags Leap",
  "Steep vineyards at the north end of Stags Leap, with blocks named after rock songs. Poetry is the hillside selection.",lab="Cliff Lede")
b("Young Inglewood Vineyards","st-helena,oak-knoll,mendocino,napa-valley","S","Estate Cabernet Sauvignon",150,11,r"^young inglewood",(38.483,-122.455),"St. Helena",
  "The Young family bought this old vineyard on Inglewood Avenue in 2007 and bottled their first wine from 2009; their son Scott makes it. About 900 cases a year: Cabernet, Cabernet Franc, a Merlot-led Right Bank Blend, and whites from bought grapes.",aka=["Young Inglewood"],lab="Young Inglewood")
b("Sabina Vineyards","st-helena,russian-river-valley,rutherford","S","Estate Cabernet Sauvignon",100,30,r"^sabina vineyards",(38.536,-122.509),"St. Helena",
  "David and Susan Sabin planted about 1.2 ha of Cabernet north of St. Helena in 2003, on the foot of the Mayacamas. First estate wine 2006.",lab="Sabina")
b("Spottswoode","st-helena","T","Estate Cabernet Sauvignon",300,90,r"^spottswoode",(38.500,-122.479),"St. Helena",
  "A Victorian estate at the edge of St. Helena, the Novak family's since 1972 and farmed organically since 1985. Elegant, long-lived Cabernet and a fine Sauvignon Blanc.",aka=["Spottswoode Winery","Lyndenhurst"])
b("Corison Winery","st-helena,napa-valley","T","Kronos Vineyard Cabernet Sauvignon",250,40,r"^corison",(38.485,-122.447),"St. Helena",
  "Cathy Corison has made the same restrained style since 1987. Kronos is the old-vine block behind the winery, among the oldest Cabernet in Napa.",aka=["Kronos"],lab="Corison")
b("Joseph Phelps Vineyards","st-helena,napa-valley,sonoma-coast","L","Insignia",350,900,r"^joseph phelps",(38.507,-122.429),"St. Helena",
  "Insignia, first made in 1974, was California's first Bordeaux-style blend under a name of its own. The winery stands in a side valley east of St. Helena.",aka=["Insignia"],lab="Joseph Phelps")
b("Heitz Cellar","st-helena,oakville,napa-valley","L","Martha's Vineyard Cabernet Sauvignon",300,450,r"^heitz cellar",(38.491,-122.451),"St. Helena",
  "Joe Heitz put a vineyard's name on a Napa Cabernet in 1966: Martha's Vineyard in Oakville, still made, and still known for its scent of mint.",aka=["Heitz Wine Cellars","Martha's Vineyard"],lab="Heitz")
b("Beringer Vineyards","st-helena,napa-valley,knights-valley,howell-mountain","H","Private Reserve Cabernet Sauvignon",200,20000,r"^beringer vineyards",(38.511,-122.481),"St. Helena",
  "Open without a break since 1876. Huge volumes of everyday wine, and a serious Private Reserve from Napa's hills and benches.",lab="Beringer")
b("Charles Krug","st-helena,napa-valley","L","Vintage Selection Cabernet Sauvignon",125,1000,r"^charles krug winery",(38.518,-122.482),"St. Helena",
  "Napa's oldest winery, 1861, in the Peter Mondavi family since 1943.",aka=["Charles Krug Winery"])
b("Duckhorn Vineyards","st-helena,napa-valley,calistoga","T","Three Palms Vineyard Merlot",110,2500,r"^duckhorn vineyards",(38.529,-122.491),"St. Helena",
  "Made Napa Merlot famous from its first vintage, 1978. Three Palms, a stony fan near Calistoga, is the single vineyard to know.",aka=["Three Palms"],lab="Duckhorn")
b("Freemark Abbey","st-helena,rutherford,napa-valley","L","Bosché Vineyard Cabernet Sauvignon",175,450,r"^freemark abbey",(38.526,-122.496),"St. Helena",
  "A stone winery of 1886. Both its Cabernet and its Chardonnay were in the 1976 Paris tasting; Bosché, in Rutherford, has been bottled since 1970.")
b("Turley Wine Cellars","st-helena,howell-mountain,paso-robles,templeton-gap,lodi,shenandoah-valley,contra-costa","T","Hayne Vineyard Zinfandel",90,350,r"^turley",(38.540,-122.507),"St. Helena",
  "Larry Turley's winery makes nearly fifty wines, mostly old-vine Zinfandel and Petite Sirah from all over the state, and has done much to keep old vineyards in the ground. Also in Templeton and Amador.",lab="Turley")
b("Hall Wines","st-helena,napa-valley,stags-leap-district","T","Kathryn Hall Cabernet Sauvignon",225,700,r"^hall wines st helena",(38.489,-122.453),"St. Helena",
  "Powerful Cabernets from small lots all over Napa; look for the giant steel rabbit beside the highway.",lab="Hall")
b("Chateau Montelena","calistoga,napa-valley","L","Estate Cabernet Sauvignon",200,420,r"^chateau montelena winery",(38.602,-122.598),"Calistoga",
  "A stone château of 1882 under Mount Saint Helena, restored by the Barrett family. Its 1973 Chardonnay won the white tasting in Paris in 1976, but the estate Cabernet is the wine that ages.")
b("Eisele Vineyard Estate","calistoga","T","Eisele Vineyard Cabernet Sauvignon",600,40,r"^eisele vineyard",(38.585,-122.555),"Calistoga",
  "A gravel fan east of Calistoga, planted to Cabernet since 1964 and bottled by name since the 1970s. It was the Araujo Estate until the owners of Château Latour bought it in 2013.",aka=["Araujo Estate"],lab="Eisele Vineyard")
b("Larkmead Vineyards","calistoga","T","Solari Cabernet Sauvignon",350,110,r"^larkmead",(38.559,-122.525),"Calistoga",
  "A name from 1895 and a vineyard with a very wide mix of soils in one block, long used by the university for trials.",lab="Larkmead")
b("Schramsberg","calistoga,diamond-mountain,los-carneros,napa-valley","L","J. Schram Brut",130,900,r"^schramsberg",(38.550,-122.537),"Calistoga",
  "California's first estate for bottle-fermented sparkling wine from Champagne grapes, since 1965, in hillside caves dug in the 1870s. Its Blanc de Blancs was poured at Nixon's dinner in Beijing in 1972.",aka=["J. Davies"])
b("Aubert Wines","calistoga,sonoma-coast,los-carneros","S","UV-SL Vineyard Chardonnay",175,110,r"^aubert",(38.582,-122.566),"Calistoga",
  "Mark Aubert's rich, precise single-vineyard Chardonnays and Pinot Noirs, mostly from the Sonoma Coast, though the winery is in Calistoga.",lab="Aubert")
b("Diamond Creek Vineyards","diamond-mountain","L","Volcanic Hill Cabernet Sauvignon",350,24,r"^diamond creek",(38.565,-122.574),"Diamond Mountain",
  "From 1968 Al Brounstein bottled each of his soils apart: Volcanic Hill, Red Rock Terrace and Gravelly Meadow. The first Cabernet-only estate in California, and slow to open.",lab="Diamond Creek")
b("Pride Mountain Vineyards","spring-mountain,sonoma-valley","T","Reserve Cabernet Sauvignon",175,200,r"^pride mountain",(38.526,-122.558),"Spring Mountain",
  "On the crest above St. Helena; the county line runs through the crush pad, so some labels name both Napa and Sonoma with percentages.",lab="Pride")
b("Smith-Madrone","spring-mountain","V","Estate Cabernet Sauvignon",70,48,r"^smith madrone",(38.532,-122.549),"Spring Mountain",
  "Two brothers cleared this ridge in 1971. Dry Riesling, Chardonnay and mountain Cabernet at prices from another time.")
b("Philip Togni Vineyard","spring-mountain","T","Estate Cabernet Sauvignon",200,24,r"zzz",(38.53,-122.54),"Spring Mountain",
  "A small family vineyard high on Spring Mountain, planted from 1981 by a winemaker trained in Bordeaux. Stern when young, very long-lived.",lab="Togni",at=(38.5207,-122.5363))
b("Dunn Vineyards","howell-mountain,napa-valley","L","Howell Mountain Cabernet Sauvignon",200,48,r"^dunn vineyards",(38.593,-122.451),"Howell Mountain",
  "Randy Dunn put Howell Mountain on the map with his 1979. Dark, tannic, under 14% alcohol, and made to be kept for twenty years.",lab="Dunn")
b("O'Shaughnessy Estate","howell-mountain,mount-veeder","T","Howell Mountain Cabernet Sauvignon",140,110,r"^oshaughnessy",(38.587,-122.474),"Howell Mountain",
  "Mountain Cabernet from its own vineyards on Howell Mountain and Mount Veeder.",lab="O'Shaughnessy")
b("Mayacamas Vineyards","mount-veeder","L","Cabernet Sauvignon Mount Veeder",175,60,r"^mayacamas vineyards",(38.366,-122.433),"Mount Veeder",
  "A stone winery of 1889 in an old volcano's crater near the top of Mount Veeder. Traditional, slow-ageing Cabernet and a Chardonnay that also keeps.",lab="Mayacamas")
b("Hess Persson Estates","mount-veeder,napa-valley","H","The Lion Cabernet Sauvignon",225,3500,r"^hess persson",(38.333,-122.379),"Mount Veeder",
  "The former Hess Collection, in a 1903 winery on Mount Veeder with a gallery of modern art.",aka=["The Hess Collection"],lab="Hess Persson")
b("Dominus Estate","yountville","L","Dominus",350,100,r"^dominus estate",(38.405,-122.374),"Yountville",
  "Christian Moueix of Pomerol took on the old Napanook vineyard in 1982. Dry-farmed and Bordeaux in spirit; the winery, walled with baskets of stones, was Herzog & de Meuron's first building in America.",aka=["Napanook"],lab="Dominus")
b("Domaine Chandon","yountville,los-carneros,mount-veeder","H","étoile Brut",65,4000,r"chandon",(38.397,-122.366),"Yountville",
  "Moët & Chandon's California house, the first French sparkling-wine company to come here, in 1973.",lab="Chandon",at=(38.3977,-122.3664))
b("Trefethen Family Vineyards","oak-knoll","T","HaLo Cabernet Sauvignon",250,700,r"^trefethen vineyards",(38.360,-122.333),"Oak Knoll",
  "A tall wooden winery of 1886, still standing after the 2014 earthquake bent it. Estate wines only, with a good dry Riesling and Chardonnay.",lab="Trefethen")
b("Matthiasson","oak-knoll,napa-valley","S","Napa Valley White Wine",45,120,r"^matthiasson winery",(38.339,-122.351),"Oak Knoll",
  "Steve and Jill Matthiasson farm organically at the west edge of Napa city. Light-handed reds and a white blend with Ribolla Gialla that others now copy.")
b("Domaine Carneros","los-carneros","T","Le Rêve Blanc de Blancs",130,600,r"^domaine carneros",(38.255,-122.351),"Carneros",
  "Founded by Champagne Taittinger in 1987, in a copy of the family's château. Estate-grown sparkling wine and Pinot Noir.")
b("Saintsbury","los-carneros,anderson-valley,green-valley-rrv","V","Lee Vineyard Pinot Noir",60,250,r"^saintsbury winery",(38.250,-122.325),"Carneros",
  "Carneros Pinot Noir and Chardonnay since 1981, and never overpriced.")
b("Hyde de Villaine","los-carneros","S","Hyde Vineyard Chardonnay",90,36,r"^hyde de villaine|^hdv wines",(38.3255,-122.283),"Napa",
  "A partnership of the Hyde family of Carneros and Aubert de Villaine of the Domaine de la Romanée-Conti, related by marriage. The wine comes from the Hyde vineyard; the cellar is in Napa city.",aka=["HdV"],lab="HdV")
b("Colgin Cellars","napa-valley,st-helena","T","IX Estate",650,36,r"^colgin",(38.472,-122.348),"Pritchard Hill",
  "Ann Colgin's small estate on Pritchard Hill, above Lake Hennessey. IX is the red blend from the terraces round the winery.",lab="Colgin")
b("Continuum Estate","napa-valley","T","Continuum",300,40,r"^continuum estate",(38.469,-122.327),"Pritchard Hill",
  "Tim Mondavi and his sister Marcia started again here in 2005 after the family winery was sold. One red, with a good deal of Cabernet Franc and Petit Verdot.",lab="Continuum")
b("Chappellet","napa-valley","L","Pritchard Hill Cabernet Sauvignon",300,450,r"^chappellet winery",(38.482,-122.336),"Pritchard Hill",
  "The first winery on Pritchard Hill, in 1967. The family's steep, rocky terraces showed what the eastern hills could do.")
b("Bryant Family Vineyard","napa-valley","T","Bryant Family Cabernet Sauvignon",600,24,r"zzz",(38.479,-122.336),"Pritchard Hill",
  "A small, steep vineyard on Pritchard Hill facing Lake Hennessey, among the first of the 1990s cult Cabernets.",lab="Bryant",at=(38.4847,-122.3391))
b("Antica Napa Valley","atlas-peak","T","Townsend Vineyard Cabernet Sauvignon",150,300,r"^antica napa",(38.428,-122.275),"Atlas Peak",
  "The Antinori family of Tuscany's estate in a high basin on Atlas Peak.",lab="Antica")
b("Palmaz Vineyards","coombsville","T","Gaston Cabernet Sauvignon",200,85,r"^palmaz",(38.324,-122.225),"Coombsville",
  "An estate of 1881, brought back by the inventor of the heart stent. The winery fills a tunnel eighteen storeys deep in Mount George.",lab="Palmaz")
# ================= Sonoma County
b("Williams Selyem","russian-river-valley,sonoma-coast,anderson-valley,yorkville-highlands,san-benito,fort-ross-seaview,west-sonoma-coast,sonoma-valley","L","Westside Road Neighbors Pinot Noir",120,230,r"^williams selyem winery",(38.521,-122.869),"Healdsburg",
  "Burt Williams and Ed Selyem began in a garage in Forestville in 1979 and made the Russian River Valley famous for single-vineyard Pinot Noir. Sold by mailing list. Its wines come from about thirty vineyards, from Weir in Mendocino down to Vista Verde in San Benito, with some very old Zinfandel. Burgundy's Faiveley family has held the majority since 2024.")
b("J. Rochioli","russian-river-valley","L","West Block Pinot Noir",250,130,r"^j rochioli",(38.535,-122.867),"Healdsburg",
  "The family has farmed this bend of the river since the 1930s and planted Pinot Noir in 1968. River Block, West Block, Little Hill and Sweetwater are its own plots; Williams Selyem and others made their names with the grapes.",aka=["Rochioli"],lab="Rochioli")
b("Kistler Vineyards","russian-river-valley,sonoma-valley,moon-mountain,sonoma-coast,los-carneros","L","Kistler Vineyard Chardonnay",140,300,r"^kistler vineyards",(38.460,-122.860),"Sebastopol",
  "Steve Kistler and Mark Bixler's Chardonnays, one vineyard at a time since 1978, set the standard for the grape in Sonoma.",lab="Kistler")
b("Gary Farrell","russian-river-valley","T","Hallberg Vineyard Pinot Noir",70,300,r"^gary farrell",(38.507,-122.898),"Healdsburg",
  "Named for the winemaker who worked with most of the valley's best growers in the 1980s; he sold it in 2004. The tasting room looks down the river.")
b("Merry Edwards Winery","russian-river-valley,sonoma-coast","T","Meredith Estate Pinot Noir",90,300,r"^merry edwards winery",(38.435,-122.855),"Sebastopol",
  "Founded by one of California's first women winemakers. Pinot Noir from the cool Sebastopol Hills and a sought-after barrel-fermented Sauvignon Blanc.",lab="Merry Edwards")
b("Dehlinger","russian-river-valley","S","Goldridge Pinot Noir",75,85,r"^dehlinger",(38.4525,-122.8585),"Sebastopol",
  "Tom Dehlinger planted here in 1975. Estate grapes only, sold mostly to a mailing list, and underpriced for what they are.")
b("Joseph Swan Vineyards","russian-river-valley","L","Trenton Estate Pinot Noir",65,60,r"^joseph swan",(38.483,-122.849),"Forestville",
  "An airline pilot's vineyard from the late 1960s, where the 'Swan selection' of Pinot Noir comes from. Old-vine Zinfandel too.",lab="Joseph Swan")
b("Iron Horse Vineyards","green-valley-rrv","L","Wedding Cuvée",60,300,r"^iron horse",(38.456,-122.899),"Green Valley",
  "Sparkling wine from a foggy estate in Green Valley, poured at the White House since the Reagan and Gorbachev summits.",lab="Iron Horse")
b("Marimar Estate","green-valley-rrv,russian-river-valley,sonoma-coast","T","La Masía Pinot Noir",60,130,r"^marimar",(38.421,-122.900),"Graton",
  "Marimar Torres, of the Catalan wine family, planted this vineyard in Green Valley from 1986.")
b("Paul Hobbs Winery","russian-river-valley,oakville,coombsville,sonoma-coast","T","Beckstoffer To Kalon Vineyard Cabernet Sauvignon",450,300,r"^paul hobbs",(38.440,-122.858),"Sebastopol",
  "Consultant to wineries all over the world. Russian River Pinot Noir and Chardonnay, and Cabernets from Napa's best-known vineyards.",lab="Paul Hobbs")
b("Kosta Browne","russian-river-valley,sonoma-coast,santa-lucia-highlands,sta-rita-hills,anderson-valley","T","Russian River Valley Pinot Noir",120,350,r"^kosta browne winery",(38.405,-122.820),"Sebastopol",
  "Two waiters who saved their tips to buy half a ton of Pinot Noir in 1997. Ripe, full wines with a long waiting list.")
b("DuMOL","russian-river-valley,green-valley-rrv,sonoma-coast","T","Finn Pinot Noir",120,220,r"^dumol",(38.530,-122.800),"Windsor",
  "Pinot Noir, Chardonnay and Syrah from cool sites, tense and detailed.")
b("Littorai","sonoma-coast,fort-ross-seaview,west-sonoma-coast,anderson-valley,green-valley-rrv","T","Hirsch Vineyard Pinot Noir",120,75,r"^littorai$",(38.385,-122.865),"Sebastopol",
  "Ted Lemon ran a Burgundy domaine before starting this in 1993. Single vineyards along the coast in Sonoma and Mendocino, farmed on biodynamic lines.")
b("Martinelli Winery","russian-river-valley,fort-ross-seaview","T","Jackass Hill Zinfandel",150,150,r"^martinelli",(38.488,-122.808),"Windsor",
  "The family has farmed here since the 1880s. Jackass Hill, planted in the 1890s, is said to be the steepest vineyard in Sonoma County.",lab="Martinelli")
b("Hartford Family Winery","green-valley-rrv,russian-river-valley,sonoma-coast","T","Arrendell Vineyard Pinot Noir",90,200,r"^hartford family winery$",(38.484,-122.909),"Forestville",
  "Small lots of cool-site Pinot Noir and Chardonnay, and Zinfandel from vines up to a century old.",aka=["Hartford Court"],lab="Hartford")
b("Sonoma-Cutrer","russian-river-valley,sonoma-coast","H","Les Pierres Chardonnay",50,6000,r"^sonoma cutrer",(38.494,-122.835),"Windsor",
  "A Chardonnay house since the 1970s, and on half the wine lists in the country. Les Pierres, a stony vineyard near Sonoma, is the one that ages.")
b("La Crema","russian-river-valley,sonoma-coast,monterey,los-carneros","H","Saralee's Vineyard Pinot Noir",60,12000,r"^la crema estate",(38.486,-122.826),"Windsor",
  "Large, reliable maker of cool-climate Pinot Noir and Chardonnay.")
b("Carlisle Winery & Vineyards","russian-river-valley,sonoma-valley,dry-creek-valley,sonoma-mountain","S","Carlisle Vineyard Zinfandel",60,110,r"^carlisle winery",(38.520,-122.842),"Windsor",
  "Mike Officer hunts out century-old mixed vineyards and bottles them alone. The home vineyard, planted in 1927, also goes to Williams Selyem.",lab="Carlisle")
b("Ramey Wine Cellars","russian-river-valley,los-carneros,napa-valley,sonoma-coast","T","Hyde Vineyard Chardonnay",75,480,r"^ramey",(38.604,-122.863),"Healdsburg",
  "David Ramey helped bring barrel and lees methods from Burgundy to California Chardonnay.",lab="Ramey")
b("Arnot-Roberts","sonoma-coast,sonoma-valley,moon-mountain,spring-mountain,santa-cruz-mountains","S","Clary Ranch Syrah",60,60,r"^arnot roberts",(38.603,-122.864),"Healdsburg",
  "Two childhood friends whose lean, savoury Syrah, Trousseau and Chardonnay helped turn California toward lighter wines.")
b("Seghesio Family Vineyards","alexander-valley,dry-creek-valley,rockpile,russian-river-valley","V","Home Ranch Zinfandel",65,1200,r"^seghesio",(38.618,-122.875),"Healdsburg",
  "The family planted its Home Ranch in Alexander Valley in 1895. A benchmark for honest Sonoma Zinfandel.",lab="Seghesio")
b("Dry Creek Vineyard","dry-creek-valley","V","The Mariner",55,1200,r"^dry creek vineyard",(38.653,-122.925),"Dry Creek Valley",
  "The first new winery in the valley after Prohibition, in 1972, and the first to print 'Old Vine' on a Zinfandel label.")
b("A. Rafanelli Winery","dry-creek-valley","S","Zinfandel",60,130,r"rafanelli",(38.653,-122.935),"Dry Creek Valley",
  "Four generations in one spot. Three reds, sold almost only at the door and by letter.",lab="Rafanelli")
b("Mauritson Wines","dry-creek-valley,rockpile,alexander-valley","T","Rockpile Ridge Vineyard Zinfandel",55,300,r"^mauritson",(38.6505,-122.912),"Dry Creek Valley",
  "The family has ranched at Rockpile since the 1880s; most of the ranch went under Lake Sonoma, and the ridges above it became the vineyard.",lab="Mauritson")
b("Preston Farm & Winery","dry-creek-valley","V","Estate Zinfandel",45,100,r"^preston farm",(38.705,-122.973),"Dry Creek Valley",
  "Lou and Susan Preston's organic farm at the top of the valley: Rhône grapes, Zinfandel, bread and olive oil.",lab="Preston")
b("Jordan Vineyard & Winery","alexander-valley,russian-river-valley","L","Cabernet Sauvignon",65,1200,r"^jordan vineyard",(38.656,-122.844),"Alexander Valley",
  "An ivy-covered copy of a French château, built in 1976. One Cabernet and one Chardonnay, both smooth and much loved in restaurants.",lab="Jordan")
b("Stonestreet Estate Vineyards","alexander-valley","T","Rockfall Cabernet Sauvignon",140,250,r"^stonestreet winery$",(38.6625,-122.817),"Alexander Valley",
  "Cabernet and Chardonnay from a large mountain estate on the east side of the valley, planted between about 120 and 730 m.",lab="Stonestreet")
b("Francis Ford Coppola Winery","alexander-valley,sonoma-coast,dry-creek-valley","H","Archimedes Cabernet Sauvignon",100,15000,r"^francis ford coppola",(38.680,-122.888),"Geyserville",
  "The film director's other winery, all spectacle: swimming pool, film props, and the Diamond wines sold everywhere.",lab="Coppola")
b("Rodney Strong Vineyards","russian-river-valley,alexander-valley,chalk-hill,sonoma-coast","H","Alexander's Crown Cabernet Sauvignon",90,9000,r"^rodney strong",(38.573,-122.844),"Healdsburg",
  "Founded by a Broadway dancer, who bottled Sonoma's first single-vineyard Cabernet, Alexander's Crown, in 1974.",lab="Rodney Strong")
b("Korbel","russian-river-valley","H","Natural Brut",18,16000,r"^korbel winery",(38.508,-122.965),"Guerneville",
  "Sparkling wine among the redwoods since 1882, and the country's biggest-selling bottle-fermented brand.")
b("Peter Michael Winery","knights-valley,fort-ross-seaview,oakville","T","Les Pavots",275,200,r"^peter michael",(38.634,-122.675),"Knights Valley",
  "An Englishman's estate on the slopes of Mount Saint Helena, planted from 1983. Les Pavots is the Bordeaux blend; the hillside Chardonnays are as sought after.",lab="Peter Michael")
b("Hanzell Vineyards","moon-mountain,sonoma-valley","L","Estate Pinot Noir",90,60,r"^hanzell",(38.313,-122.462),"Sonoma",
  "Planted in 1953 to Burgundy's grapes, with some of the oldest Pinot Noir and Chardonnay vines in the country. The first to use stainless-steel tanks and new French barrels in California.",lab="Hanzell")
b("Bedrock Wine Co.","sonoma-valley,moon-mountain,contra-costa,lodi,alexander-valley","S","The Bedrock Heritage",55,250,r"^bedrock wine co",(38.293,-122.456),"Sonoma",
  "Morgan Twain-Peterson rescues and bottles 19th-century mixed plantings, starting with Bedrock, a vineyard first planted in 1854 and replanted in 1888.",lab="Bedrock")
b("Benziger Family Winery","sonoma-mountain,sonoma-valley","T","Tribute",100,1500,r"^benziger",(38.361,-122.543),"Glen Ellen",
  "A biodynamic estate in a volcanic bowl on Sonoma Mountain, with tractor tours. Tribute is the estate red.",lab="Benziger")
b("Laurel Glen Vineyard","sonoma-mountain","T","Estate Cabernet Sauvignon",100,35,r"^laurel glen",(38.3625,-122.526),"Glen Ellen",
  "A single Cabernet vineyard at about 300 m on Sonoma Mountain's east side, bottled since 1981. The tasting room is in Glen Ellen.",lab="Laurel Glen")
b("Gundlach Bundschu","sonoma-valley","L","Vintage Reserve",130,300,r"^gundlach bundschu",(38.281,-122.417),"Sonoma",
  "California's oldest family-owned winery: six generations on the Rhinefarm since 1858.")
b("Buena Vista Winery","sonoma-valley,los-carneros","L","Private Reserve Cabernet Sauvignon",75,1200,r"^buena vista winery",(38.2995,-122.422),"Sonoma",
  "California's first premium winery, founded in 1857 by the Hungarian adventurer Agoston Haraszthy, who brought back cuttings of hundreds of European vines.",lab="Buena Vista")
b("Gloria Ferrer","los-carneros","H","Carneros Cuvée",90,1200,r"^gloria ferrer",(38.224,-122.472),"Carneros",
  "The first sparkling-wine house in Carneros, opened in 1986 by the Catalan family behind Freixenet.")
b("The Donum Estate","los-carneros,russian-river-valley,anderson-valley","T","Carneros Estate Pinot Noir",100,60,r"^the donum",(38.231,-122.406),"Carneros",
  "Estate Pinot Noir on the Sonoma side of Carneros, in a park of some sixty large modern sculptures.",lab="Donum")
b("Hirsch Vineyards","fort-ross-seaview","L","San Andreas Fault Pinot Noir",75,60,r"^hirsch winery",(38.570,-123.250),"Fort Ross",
  "David Hirsch planted on this remote ridge in 1980. Its grapes made the names of Williams Selyem, Littorai and others before the family began bottling its own in 2002.",lab="Hirsch")
b("Flowers Vineyards & Winery","fort-ross-seaview,sonoma-coast","T","Sea View Ridge Pinot Noir",110,400,r"^flowers vineyard winery|^flowers vineyard",(38.5495,-123.237),"Fort Ross",
  "Vineyards at Camp Meeting Ridge and Sea View Ridge, planted from 1991, about 3 km from the ocean and above its fog. The tasting room is on Westside Road.",lab="Flowers")
b("Wayfarer","fort-ross-seaview","S","Wayfarer Vineyard Pinot Noir",150,40,r"^wayfarer vineyard",(38.617,-123.277),"Fort Ross",
  "One vineyard deep in the coastal hills, planted in 2002 on what had been an organic farm.")
b("Fort Ross Vineyard","fort-ross-seaview","V","Reserve Pinot Noir",80,60,r"^fort ross vineyard",(38.507,-123.190),"Fort Ross",
  "The vineyard nearest the ocean in the AVA, with a tasting room in the redwoods and a rare Pinotage.")
b("Peay Vineyards","west-sonoma-coast,sonoma-coast","S","Pomarium Pinot Noir",85,60,r"zzz",(38.72,-123.37),"Annapolis",
  "A cold hilltop near Annapolis, 6 km from the sea, in Sonoma's far north-west corner. Pinot Noir, Chardonnay and Syrah.",lab="Peay",at=(38.6920,-123.3350))
b("Cobb Wines","west-sonoma-coast,sonoma-coast","S","Coastlands Vineyard Pinot Noir",95,25,r"^cobb wines",(38.398,-122.998),"Occidental",
  "Ross Cobb's light, long-lived Pinot Noirs, from his family's Coastlands vineyard above Occidental and a few neighbours.",lab="Cobb")
# ================= Mendocino and Lake
b("Navarro Vineyards","anderson-valley,mendocino","V","Estate Dry Gewürztraminer",30,480,r"^navarro vineyards",(39.096,-123.482),"Philo",
  "Dry Gewürztraminer, Pinot Noir and grape juice, sold mostly to people who have visited. Some of the best value in California.",lab="Navarro")
b("Roederer Estate","anderson-valley","L","L'Ermitage Brut",75,1200,r"^roederer estate",(39.109,-123.499),"Philo",
  "Champagne Louis Roederer's American estate, planted from 1982. All its own grapes; L'Ermitage is among the finest sparkling wines made here.",aka=["L'Ermitage"])
b("Husch Vineyards","anderson-valley,mendocino","V","Knoll Pinot Noir",42,450,r"^husch vineyards",(39.107,-123.502),"Philo",
  "Anderson Valley's first winery, 1971, in a farm of small wooden buildings.",lab="Husch")
b("Goldeneye","anderson-valley","T","Gowan Creek Vineyard Pinot Noir",90,250,r"^goldeneye$",(39.058,-123.433),"Philo",
  "Duckhorn's Pinot Noir estate, begun in 1996.")
b("Handley Cellars","anderson-valley,mendocino","V","Estate Pinot Noir",45,120,r"^handley",(39.120,-123.516),"Philo",
  "Founded in 1982 by Milla Handley, one of the first women in the state to own and run her winery.",lab="Handley")
b("Scharffenberger Cellars","anderson-valley","V","Brut Excellence",25,400,r"^scharffenberger",(39.067,-123.442),"Philo",
  "Traditional-method sparkling wine at an everyday price, since 1981.",lab="Scharffenberger")
b("Drew Family Cellars","mendocino-ridge,anderson-valley,yorkville-highlands","S","Field Selections Pinot Noir",65,40,r"^drew winery",(39.134,-123.648),"Elk",
  "A family on an old apple farm above the fog, 5 km from the sea. Fine, wild-tasting Pinot Noir and Syrah.",lab="Drew")
b("Parducci Wine Cellars","mendocino","V","True Grit Reserve Petite Sirah",28,2500,r"^parducci",(39.201,-123.213),"Ukiah",
  "Mendocino's oldest working winery, since 1932, now carbon neutral and run on solar and wind.",lab="Parducci")
b("Bonterra Organic Estates","mendocino","H","The McNab",60,24000,r"^fetzer vineyards",(38.989,-123.099),"Hopland",
  "The former Fetzer Vineyards, which turned much of Mendocino organic. Bonterra is the country's best-known wine from organic grapes.",aka=["Fetzer","Bonterra"],lab="Bonterra")
b("Frey Vineyards","redwood-valley,mendocino","V","Biodynamic Zinfandel",22,1100,r"^frey vineyards",(39.309,-123.223),"Redwood Valley",
  "America's first certified organic winery, 1980, making wine without added sulphites.",lab="Frey")
b("Brassfield Estate","high-valley,clear-lake","T","Eruption",30,500,r"^brassfield",(39.046,-122.710),"High Valley",
  "A large estate on volcanic ground round an extinct cone in High Valley.",lab="Brassfield")
b("Hawk and Horse Vineyards","red-hills-lake","S","Estate Cabernet Sauvignon",75,30,r"^hawk and horse",(38.865,-122.624),"Lower Lake",
  "A biodynamic mountain vineyard and cattle ranch at about 670 m, full of volcanic glass.",lab="Hawk and Horse")
b("Langtry Farms","guenoc-valley","T","Tephra Ridge Vineyard Cabernet Sauvignon",50,400,r"^langtry farms vineyard",(38.736,-122.528),"Middletown",
  "The actress Lillie Langtry bought the ranch in 1888 and swore to make 'the greatest claret in the country'. Her house is still there.",aka=["Guenoc"],lab="Langtry")
# ================= Santa Cruz Mountains and the Bay
b("Ridge Vineyards","santa-cruz-mountains,dry-creek-valley,alexander-valley,paso-robles,sonoma-valley","L","Monte Bello",275,1000,r"^ridge vineyards",(37.306,-122.13),"Cupertino",
  "On a limestone ridge at up to 800 m above Silicon Valley, with an 1880s cellar. Monte Bello, a Cabernet blend in American oak at modest alcohol, came fifth in Paris in 1976 and first when the same wines were tasted again thirty years later. Its second winery at Lytton Springs, in Dry Creek Valley, makes the old-vine Zinfandels.",aka=["Monte Bello","Lytton Springs"],lab="Ridge",at=(37.3055,-122.1290))
b("Mount Eden Vineyards","santa-cruz-mountains,edna-valley","L","Estate Chardonnay",85,200,r"^mount eden",(37.265,-122.080),"Saratoga",
  "Planted by Martin Ray in the 1940s at about 600 m over Saratoga. An austere Chardonnay that lives for decades, with Pinot Noir and Cabernet beside it.",aka=["Martin Ray"],lab="Mount Eden")
b("Rhys Vineyards","santa-cruz-mountains,anderson-valley,mt-harlan","S","Horseshoe Vineyard Pinot Noir",110,110,r"^rhys",(37.284,-122.149),"Los Gatos",
  "Kevin Harvey began with a few vines in his garden and now has some of the most closely studied small sites in the state, on shale and sandstone.",lab="Rhys")
b("Thomas Fogarty Winery","santa-cruz-mountains","T","Rapley Trail Pinot Noir",75,140,r"^thomas fogarty winery",(37.343,-122.220),"Woodside",
  "A heart surgeon's vineyard on Skyline Boulevard at about 600 m, planted from 1978, with a view over the whole bay.",lab="Thomas Fogarty")
b("Big Basin Vineyards","santa-cruz-mountains,gabilan-mountains","S","Rattlesnake Rock Syrah",70,60,r"^big basin",(37.182,-122.160),"Boulder Creek",
  "Steep, dry-farmed Rhône and Burgundy grapes beside the redwood state park.",lab="Big Basin")
b("Kathryn Kennedy Winery","santa-cruz-mountains","S","Estate Cabernet Sauvignon",150,18,r"^kathryn kennedy",(37.277,-122.038),"Saratoga",
  "In 1973 a housewife planted Cabernet to keep her land from being built over. One small, dark, mountain Cabernet.",lab="Kathryn Kennedy")
b("Windy Oaks Estate","santa-cruz-mountains,arroyo-seco,san-benito","S","Schultze Family Vineyard Pinot Noir",65,60,r"^windy oaks winery",(37.018,-121.761),"Corralitos",
  "Pinot Noir from the ocean side of the mountains, on a ridge above Monterey Bay.",lab="Windy Oaks")
b("Wente Vineyards","livermore-valley,arroyo-seco","H","The Nth Degree Chardonnay",85,7000,r"^wente vineyards estate",(37.665,-121.726),"Livermore",
  "The country's oldest continuously family-owned winery, since 1883. Most American Chardonnay descends from vines the family selected.",lab="Wente")
b("Concannon Vineyard","livermore-valley","H","Reserve Petite Sirah",35,6000,r"^concannon",(37.667,-121.740),"Livermore",
  "Founded in 1883. Bottled the first varietal Petite Sirah in the country, from 1961, and gave the state its 'Concannon' Cabernet clones.",lab="Concannon")
b("Steven Kent Winery","livermore-valley","T","Lineage",185,60,r"^the steven kent",(37.6765,-121.719),"Livermore",
  "Steven Kent Mirassou, of an old winemaking family, set out to show Livermore could make great Cabernet.",aka=["Lineage"],lab="Steven Kent")
b("Guglielmo Winery","santa-clara-valley","V","Private Reserve Zinfandel",35,350,r"^guglielmo winery",(37.146,-121.634),"Morgan Hill",
  "A family winery from 1925, one of the last of Santa Clara's many.",lab="Guglielmo")
b("Wooden Valley Winery","suisun-valley","V","Petite Sirah",28,250,r"^wooden valley",(38.277,-122.113),"Suisun Valley",
  "The Lanza family has grown grapes here since 1932, for itself and for many bigger names.",lab="Wooden Valley")
# ================= Monterey and San Benito
b("Calera","mt-harlan,san-benito","L","Jensen Vineyard Pinot Noir",120,420,r"^calera wine company",(36.739,-121.371),"Mt. Harlan",
  "Josh Jensen searched California for limestone, found it beside an old lime kiln on Mt. Harlan, and planted in 1975. Jensen, Selleck, Reed, Mills, de Villiers and Ryan are bottled apart. The winery is down on Cienega Road.",aka=["Calera Wine Company"])
b("Chalone Vineyard","chalone,monterey","L","Estate Chardonnay",45,300,r"zzz",(36.48,-121.25),"Soledad",
  "Alone on a dry, limestone bench under the Pinnacles, with vines from 1919. Its 1974 Chardonnay came third in Paris in 1976.",lab="Chalone",at=(36.4675,-121.2364))
b("Pisoni Vineyards","santa-lucia-highlands","L","Pisoni Estate Pinot Noir",120,12,r"^pisoni vineyards",(36.519,-121.460),"Gonzales",
  "Gary Pisoni drove into the hills in 1982 and planted Pinot Noir where there was no water. His grapes go to a dozen wineries; the family keeps a little for itself (and for its Lucia label).",aka=["Lucia"],lab="Pisoni",at=(36.3425,-121.3662))
b("Talbott Vineyards","santa-lucia-highlands,monterey","T","Sleepy Hollow Vineyard Chardonnay",50,1200,r"^robert talbott|^talbott",(36.497,-121.503),"Salinas",
  "A necktie maker's family winery, built on the cold Sleepy Hollow vineyard at the north end of the Highlands.",aka=["Robert Talbott"],lab="Talbott")
b("Hahn Family Wines","santa-lucia-highlands,arroyo-seco,monterey","V","SLH Pinot Noir",35,4500,r"^hahn estate",(36.379,-121.384),"Soledad",
  "One of the biggest growers in the Highlands, and the family that petitioned for the AVA. Reliable and not dear.",lab="Hahn")
b("Morgan Winery","santa-lucia-highlands,monterey","T","Double L Vineyard Pinot Noir",68,480,r"^morgan offices",(36.6635,-121.640),"Salinas",
  "Since 1982. Double L, at the cool north end of the Highlands, was the area's first certified organic vineyard.",lab="Morgan")
b("ROAR Wines","santa-lucia-highlands","S","Garys' Vineyard Pinot Noir",75,85,r"^roar wines",(36.455,-121.461),"Soledad",
  "The Franscioni family's own wine from the vineyards they farm: Rosella's, Sierra Mar and Garys', shared with Gary Pisoni.",lab="ROAR")
b("Wrath Wines","santa-lucia-highlands,monterey","T","San Saba Vineyard Pinot Noir",55,85,r"^wrath wines$",(36.409,-121.386),"Soledad",
  "The San Saba vineyard at the foot of the Highlands, and small lots from the slopes above.",lab="Wrath")
b("Bernardus","carmel-valley,santa-lucia-highlands","T","Marinus",60,480,r"^bernardus winery",(36.479,-121.731),"Carmel Valley",
  "A Dutch racing driver's estate. Marinus is the Bordeaux blend from the Marinus vineyard in the warm upper Carmel Valley.",aka=["Marinus"],at=(36.4052,-121.6542))
b("Eden Rift Vineyards","cienega-valley,san-benito","S","Terraces Pinot Noir",55,60,r"^eden rift",(36.7475,-121.391),"Cienega Valley",
  "One of the oldest wine estates in the state, planted from 1849, with Zinfandel vines of 1906, a stone's throw from the San Andreas fault.",lab="Eden Rift")
# ================= Paso Robles and San Luis Obispo
b("Justin Vineyards & Winery","adelaida,paso-robles","L","Isosceles",85,4000,r"^justin vineyards winery",(35.655,-120.901),"Paso Robles",
  "A banker planted in the remote hills west of Paso in 1981. Isosceles, a Cabernet blend, put the area on wine lists; Trilateral is the Rhône-style blend.",aka=["Justin","Isosceles","Trilateral"],lab="Justin")
b("DAOU Vineyards","adelaida,paso-robles","T","Soul of a Lion Cabernet Sauvignon",150,7000,r"^daou vineyards",(35.642,-120.784),"Paso Robles",
  "Two brothers born in Lebanon bought a mountain at about 670 m in 2007, on the site of the pioneering Hoffman Mountain Ranch. Soul of a Lion is the top Cabernet; the Paso Robles bottling is a national best-seller.",aka=["Soul of a Lion","Daou"],lab="DAOU")
b("Saxum Vineyards","willow-creek,adelaida,paso-robles","S","James Berry Vineyard",200,55,r"^saxum",(35.577,-120.780),"Paso Robles",
  "Justin Smith makes Rhône blends from his family's James Berry vineyard, a chalky slope full of whale bones. The 2007 was Wine Spectator's wine of the year.",aka=["James Berry"],lab="Saxum")
b("Tablas Creek Vineyard","adelaida","L","Esprit de Tablas",70,400,r"^tablas creek",(35.636,-120.860),"Paso Robles",
  "The Perrin family of Château de Beaucastel and their importer Robert Haas chose this limestone in 1989, and brought in vine cuttings from Châteauneuf-du-Pape that now grow all over the state.",aka=["Esprit de Tablas"],lab="Tablas Creek")
b("L'Aventure","willow-creek","T","Estate Cuvée",150,95,r"laventure winery|^l aventure|aventure winery",(35.590,-120.743),"Paso Robles",
  "Stephan Asseo left Saint-Émilion to blend Syrah, Cabernet and Petit Verdot, which he couldn't do there.")
b("Booker Vineyard","willow-creek","T","Oublié",110,130,r"^booker vineyard",(35.578,-120.739),"Paso Robles",
  "Powerful Rhône-style reds from steep limestone, planted from 2001.",lab="Booker")
b("Linne Calodo","willow-creek","S","Problem Child",95,50,r"^linne calodo",(35.556,-120.764),"Paso Robles",
  "Named after the limestone clay soil of the west side. Blends of Zinfandel, Syrah and Mourvèdre.")
b("Denner Vineyards","willow-creek","T","The Ditch Digger",95,70,r"^denner",(35.577,-120.793),"Paso Robles",
  "A round, grass-roofed winery dug into a hill, and polished Rhône blends.",lab="Denner")
b("Epoch Estate Wines","york-mountain,willow-creek","T","Authenticity",95,60,r"^epoch",(35.544,-120.827),"York Mountain",
  "In the restored York Mountain Winery of 1882, on land the pianist and Polish prime minister Paderewski planted with Zinfandel.",aka=["Paderewski Vineyard"],lab="Epoch")
b("Halter Ranch","adelaida","T","Ancestor",85,350,r"^halter ranch$",(35.639,-120.854),"Paso Robles",
  "An organic estate in the Adelaida hills round an 1880s farmhouse. Ancestor is named after a huge old oak.")
b("Adelaida Vineyards","adelaida","T","HMR Vineyard Pinot Noir",70,140,r"^adelaida vineyards",(35.646,-120.802),"Paso Robles",
  "Keeps the old Hoffman Mountain Ranch vineyard, with Pinot Noir from 1964 and early Cabernet.",lab="Adelaida")
b("Austin Hope","templeton-gap,paso-robles","H","Austin Hope Cabernet Sauvignon",60,4500,r"^austin hope",(35.588,-120.721),"Templeton",
  "The Hope family began by growing Cabernet for Caymus. Rich Paso Cabernet, and the Treana and Liberty School labels.",aka=["Hope Family Wines","Treana","Liberty School"])
b("Peachy Canyon Winery","willow-creek,paso-robles","V","Old School House Zinfandel",40,600,r"^peachy canyon winery",(35.580,-120.719),"Templeton",
  "Zinfandel from the west side since 1988, with an 1886 schoolhouse for a tasting room.",lab="Peachy Canyon")
b("Eberle Winery","geneseo,paso-robles","L","Estate Cabernet Sauvignon",55,350,r"^eberle winery",(35.650,-120.628),"Paso Robles",
  "Gary Eberle, a football player turned winemaker, planted California's first commercial Syrah of modern times in the 1970s.",lab="Eberle")
b("J. Lohr","estrella,arroyo-seco,paso-robles,st-helena,monterey","H","Signature Cabernet Sauvignon",100,22000,r"^j lohr vineyards wines",(35.691,-120.641),"Paso Robles",
  "Large family company with Cabernet in Paso Robles and Chardonnay in Arroyo Seco. The Seven Oaks Cabernet is one of the state's safest buys.",aka=["Seven Oaks"])
b("Talley Vineyards","arroyo-grande,edna-valley","L","Rosemary's Vineyard Pinot Noir",85,300,r"^talley vineyards",(35.179,-120.524),"Arroyo Grande",
  "Vegetable farmers since 1948 who planted Chardonnay and Pinot Noir on the slopes in 1982. Rincon and Rosemary's are the single vineyards.",lab="Talley")
b("Alban Vineyards","edna-valley,slo-coast","S","Reva Syrah",150,60,r"^alban vineyards",(35.175,-120.540),"Edna Valley",
  "The first American vineyard planted only to Rhône grapes, from 1989. Its Viognier cuttings and Syrah shaped the whole movement.",lab="Alban")
b("Chamisal Vineyards","edna-valley,slo-coast","T","Califa Chardonnay",55,350,r"^chamisal",(35.194,-120.570),"Edna Valley",
  "The first vines in Edna Valley, 1973. Chardonnay and Pinot Noir, part of it fermented in steel.",lab="Chamisal")
b("Tolosa Winery","edna-valley,slo-coast","T","Primera Pinot Noir",100,350,r"^tolosa",(35.231,-120.625),"Edna Valley",
  "Pinot Noir and Chardonnay from cool vineyards within a few kilometres of the sea.",lab="Tolosa")
# ================= Santa Barbara County
b("Au Bon Climat","santa-maria-valley,santa-ynez-valley,sta-rita-hills","L","Knox Alexander Pinot Noir",55,480,r"^au bon climat",(34.919,-120.298),"Santa Maria",
  "Jim Clendenen, who died in 2021, made balanced, Burgundian Chardonnay and Pinot Noir from 1982, whatever the fashion. The winery stands in the Bien Nacido vineyard.",aka=["ABC"])
b("Bien Nacido Estate","santa-maria-valley,sta-rita-hills","T","Bien Nacido Estate Pinot Noir",75,60,r"^bien nacido vineyards",(34.8955,-120.286),"Santa Maria",
  "The Miller family planted Bien Nacido from 1973. Its name has appeared on hundreds of other wineries' labels; since 2007 also on its own.",lab="Bien Nacido")
b("Foxen","santa-maria-valley,santa-ynez-valley,sta-rita-hills,happy-canyon","T","Bien Nacido Block Eight Pinot Noir",75,120,r"^foxen vineyard and winery",(34.820,-120.230),"Foxen Canyon",
  "Two friends started in a blacksmith's shop on a cattle ranch in 1985.",aka=["Foxen Vineyard & Winery"])
b("Cambria Estate Winery","santa-maria-valley","H","Julia's Vineyard Pinot Noir",35,1500,r"^cambria winery",(34.877,-120.259),"Santa Maria",
  "Large, cool estate vineyard on the bench opposite Bien Nacido. Julia's Pinot Noir and Katherine's Chardonnay are easy to find.",lab="Cambria")
b("Presqu'ile Winery","santa-maria-valley","T","Presqu'ile Vineyard Pinot Noir",60,100,r"^presquile winery",(34.854,-120.371),"Santa Maria",
  "A Gulf Coast family planted here in 2007, on sand about 25 km from the sea. Pinot Noir, Syrah and a sharp Sauvignon Blanc.",lab="Presqu'ile")
b("Sanford Winery","sta-rita-hills","L","Sanford & Benedict Vineyard Pinot Noir",80,350,r"^sanford winery",(34.6088,-120.3286),"Lompoc",
  "Richard Sanford and Michael Benedict planted the first Pinot Noir here in 1971 after a search with a thermometer. That vineyard is still the heart of the winery.",lab="Sanford")
b("Sea Smoke","sta-rita-hills","T","Ten Pinot Noir",150,170,r"^sea smoke cellars",(34.664,-120.466),"Lompoc",
  "Biodynamic, south-facing slopes on the Santa Ynez river, named after the fog. Dark, lavish Pinot Noir. The cellar is in Lompoc.")
b("Melville Winery","sta-rita-hills","T","Terraces Pinot Noir",75,200,r"^melville vineyards winery",(34.666,-120.331),"Lompoc",
  "The Melville family planted in 1997 on Highway 246 and uses only its own grapes, much of it fermented with the stems. Sandy's, Rancho Nuevo and Indigène are single blocks; Inox is a Chardonnay without oak.",aka=["Melville","Melville Vineyards and Winery"],lab="Melville")
b("Brewer-Clifton","sta-rita-hills","T","Machado Pinot Noir",90,140,r"^brewer clifton",(34.643,-120.456),"Lompoc",
  "Founded in 1996 to bottle Sta. Rita Hills vineyard by vineyard, with whole bunches in the vat.")
b("Babcock Winery","sta-rita-hills","V","Grand Cuvée Pinot Noir",50,180,r"^babcock",(34.667,-120.335),"Lompoc",
  "One of the first families in the hills, from 1978.",lab="Babcock")
b("Domaine de la Côte","sta-rita-hills","S","La Côte Pinot Noir",150,30,r"^domaine de la cote",(34.642,-120.440),"Lompoc",
  "Sashi Moorman and the sommelier Rajat Parr's tiny, close-planted parcels on a ridge 11 km from the sea.")
b("Zaca Mesa Winery","santa-ynez-valley","L","Black Bear Block Syrah",75,250,r"^zaca mesa",(34.772,-120.133),"Foxen Canyon",
  "Planted the county's first Syrah in 1978, and trained many of its winemakers.",lab="Zaca Mesa")
b("Fess Parker Winery","santa-ynez-valley,sta-rita-hills,santa-maria-valley","H","Rodney's Vineyard Syrah",55,900,r"^fess parker winery",(34.743,-120.119),"Foxen Canyon",
  "The actor who played Davy Crockett planted here in 1989. Syrah, Chardonnay and Pinot Noir.",lab="Fess Parker")
b("Beckmen Vineyards","ballard-canyon,los-olivos","T","Purisima Mountain Vineyard Syrah",65,190,r"^beckmen",(34.647,-120.110),"Los Olivos",
  "Purisima Mountain, a biodynamic hill at the top of Ballard Canyon, gives Syrah and Grenache.",lab="Beckmen")
b("Stolpman Vineyards","ballard-canyon","T","Angeli Syrah",80,350,r"^stolpman vineyards",(34.665,-120.114),"Los Olivos",
  "Limestone slopes in Ballard Canyon, farmed without irrigation. Its La Cuadrilla blend shares profits with the vineyard crew.",lab="Stolpman")
b("Jonata","ballard-canyon,santa-ynez-valley","T","El Desafio de Jonata",150,60,r"^jonata ranch",(34.673,-120.164),"Ballard Canyon",
  "Screaming Eagle's owner planted Cabernet and Syrah on pure sand here from 2000, against all advice.")
b("Brander Vineyard","los-olivos","V","Au Naturel Sauvignon Blanc",45,170,r"^the brander",(34.657,-120.098),"Los Olivos",
  "Since 1975, and known above all for Sauvignon Blanc, in half a dozen styles.",lab="Brander")
b("Grassini Family Vineyards","happy-canyon","T","Articondo",95,60,r"^grassini family vineyards and winery",(34.614,-120.009),"Happy Canyon",
  "Cabernet blends and Sauvignon Blanc from the warm eastern end of the valley.",lab="Grassini")
b("Star Lane Vineyard","happy-canyon","T","Star Lane Cabernet Sauvignon",75,120,r"^star lane vineyard$",(34.672,-119.990),"Happy Canyon",
  "High, own-rooted Cabernet on the slopes of Happy Canyon.",lab="Star Lane")
# ================= Sierra Foothills
b("Domaine de la Terre Rouge","shenandoah-valley,fiddletown,sierra-foothills","T","Ascent Syrah",90,250,r"^terre rouge",(38.521,-120.823),"Plymouth",
  "Bill Easton's two labels: Terre Rouge for Rhône grapes, Easton for Zinfandel and Barbera. Mountain Syrah with real finesse.",aka=["Easton"],lab="Terre Rouge")
b("Sobon Estate","shenandoah-valley,fiddletown","V","Rocky Top Zinfandel",25,600,r"^sobon estate",(38.5325,-120.7555),"Plymouth",
  "In the old D'Agostini winery of 1856, one of the first in the state. Organic Zinfandel at friendly prices.",lab="Sobon")
b("Andis Wines","shenandoah-valley","V","Original Grandpère Vineyard Zinfandel",50,120,r"^andis wines$",(38.522,-120.818),"Plymouth",
  "A modern winery with an old treasure: the Original Grandpère vineyard, Zinfandel planted in 1869.",lab="Andis")
b("Scott Harvey Wines","shenandoah-valley,napa-valley","T","Vineyard 1869 Zinfandel",65,120,r"^scott harvey winery",(38.518,-120.823),"Plymouth",
  "A foothill native known for Barbera and for the state's oldest documented Zinfandel vineyard, planted in 1869.",lab="Scott Harvey")
b("Boeger Winery","el-dorado","V","Barbera",25,240,r"^boeger winery",(38.743,-120.775),"Placerville",
  "Reopened winemaking in El Dorado in 1972, on a Gold Rush homestead.",lab="Boeger")
b("Lava Cap Winery","el-dorado","V","Reserve Barbera",38,200,r"^lava cap",(38.7515,-120.7405),"Placerville",
  "Volcanic soil at about 800 m on Apple Hill.",lab="Lava Cap")
b("Holly's Hill Vineyards","el-dorado","V","Patriarche",38,70,r"^hollys hill",(38.676,-120.697),"Placerville",
  "Rhône grapes only, at about 800 m, with cuttings from Tablas Creek.",lab="Holly's Hill")
b("Skinner Vineyards","fair-play,el-dorado","S","Eighteen Sixty-One",40,60,r"^skinner vineyards winery",(38.588,-120.664),"Fair Play",
  "The family found that a Scottish forebear had run a winery nearby in 1861, and planted Rhône grapes in his honour.",lab="Skinner")
b("Clos Saron","north-yuba","S","Home Vineyard Pinot Noir",65,10,r"^clos saron",(39.338,-121.268),"Oregon House",
  "Gideon Beinstock's tiny, wild, almost untreated wines from the hills of Yuba County.")
# ================= Lodi and the Delta
b("Michael David Winery","lodi,mokelumne-river","H","Lust Zinfandel",55,7000,r"^michael david winery$",(38.116,-121.372),"Lodi",
  "The Phillips family, growers in Lodi since the 1860s. Loud labels (Earthquake, Freakshow) and generous Zinfandel and Petite Sirah.",aka=["Earthquake","Freakshow"],lab="Michael David")
b("Klinker Brick Winery","lodi,mokelumne-river,jahant","V","Old Ghost Old Vine Zinfandel",40,1000,r"^klinker brick",(38.124,-121.216),"Lodi",
  "Named after the dark, over-baked bricks of Lodi's old houses. Zinfandel from vines 40 to 120 years old.",lab="Klinker Brick")
b("Lucas Winery","mokelumne-river,lodi","S","ZinStar Vineyard Zinfandel",55,12,r"^lucas winery",(38.148,-121.334),"Lodi",
  "David Lucas has made a fresh, early-picked Zinfandel from his 1933 vineyard since 1978.",lab="Lucas")
b("Bokisch Vineyards","clements-hills,lodi,borden-ranch","V","Terra Alta Vineyard Albariño",24,130,r"^bokisch vineyards",(38.157,-121.097),"Clements Hills",
  "Spanish grapes, organically grown, by a family with Catalan roots.",lab="Bokisch")
b("LangeTwins Family Winery","jahant,lodi,clarksburg","V","Centennial Zinfandel",40,1200,r"^langetwins",(38.204,-121.297),"Acampo",
  "Fifth-generation growers and leaders in Lodi's sustainable farming rules.",lab="LangeTwins")
b("Acquiesce Winery","mokelumne-river,lodi","S","Grenache Blanc",32,30,r"^acquiesce",(38.188,-121.180),"Acampo",
  "White wine only, from Rhône grapes and without oak, in the heart of red Lodi.",lab="Acquiesce")
b("Woodbridge by Robert Mondavi","lodi","H","Cabernet Sauvignon",9,60000,r"^woodbridge winery",(38.155,-121.246),"Acampo",
  "Robert Mondavi, who grew up in Lodi, bought a co-op here in 1979 to make everyday wine. Supermarket wine by the million.",lab="Woodbridge")
b("Bogle Vineyards","clarksburg,lodi","H","Phantom",20,28000,r"^bogle vineyards$",(38.381,-121.589),"Clarksburg",
  "Six generations farming in the Delta. Petite Sirah, Chardonnay and Chenin Blanc that taste better than they cost.",lab="Bogle")
b("Matchbook Wine Company","dunnigan-hills","V","Tinto Rey",22,400,r"^matchbook",(38.761,-121.924),"Zamora",
  "The Giguiere family's Tempranillo, Syrah and Malbec from the dry hills they put on the wine map in the 1980s.",lab="Matchbook")
