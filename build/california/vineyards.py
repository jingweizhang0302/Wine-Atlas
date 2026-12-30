# California atlas: famous named vineyards, drawn as small diamonds.
# v(name, AVA, how placed, (lat, lon), grapes, wineries in producers.py that bottle it, note)
#   how placed: "map" = the vineyard or its winery is named on OpenStreetMap / Overture there, or on Monterey County's ranch map;
#               "near" = our own approximate position (moved to the nearest mapped vines);
#               "ava" = only its AVA is known to us, so the marker stands in the AVA and says so
# `own` lists wineries in this atlas; others are named in the note. Notes are our own, from general knowledge;
# the facts about Williams Selyem's vineyards are from its own vineyard pages (read 30 Dec 2026).
V=[]
def v(name,ava,how,at,gr,own,note): V.append(dict(n=name,ava=ava,how=how,at=at,gr=gr,own=own,note=note))
# ---------------- Napa
v("To Kalon","oakville","map",(38.4330,-122.4165),"Cabernet Sauvignon, Sauvignon Blanc",["Robert Mondavi Winery","Opus One","MacDonald Vineyards","Paul Hobbs Winery"],
  "The gravel fan west of Oakville, first planted by Hamilton Crabb in 1868 and named from the Greek for 'the beautiful'. Robert Mondavi, Beckstoffer, Opus One and the MacDonald family each own part. Probably the best-known vineyard in America.")
v("Martha's Vineyard","oakville","near",(38.4262,-122.4135),"Cabernet Sauvignon",["Heitz Cellar"],
  "The May family's vineyard at the foot of the western hills, bottled by Heitz since 1966, the first Napa Cabernet to carry a vineyard's name.")
v("Money Road Ranch","oakville","near",(38.4560,-122.3930),"Cabernet Sauvignon, Merlot, Sangiovese",["Gargiulo Vineyards"],
  "Gargiulo's 16 ha ranch at the north edge of Oakville, bought in 1992, beside the Rutherford line.")
v("575 OVX","oakville","map",(38.4540,-122.3673),"Cabernet Sauvignon, Cabernet Franc",["Gargiulo Vineyards"],
  "The vineyard round the Gargiulo winery on Oakville Cross Road, bought in 2000.")
v("Branding Iron","oakville","ava",None,"Cabernet Sauvignon",["Nickel & Nickel"],"A block of about 3 ha in western Oakville, bottled on its own by Nickel & Nickel.")
v("Quicksilver","rutherford","ava",None,"Cabernet Sauvignon",["Nickel & Nickel"],"About 10 ha in Rutherford, bottled on its own by Nickel & Nickel.")
v("Beckstoffer Georges III","rutherford","near",(38.4685,-122.3975),"Cabernet Sauvignon",[],
  "Part of the vineyard Georges de Latour bought for Beaulieu; Andy Beckstoffer now sells its Cabernet to a long list of small labels.")
v("Bosché","rutherford","near",(38.4610,-122.4330),"Cabernet Sauvignon, Merlot",["Freemark Abbey"],"A small block on the Rutherford bench, bottled by Freemark Abbey since 1970.")
v("Beckstoffer Dr. Crane","st-helena","near",(38.4925,-122.4665),"Cabernet Sauvignon",["Paul Hobbs Winery"],
  "Gravelly ground at the south edge of St. Helena, first planted by Dr. George Belden Crane in 1858.")
v("Kronos","st-helena","map",(38.4850,-122.4474),"Cabernet Sauvignon",["Corison Winery"],"Old, low-yielding Cabernet behind the Corison winery, among the oldest in the valley.")
v("Hayne","st-helena","near",(38.4955,-122.4560),"Zinfandel, Petite Sirah, Cabernet Sauvignon",["Turley Wine Cellars","Nickel & Nickel"],"Century-old, head-trained Zinfandel on the valley floor by St. Helena.")
v("Fay","stags-leap-district","near",(38.4010,-122.3275),"Cabernet Sauvignon",["Stag's Leap Wine Cellars"],
  "Nathan Fay planted the first Cabernet in Stags Leap here in 1961. Tasting his homemade wine made Warren Winiarski buy next door. Gives the perfume in Cask 23.")
v("S.L.V.","stags-leap-district","near",(38.3970,-122.3250),"Cabernet Sauvignon",["Stag's Leap Wine Cellars"],
  "The original Stag's Leap Vineyard, planted in 1970; its 1973 won the Paris tasting from three-year-old vines. Gives the structure in Cask 23.")
v("Three Palms","calistoga","map",(38.5769,-122.5223),"Merlot",["Duckhorn Vineyards"],"A fan of volcanic stones washed out of Dutch Henry Canyon, with three palm trees. Merlot since the 1970s.")
v("Eisele Vineyard","calistoga","map",(38.5848,-122.5546),"Cabernet Sauvignon, Syrah, Sauvignon Blanc",["Eisele Vineyard Estate"],"A cobbled fan under the Palisades, sheltered on three sides.")
v("Stagecoach","atlas-peak","map",(38.4367,-122.2968),"Cabernet Sauvignon, Merlot, Syrah",[],
  "The largest vineyard in the Napa hills, over 240 ha of red, rocky ground at 270 to 550 m. Dozens of wineries buy from it.")
v("Hyde","los-carneros","map",(38.2611,-122.3190),"Chardonnay, Pinot Noir, Syrah, Merlot",["Hyde de Villaine","Ramey Wine Cellars","Kistler Vineyards","Aubert Wines"],
  "Larry Hyde's vineyard, planted from 1979 beside the Carneros highway, and one of the best addresses for Chardonnay in the state.")
v("Hudson","los-carneros","map",(38.2660,-122.3658),"Chardonnay, Syrah, Merlot",["Kistler Vineyards","Aubert Wines"],"Lee Hudson's ranch of small, varied blocks in the Carneros hills.")
# ---------------- Sonoma
v("Rochioli River Block","russian-river-valley","map",(38.5320,-122.8630),"Pinot Noir",["J. Rochioli","Williams Selyem"],
  "Blocks on the flat by the river, on the Rochioli ranch. Williams Selyem has bought Rochioli grapes since 1980 and labels this one Rochioli Riverblock.")
v("Rochioli West Block","russian-river-valley","map",(38.5310,-122.8672),"Pinot Noir",["J. Rochioli"],"The oldest Pinot Noir at Rochioli, planted in 1968 to 69 on the bench by the road.")
v("Allen","russian-river-valley","map",(38.5290,-122.8712),"Pinot Noir, Chardonnay",["Williams Selyem"],"Next door to Rochioli on Westside Road, and the other vineyard behind Williams Selyem's fame. Seven blocks.")
v("Bacigalupi","russian-river-valley","map",(38.5598,-122.8717),"Pinot Noir, Chardonnay, Zinfandel",["Williams Selyem","Gary Farrell"],
  "Its Chardonnay made up a good part of the 1973 Montelena that won in Paris. Also known for Pinot Noir and a little Zinfandel.")
v("Olivet Lane","russian-river-valley","near",(38.4790,-122.8160),"Pinot Noir, Chardonnay",["Williams Selyem","Merry Edwards Winery"],"The Pellegrini family's 28 ha on West Olivet Road, planted in 1973 in place of apples and plums.")
v("Saitone Ranch","russian-river-valley","map",(38.4698,-122.8178),"Zinfandel, Carignan, mixed blacks",["Williams Selyem"],"Head-trained Zinfandel, Carignan and field-blend vines from the 1890s, near Olivet Road.")
v("Papera","russian-river-valley","near",(38.4720,-122.7960),"Zinfandel",["Williams Selyem","Carlisle Winery & Vineyards"],"Dry-farmed, head-trained Zinfandel planted in 1934 on the plain east of the Laguna de Santa Rosa.")
v("Fanucchi-Wood Road","russian-river-valley","near",(38.4900,-122.7850),"Zinfandel",["Williams Selyem"],"Zinfandel planted about 1890 on sandy loam near Fulton.")
v("Carlisle Vineyard","russian-river-valley","near",(38.4760,-122.8020),"Zinfandel, mixed blacks",["Carlisle Winery & Vineyards","Williams Selyem"],"A mixed planting of 1927 above the Laguna: mostly Zinfandel, with dozens of other grapes among it.")
v("Martaella","russian-river-valley","ava",None,"Pinot Noir",["Williams Selyem"],"About 17 ha of vines on a knoll by the Laguna de Santa Rosa.")
v("Hirsch","fort-ross-seaview","map",(38.5701,-123.2503),"Pinot Noir, Chardonnay",["Hirsch Vineyards","Williams Selyem","Littorai"],"A chain of small ridge-top blocks at about 430 m, planted from 1980, 5 km from the sea. The first famous Pinot Noir of the far coast.")
v("Precious Mountain","fort-ross-seaview","ava",None,"Pinot Noir",["Williams Selyem"],"A small ridge-top vineyard above Fort Ross that has gone to Williams Selyem since 1996.")
v("Coastlands","west-sonoma-coast","map",(38.3976,-122.9983),"Pinot Noir",["Cobb Wines","Williams Selyem"],"The Cobb family's ridge at about 300 m above Occidental.")
v("Gap's Crown","petaluma-gap","near",(38.3180,-122.6330),"Pinot Noir, Chardonnay",[],"A big hillside vineyard in the full wind of the Petaluma Gap, bought in by many of Sonoma's better Pinot houses.")
v("Durell","sonoma-valley","map",(38.2709,-122.5150),"Chardonnay, Pinot Noir, Syrah",["Kistler Vineyards"],"Windy hills at the meeting point of Carneros, Sonoma Valley and the Sonoma Coast.")
v("Sangiacomo","los-carneros","map",(38.2602,-122.4577),"Chardonnay, Pinot Noir",[],"Former pear orchards south of Sonoma town, planted from 1969 by a family that now supplies dozens of wineries.")
v("Monte Rosso","moon-mountain","near",(38.4165,-122.4880),"Zinfandel, Cabernet Sauvignon, Sémillon",[],"Red volcanic terraces at about 300 m, planted in 1886; some of those Zinfandel vines, and Cabernet from the 1930s, are still in production.")
v("Bedrock","sonoma-valley","map",(38.3380,-122.5000),"Zinfandel, Carignan, mixed blacks",["Bedrock Wine Co."],"Planted in 1888 by the mining magnate George Hearst; more than twenty grapes grow together.")
v("Old Hill Ranch","sonoma-valley","map",(38.3486,-122.5081),"Zinfandel, mixed blacks",[],"Dry-farmed field blend near Glen Ellen, planted in the 1880s, on ground that had vines from 1852.")
v("Pagani Ranch","sonoma-valley","near",(38.4000,-122.5290),"Zinfandel, Mourvèdre, Alicante Bouschet",["Ridge Vineyards"],"Mixed old vines from the 1890s to the 1920s beside the highway at Kenwood.")
v("Lytton Springs","dry-creek-valley","map",(38.6592,-122.8858),"Zinfandel, Petite Sirah, Carignan",["Ridge Vineyards"],"Rolling red ground between Dry Creek and Alexander Valley, with field-blend vines from 1901. Ridge has bottled it since 1972 and owns it.")
v("Geyserville","alexander-valley","near",(38.6990,-122.8930),"Zinfandel, Carignan, Petite Sirah",["Ridge Vineyards"],"The Whitton Ranch, on a strip of gravel by the river. Ridge has made its Geyserville here every year since 1966; the 'Old Patch' dates from the 1880s.")
v("Alexander's Crown","alexander-valley","near",(38.6560,-122.8290),"Cabernet Sauvignon",["Rodney Strong Vineyards"],"A knoll planted in 1971, source of Sonoma's first single-vineyard Cabernet.")
# ---------------- Mendocino
v("Weir","yorkville-highlands","ava",None,"Pinot Noir",["Williams Selyem"],"Bill Weir's 6.5 ha of Pinot Noir on a hillside at about 260 to 305 m, best known from Williams Selyem.")
v("Savoy","anderson-valley","near",(39.0850,-123.4680),"Pinot Noir, Chardonnay",["Littorai","Williams Selyem"],"A gently sloping 18 ha vineyard north-west of Philo, planted in 1991.")
v("Ferrington","anderson-valley","near",(39.0350,-123.4050),"Pinot Noir",["Williams Selyem"],"One of the valley's older vineyards, from the 1970s, near Boonville. Williams Selyem has made it since the 1990s.")
# ---------------- Santa Cruz Mountains and the Bay
v("Monte Bello","santa-cruz-mountains","map",(37.3060,-122.1300),"Cabernet Sauvignon, Merlot, Petit Verdot, Chardonnay",["Ridge Vineyards"],
  "Limestone under greenish clay on the ridge above Cupertino, between about 400 and 800 m. Planted in the 1880s, replanted from 1949. One of the coolest places Cabernet ripens in California.")
v("Mount Eden","santa-cruz-mountains","map",(37.2650,-122.0790),"Chardonnay, Pinot Noir, Cabernet Sauvignon",["Mount Eden Vineyards"],"A shale hilltop at about 600 m, planted by Martin Ray in the 1940s. The Mount Eden selection of Chardonnay and Pinot Noir comes from here.")
v("Evangelho","contra-costa","near",(38.0110,-121.7680),"Zinfandel, Carignan, Mourvèdre",["Bedrock Wine Co.","Turley Wine Cellars"],"Own-rooted vines from the 1890s in deep beach sand beside the Antioch bridge.")
# ---------------- Monterey and San Benito
v("Jensen","mt-harlan","ava",None,"Pinot Noir",["Calera"],"The best known of Calera's Mt. Harlan blocks, 5.5 ha on limestone, planted in 1975.")
v("Vista Verde","san-benito","ava",None,"Pinot Noir, Chardonnay, Gewürztraminer",["Williams Selyem"],"The Dyson family's ranch in the dry hills south of Hollister, at about 210 to 300 m. Source of Williams Selyem's San Benito wines, sweet ones included.")
v("Pisoni","santa-lucia-highlands","map",(36.3408,-121.3619),"Pinot Noir, Syrah",["Pisoni Vineyards"],"High granite slopes at the south end of the Highlands, planted from 1982.")
v("Garys'","santa-lucia-highlands","map",(36.4423,-121.4402),"Pinot Noir, Syrah",["ROAR Wines","Kosta Browne"],"A joint venture of two school friends, Gary Pisoni and Gary Franscioni, planted in 1997.")
v("Sleepy Hollow","santa-lucia-highlands","map",(36.4915,-121.5045),"Chardonnay, Pinot Noir",["Talbott Vineyards"],"The cold, windy north end of the Highlands, planted from 1972.")
v("Double L","santa-lucia-highlands","map",(36.4871,-121.4932),"Pinot Noir, Chardonnay, Syrah",["Morgan Winery"],"Morgan's organic home vineyard, the 'double luck' ranch.")
# ---------------- Paso Robles and San Luis Obispo
v("James Berry","willow-creek","map",(35.5774,-120.7797),"Grenache, Mourvèdre, Syrah",["Saxum Vineyards"],"The Smith family's calcareous slope, planted from 1981. Rhône grapes went in on the advice of John Alban.")
v("Hoffman Mountain Ranch","adelaida","near",(35.6440,-120.7960),"Pinot Noir, Cabernet Sauvignon",["Adelaida Vineyards","DAOU Vineyards"],"Dr. Stanley Hoffman's 1960s vineyard, planted with advice from André Tchelistcheff, that first showed Paso Robles could make fine wine.")
v("Pesenti","willow-creek","map",(35.5535,-120.7513),"Zinfandel",["Turley Wine Cellars"],"Head-trained Zinfandel of the 1920s round Turley's Templeton winery.")
v("Rosemary's","arroyo-grande","near",(35.1840,-120.5350),"Pinot Noir, Chardonnay",["Talley Vineyards"],"A shallow, rocky slope beside the Talley family house.")
# ---------------- Santa Barbara
v("Bien Nacido","santa-maria-valley","map",(34.8955,-120.2860),"Chardonnay, Pinot Noir, Syrah",["Bien Nacido Estate","Au Bon Climat","Foxen"],"Planted in 1973 on the terraces of an 1837 land grant. 'Well born': its name has been on more wine labels than almost any vineyard in the world.")
v("Sanford & Benedict","sta-rita-hills","near",(34.6290,-120.3420),"Pinot Noir, Chardonnay",["Sanford Winery","Au Bon Climat"],"North-facing slope on Santa Rosa Road, planted in 1971, the first Pinot Noir in what became the Sta. Rita Hills.")
v("Sea Smoke Vineyard","sta-rita-hills","near",(34.6300,-120.3060),"Pinot Noir",["Sea Smoke"],"South-facing clay hills across the river from Santa Rosa Road, planted from 1999.")
v("Purisima Mountain","ballard-canyon","near",(34.6850,-120.1560),"Syrah, Grenache",["Beckmen Vineyards"],"A limestone hill at up to about 380 m at the top of Ballard Canyon.")
# ---------------- Sierra Foothills and Lodi
v("Original Grandpère","shenandoah-valley","near",(38.5430,-120.7850),"Zinfandel",["Andis Wines","Scott Harvey Wines"],"Zinfandel documented from 1869, thought to be the oldest in the country. The two sides of the vineyard are sold under different names.")
v("Bechthold","mokelumne-river","near",(38.0940,-121.3000),"Cinsault",["Michael David Winery","Turley Wine Cellars"],"Own-rooted Cinsault planted in 1886 in Lodi's sand, thought to be the oldest there is.")
