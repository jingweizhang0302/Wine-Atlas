# California atlas: the nine regions and their AVAs (American Viticultural Areas), with the wines each is
# known for. Outlines, dates and the AVAs each one lies in come from the UC Davis AVA dataset (see
# process.py); regions, styles, grapes and notes below are our own summary, from general knowledge.
#   A(key, name on the page, name in the dataset, region, parent AVA key or None, styles main first, grapes, note)
#   styles "r" red, "w" white, "p" rosé; grapes "Cabernet Sauvignon, Merlot / Chardonnay" = reds / whites
REGIONS=[("napa","Napa Valley"),("sonoma","Sonoma County"),("north","Mendocino and Lake"),("bay","Santa Cruz Mountains and the Bay"),
         ("monterey","Monterey and San Benito"),("slo","Paso Robles and San Luis Obispo"),("sb","Santa Barbara County"),
         ("sierra","Sierra Foothills"),("valley","Lodi and the Delta")]
# short tons an acre used for the bottle estimates, a typical figure for each region (one ton is about 720 bottles)
TONS={"napa":3.7,"sonoma":3.8,"north":4.2,"bay":2.8,"monterey":5.5,"slo":4.2,"sb":3.2,"sierra":3.0,"valley":7.5}
AVAS=[]
def A(k,n,ds,r,pa,st,gr,note): AVAS.append(dict(k=k,n=n,ds=ds,r=r,pa=pa,st=st,gr=gr,note=note))
# ---------------- Napa Valley
A("napa-valley","Napa Valley","Napa Valley","napa",None,"rw","Cabernet Sauvignon, Merlot, Cabernet Franc, Petit Verdot, Zinfandel, Pinot Noir / Chardonnay, Sauvignon Blanc",
  "California's first AVA (1981), about 48 km long, from San Pablo Bay up to Mount Saint Helena. Hot at the north end, cool near the bay, with fog in the mornings. A wine that blends several of the smaller AVAs is labelled Napa Valley.")
A("los-carneros","Los Carneros","Los Carneros","napa","napa-valley","wr","Pinot Noir, Merlot / Chardonnay",
  "Low hills beside San Pablo Bay, shared with Sonoma County. Cool, windy and foggy, on shallow clay: Chardonnay, Pinot Noir and much of California's traditional-method sparkling wine.")
A("oak-knoll","Oak Knoll District","Oak Knoll District of Napa Valley","napa","napa-valley","rw","Cabernet Sauvignon, Merlot, Cabernet Franc / Chardonnay, Sauvignon Blanc, Riesling",
  "The valley floor just north of Napa city. One of the longest, mildest growing seasons in the valley, so Bordeaux grapes and whites both do well.")
A("yountville","Yountville","Yountville","napa","napa-valley","rw","Cabernet Sauvignon, Merlot, Cabernet Franc / Chardonnay",
  "Cooler than Oakville next door, with gravel fans on the west side. Firm, slow-ageing Cabernet.")
A("stags-leap-district","Stags Leap District","Stags Leap District","napa","napa-valley","r","Cabernet Sauvignon, Merlot, Petit Verdot",
  "A pocket of vineyard under the basalt cliffs on the valley's east side, cooled by air from the bay. Known for supple, fine-grained Cabernet; its 1973 S.L.V. won the red tasting in Paris in 1976.")
A("oakville","Oakville","Oakville","napa","napa-valley","rw","Cabernet Sauvignon, Merlot, Cabernet Franc, Petit Verdot / Sauvignon Blanc, Chardonnay",
  "The middle of the valley and its most expensive ground: the gravel bench of To Kalon on the west, red volcanic hills on the east. Rich, complete Cabernet.")
A("rutherford","Rutherford","Rutherford","napa","napa-valley","rw","Cabernet Sauvignon, Merlot, Cabernet Franc / Sauvignon Blanc",
  "The widest, sunniest part of the valley floor. The gravel bench on the west side gives the earthy, dusty Cabernet locals call 'Rutherford dust'.")
A("st-helena","St. Helena","St. Helena","napa","napa-valley","rw","Cabernet Sauvignon, Merlot, Cabernet Franc, Zinfandel, Petite Sirah / Sauvignon Blanc",
  "Where the valley narrows and the hills reflect the heat. Full, deep Cabernet, and the old home of many of Napa's first wineries.")
A("calistoga","Calistoga","Calistoga","napa","napa-valley","r","Cabernet Sauvignon, Zinfandel, Petite Sirah, Syrah / Sauvignon Blanc",
  "The hot north end of the valley, on volcanic soils, cooled in the afternoon by air through the Chalk Hill gap. Generous Cabernet, Zinfandel and Petite Sirah.")
A("howell-mountain","Howell Mountain","Howell Mountain","napa","napa-valley","r","Cabernet Sauvignon, Merlot, Zinfandel",
  "Above the fog on the east side: the line is drawn at 1,400 feet (427 m). Red volcanic soil and white tuff; dark, tannic, long-lived Cabernet.")
A("spring-mountain","Spring Mountain District","Spring Mountain District","napa","napa-valley","rw","Cabernet Sauvignon, Merlot, Cabernet Franc / Chardonnay, Riesling",
  "Steep, wooded slopes above St. Helena on the Mayacamas range. Small terraced vineyards and firm mountain Cabernet; part of it burned in the 2020 Glass Fire.")
A("diamond-mountain","Diamond Mountain District","Diamond Mountain District","napa","napa-valley","r","Cabernet Sauvignon, Cabernet Franc",
  "The north-west hills above Calistoga, on glassy volcanic soil that gives the mountain its name. Powerful, tannic Cabernet in small amounts.")
A("mount-veeder","Mount Veeder","Mt. Veeder","napa","napa-valley","rw","Cabernet Sauvignon, Merlot, Malbec, Syrah / Chardonnay",
  "The southern Mayacamas, cool and steep, on old seabed rather than volcanic rock. Low yields, structured, savoury Cabernet.")
A("atlas-peak","Atlas Peak","Atlas Peak","napa","napa-valley","r","Cabernet Sauvignon, Merlot, Sangiovese / Chardonnay",
  "High basins in the eastern hills, mostly above the fog, on red volcanic soil. Home of the big Stagecoach vineyard.")
A("coombsville","Coombsville","Coombsville","napa","napa-valley","rw","Cabernet Sauvignon, Merlot, Syrah, Pinot Noir / Chardonnay",
  "A bowl of volcanic hills east of Napa city, an AVA since 2011. Cooler and later than the valley floor, with fresher Cabernet.")
A("chiles-valley","Chiles Valley","Chiles Valley","napa","napa-valley","rw","Zinfandel, Cabernet Sauvignon, Merlot / Sauvignon Blanc",
  "A narrow, high valley in the eastern hills. Cold nights and old Zinfandel.")
A("crystal-springs","Crystal Springs of Napa Valley","Crystal Springs of Napa Valley","napa","napa-valley","r","Cabernet Sauvignon",
  "Napa's newest AVA (2024), a strip of west-facing hillside between St. Helena and Howell Mountain, all of it below the Howell Mountain line.")
A("wild-horse-valley","Wild Horse Valley","Wild Horse Valley","napa","napa-valley","rw","Pinot Noir / Chardonnay",
  "A small, high, windy valley east of Napa city, partly in Solano County. A few hectares of cool-climate vines.")
# ---------------- Sonoma County
A("sonoma-coast","Sonoma Coast","Sonoma Coast","sonoma",None,"rw","Pinot Noir, Syrah / Chardonnay",
  "A very wide area, from the ocean to the edge of Napa, so the name alone says little about the site. The cold ridges by the sea now have their own names, West Sonoma Coast and Fort Ross-Seaview.")
A("west-sonoma-coast","West Sonoma Coast","West Sonoma Coast","sonoma","sonoma-coast","rw","Pinot Noir, Syrah / Chardonnay",
  "The ridges nearest the Pacific, an AVA since 2022. Cold, foggy or just above the fog; taut Pinot Noir and Chardonnay, and peppery Syrah.")
A("fort-ross-seaview","Fort Ross-Seaview","Fort Ross-Seaview","sonoma","west-sonoma-coast","rw","Pinot Noir / Chardonnay",
  "Ridge tops above about 280 m, over the fog, within a few kilometres of the ocean. Sunny but cool; some of California's most sought-after Pinot Noir.")
A("russian-river-valley","Russian River Valley","Russian River Valley","sonoma","sonoma-coast","rw","Pinot Noir, Zinfandel, Syrah / Chardonnay",
  "Fog comes up the river most nights and burns off by midday, so grapes ripen slowly. Pinot Noir and Chardonnay above all, with old-vine Zinfandel on the warmer east side. Goldridge, a fine sandy loam, is the soil growers look for.")
A("green-valley-rrv","Green Valley of Russian River Valley","Green Valley of Russian River Valley","sonoma","russian-river-valley","rw","Pinot Noir / Chardonnay",
  "The coolest, foggiest corner of the Russian River Valley, almost all on Goldridge soil. Pinot Noir, Chardonnay and sparkling wine.")
A("chalk-hill","Chalk Hill","Chalk Hill","sonoma","russian-river-valley","wr","Cabernet Sauvignon, Merlot, Malbec / Chardonnay, Sauvignon Blanc",
  "The warm north-east corner of the Russian River Valley. The pale soil is volcanic ash, not chalk.")
A("alexander-valley","Alexander Valley","Alexander Valley","sonoma",None,"rw","Cabernet Sauvignon, Merlot, Zinfandel, Cabernet Franc / Chardonnay, Sauvignon Blanc",
  "The warm upper Russian River, from Healdsburg to Cloverdale. Soft, ripe Cabernet from the valley floor and firmer wine from the hills to the east.")
A("dry-creek-valley","Dry Creek Valley","Dry Creek Valley","sonoma",None,"rw","Zinfandel, Cabernet Sauvignon, Petite Sirah, Syrah / Sauvignon Blanc",
  "A narrow valley of red, gravelly benches west of Healdsburg, and the reference for Zinfandel, much of it from vines over 80 years old.")
A("rockpile","Rockpile","Rockpile","sonoma",None,"r","Zinfandel, Cabernet Sauvignon, Petite Sirah, Syrah",
  "Steep, rocky ridges above Lake Sonoma, all above 800 feet (244 m). Small crops of dense Zinfandel and Petite Sirah.")
A("knights-valley","Knights Valley","Knights Valley","sonoma",None,"rw","Cabernet Sauvignon, Merlot, Cabernet Franc / Sauvignon Blanc, Chardonnay",
  "Sonoma's warmest AVA, in the hills between Alexander Valley and Calistoga, on volcanic soil. Cabernet country.")
A("sonoma-valley","Sonoma Valley","Sonoma Valley","sonoma",None,"rw","Cabernet Sauvignon, Zinfandel, Pinot Noir, Merlot, Syrah / Chardonnay",
  "The 'Valley of the Moon', between Sonoma Mountain and the Mayacamas. Commercial winemaking in California began here in the 1850s, and some of its field-blend vineyards date from the 1880s.")
A("moon-mountain","Moon Mountain District","Moon Mountain District Sonoma County","sonoma","sonoma-valley","r","Cabernet Sauvignon, Zinfandel, Syrah, Cabernet Franc / Chardonnay",
  "The western slope of the Mayacamas, opposite Mount Veeder, on volcanic soil. Mountain Cabernet and Zinfandel; the old Monte Rosso vineyard is here.")
A("sonoma-mountain","Sonoma Mountain","Sonoma Mountain","sonoma","sonoma-valley","rw","Cabernet Sauvignon, Pinot Noir, Zinfandel / Chardonnay",
  "Slopes above Glen Ellen, over the fog, facing the morning sun. Fine-boned Cabernet on the east side, Pinot Noir on the cooler west.")
A("bennett-valley","Bennett Valley","Bennett Valley","sonoma","sonoma-valley","rw","Merlot, Syrah, Pinot Noir / Chardonnay, Sauvignon Blanc",
  "A small, cool valley south-east of Santa Rosa, open to the sea wind through a gap in the hills. Merlot and Syrah.")
A("fountaingrove","Fountaingrove District","Fountaingrove District","sonoma",None,"rw","Cabernet Sauvignon, Merlot, Syrah / Chardonnay",
  "Volcanic hills north-east of Santa Rosa, between Chalk Hill and the Napa line.")
A("petaluma-gap","Petaluma Gap","Petaluma Gap","sonoma","sonoma-coast","rw","Pinot Noir, Syrah / Chardonnay",
  "The break in the coast range that lets the ocean wind through. The AVA is drawn by wind speed; thick-skinned, late Pinot Noir and Syrah.")
A("pine-mountain","Pine Mountain-Cloverdale Peak","Pine Mountain-Cloverdale Peak","sonoma",None,"r","Cabernet Sauvignon, Cabernet Franc, Merlot, Malbec",
  "Small mountain vineyards, mostly above 490 m, on the line between Sonoma and Mendocino counties.")
# ---------------- Mendocino and Lake
A("mendocino","Mendocino","Mendocino","north",None,"rw","Zinfandel, Petite Sirah, Carignan, Cabernet Sauvignon, Pinot Noir / Chardonnay, Sauvignon Blanc",
  "The southern third of the county: warm inland valleys round Ukiah with old Zinfandel, Carignan and Petite Sirah, and cool ones toward the coast. More of its vineyard is organic than almost anywhere in the state.")
A("anderson-valley","Anderson Valley","Anderson Valley","north","mendocino","rw","Pinot Noir / Chardonnay, Gewürztraminer, Pinot Gris, Riesling",
  "A narrow valley that runs down to the Pacific at Navarro, colder and wetter toward the sea. Pinot Noir, Alsace whites and some of the state's best sparkling wine.")
A("yorkville-highlands","Yorkville Highlands","Yorkville Highlands","north","mendocino","rw","Pinot Noir, Cabernet Franc, Merlot, Syrah / Sauvignon Blanc",
  "Thin, rocky soils in the hills between Anderson Valley and Cloverdale. Warm days, cold nights; Williams Selyem's Weir vineyard is the famous name.")
A("mendocino-ridge","Mendocino Ridge","Mendocino Ridge","north","mendocino","r","Pinot Noir, Zinfandel, Syrah",
  "Only the ridge tops above 1,200 feet (366 m), islands over the sea fog, count as this AVA, so its vineyards are scattered points. Old Zinfandel and newer Pinot Noir.")
A("redwood-valley","Redwood Valley","Redwood Valley","north","mendocino","rw","Zinfandel, Petite Sirah, Cabernet Sauvignon, Carignan / Chardonnay",
  "Red-soil benches north of Ukiah, a little cooler than the valleys to the south.")
A("potter-valley","Potter Valley","Potter Valley","north","mendocino","wr","Pinot Noir / Chardonnay, Sauvignon Blanc, Riesling",
  "The highest and coldest-night valley of inland Mendocino, mostly white grapes sold to wineries elsewhere.")
A("mcdowell-valley","McDowell Valley","McDowell Valley","north","mendocino","r","Syrah, Grenache, Petite Sirah",
  "A tiny, gravelly valley east of Hopland with some of California's oldest Syrah.")
A("cole-ranch","Cole Ranch","Cole Ranch","north","mendocino","rw","Cabernet Sauvignon, Merlot, Pinot Noir / Riesling",
  "The smallest AVA in the United States, about 75 ha in all, with a single vineyard.")
A("eagle-peak","Eagle Peak Mendocino County","Eagle Peak Mendocino County","north",None,"r","Pinot Noir / Chardonnay",
  "Hills west of Redwood Valley, with sea air through the gaps. A handful of vineyards.")
A("comptche","Comptche","Comptche","north",None,"r","Pinot Noir",
  "A clearing in the redwoods above the Mendocino coast, an AVA since 2024, with a few hectares of Pinot Noir.")
A("clear-lake","Clear Lake","Clear Lake","north",None,"rw","Cabernet Sauvignon, Merlot, Zinfandel, Petite Sirah / Sauvignon Blanc",
  "The country round California's largest natural lake. Vines start at about 400 m, so days are bright and nights cold. Sauvignon Blanc from the flat land, Cabernet from the red volcanic hills.")
A("red-hills-lake","Red Hills Lake County","Red Hills Lake County","north","clear-lake","r","Cabernet Sauvignon, Petit Verdot, Syrah",
  "Red, stony volcanic soil on the slopes of Mount Konocti, full of obsidian. Lake County's best-known Cabernet.")
A("big-valley","Big Valley District","Big Valley District-Lake County","north","clear-lake","wr","Cabernet Sauvignon, Merlot / Sauvignon Blanc",
  "Old lake bed on the south-west shore, the county's Sauvignon Blanc heartland.")
A("kelsey-bench","Kelsey Bench","Kelsey Bench-Lake County","north","clear-lake","rw","Zinfandel, Cabernet Franc, Merlot / Sauvignon Blanc",
  "A gravelly red bench above Big Valley.")
A("high-valley","High Valley","High Valley","north","clear-lake","rw","Cabernet Sauvignon, Zinfandel, Petite Sirah / Sauvignon Blanc",
  "A cool, high basin above the north-east shore, mostly over 500 m, on volcanic soil.")
A("upper-lake-valley","Upper Lake Valley","Upper Lake Valley","north","clear-lake","wr","Zinfandel, Cabernet Sauvignon / Sauvignon Blanc",
  "The valley at the north end of the lake, an AVA since 2022.")
A("long-valley-lake","Long Valley","Long Valley-Lake County","north",None,"r","Cabernet Sauvignon, Zinfandel",
  "A narrow valley east of the lake, an AVA since 2023.")
A("guenoc-valley","Guenoc Valley","Guenoc Valley","north",None,"rw","Cabernet Sauvignon, Petite Sirah, Petit Verdot / Sauvignon Blanc",
  "The first AVA drawn for a single owner's land (1981), once the actress Lillie Langtry's ranch.")
# ---------------- Santa Cruz Mountains and the Bay
A("santa-cruz-mountains","Santa Cruz Mountains","Santa Cruz Mountains","bay",None,"rw","Pinot Noir, Cabernet Sauvignon, Syrah / Chardonnay",
  "Small vineyards scattered over a wooded range between Silicon Valley and the sea, from about 120 m up to 800 m. The bay side ripens Cabernet, as at Monte Bello; the ocean side is for Pinot Noir and Chardonnay.")
A("ben-lomond","Ben Lomond Mountain","Ben Lomond Mountain","bay","santa-cruz-mountains","rw","Pinot Noir / Chardonnay, Riesling",
  "A ridge above the fog north-west of Santa Cruz, with a few small vineyards on sandy soil.")
A("santa-clara-valley","Santa Clara Valley","Santa Clara Valley","bay",None,"rw","Cabernet Sauvignon, Merlot, Zinfandel, Grenache / Chardonnay",
  "Now mostly Silicon Valley; the vineyards that remain are at the south end, round Gilroy and Morgan Hill.")
A("san-ysidro","San Ysidro District","San Ysidro District","bay","santa-clara-valley","wr","Merlot, Pinot Noir / Chardonnay",
  "A small, breezy pocket east of Gilroy.")
A("pacheco-pass","Pacheco Pass","Pacheco Pass","bay","santa-clara-valley","rw","Cabernet Sauvignon, Zinfandel / Chardonnay",
  "A small, windy valley on the road from Gilroy to the Central Valley.")
A("livermore-valley","Livermore Valley","Livermore Valley","bay",None,"rw","Cabernet Sauvignon, Petite Sirah, Merlot, Cabernet Franc / Chardonnay, Sauvignon Blanc, Sémillon",
  "Gravelly ground east of San Francisco Bay, cooled through the hills each evening. Most of California's Chardonnay descends from vines the Wente family grew here, and Concannon sold the first varietal Petite Sirah.")
A("lamorinda","Lamorinda","Lamorinda","bay",None,"r","Cabernet Sauvignon, Pinot Noir, Syrah / Chardonnay",
  "Small hillside plots, many of them behind houses, in Lafayette, Moraga and Orinda. The state's crop survey maps none of them, because each is so small.")
A("contra-costa","Contra Costa","Contra Costa","bay",None,"r","Zinfandel, Carignan, Mourvèdre / Chardonnay",
  "The sands of the Sacramento Delta round Oakley and Antioch: own-rooted Zinfandel, Carignan and Mourvèdre planted from the 1880s on, now surrounded by houses. An AVA since 2024.")
A("suisun-valley","Suisun Valley","Suisun Valley","bay",None,"rw","Petite Sirah, Cabernet Sauvignon, Zinfandel / Sauvignon Blanc, Chardonnay",
  "Napa's neighbour to the east, on richer soil. Petite Sirah is the speciality.")
A("green-valley-solano","Solano County Green Valley","Solano County Green Valley","bay",None,"rw","Cabernet Sauvignon, Merlot, Pinot Noir / Chardonnay",
  "A small valley just east of Napa city, between Suisun Valley and the Napa hills.")
# ---------------- Monterey and San Benito
A("monterey","Monterey","Monterey","monterey",None,"wr","Pinot Noir, Merlot, Cabernet Sauvignon, Syrah / Chardonnay, Riesling",
  "The Salinas Valley, a wind tunnel open to Monterey Bay. Cold and foggy at the north end, hot at the south; mostly large vineyards on the valley floor, and more Chardonnay than anything else.")
A("santa-lucia-highlands","Santa Lucia Highlands","Santa Lucia Highlands","monterey","monterey","rw","Pinot Noir, Syrah / Chardonnay",
  "Terraces above the Salinas Valley on the slopes of the Santa Lucia range, facing the morning sun, with sea wind every afternoon. Dark, full Pinot Noir and rich Chardonnay.")
A("arroyo-seco","Arroyo Seco","Arroyo Seco","monterey","monterey","wr","Pinot Noir, Merlot / Chardonnay, Riesling",
  "The mouth of the Arroyo Seco canyon, paved with fist-sized 'Greenfield potatoes'. Chardonnay and Riesling.")
A("san-bernabe","San Bernabe","San Bernabe","monterey","monterey","rw","Merlot, Syrah, Cabernet Sauvignon / Chardonnay, Riesling",
  "One vast vineyard property south of King City, on wind-blown sand.")
A("san-lucas","San Lucas","San Lucas","monterey","monterey","rw","Cabernet Sauvignon, Merlot / Chardonnay, Sauvignon Blanc",
  "Warm days and cold nights in the southern Salinas Valley.")
A("hames-valley","Hames Valley","Hames Valley","monterey","monterey","r","Cabernet Sauvignon, Petite Sirah, Tempranillo",
  "The southern, hottest end of the Salinas Valley, on shale. Bordeaux and Portuguese grapes.")
A("san-antonio-valley","San Antonio Valley","San Antonio Valley","monterey",None,"r","Cabernet Sauvignon, Syrah, Petite Sirah",
  "Ranch country round the old San Antonio mission, warm and remote.")
A("carmel-valley","Carmel Valley","Carmel Valley","monterey",None,"r","Cabernet Sauvignon, Merlot, Pinot Noir / Chardonnay, Sauvignon Blanc",
  "Steep, sunny slopes above the fog in the hills behind Carmel. Cabernet and Merlot, unusually for Monterey.")
A("gabilan-mountains","Gabilan Mountains","Gabilan Mountains","monterey",None,"rw","Pinot Noir / Chardonnay",
  "The limestone and granite range between the Salinas Valley and San Benito County, an AVA since 2022. Chalone and Mt. Harlan lie inside it.")
A("chalone","Chalone","Chalone","monterey","gabilan-mountains","wr","Pinot Noir, Syrah / Chardonnay, Pinot Blanc, Chenin Blanc",
  "A dry bench at about 550 m below the Pinnacles, on limestone and decomposed granite, with vines from 1919.")
A("mt-harlan","Mt. Harlan","Mt. Harlan","monterey","gabilan-mountains","rw","Pinot Noir / Chardonnay, Viognier",
  "Calera's mountain: Josh Jensen planted here from 1975 because it had the limestone he had seen in Burgundy. At about 670 m, one of the highest, coolest vineyards in the state.")
A("san-benito","San Benito","San Benito","monterey",None,"rw","Pinot Noir, Cabernet Sauvignon, Merlot / Chardonnay",
  "The dry inland valleys south of Hollister, with sea air through the Pajaro gap. Williams Selyem's Vista Verde wines come from here.")
A("cienega-valley","Cienega Valley","Cienega Valley","monterey","san-benito","rw","Pinot Noir, Zinfandel, Cabernet Sauvignon / Chardonnay",
  "A canyon at the foot of the Gabilans, right on the San Andreas fault. Vines since the 1850s.")
A("lime-kiln-valley","Lime Kiln Valley","Lime Kiln Valley","monterey","cienega-valley","r","Mourvèdre, Zinfandel, Carignan",
  "A side valley of Cienega with old lime quarries and old Mourvèdre.")
A("paicines","Paicines","Paicines","monterey","san-benito","rw","Pinot Noir, Merlot, Cabernet Sauvignon / Chardonnay",
  "Broad ranch land south of Hollister: warm days, cold nights, large vineyards.")
# ---------------- Paso Robles and San Luis Obispo
A("paso-robles","Paso Robles","Paso Robles","slo",None,"r","Cabernet Sauvignon, Zinfandel, Syrah, Petite Sirah, Merlot, Grenache, Mourvèdre / Chardonnay, Roussanne",
  "Hot days and cold nights, often 25°C apart. Cabernet leads, with Rhône grapes and old Zinfandel. In 2014 it was divided into eleven districts, from the cool, limestone west to the warm, dry east.")
A("adelaida","Adelaida District","Adelaida District","slo","paso-robles","r","Cabernet Sauvignon, Syrah, Grenache, Mourvèdre, Zinfandel / Roussanne, Grenache Blanc",
  "The high north-west hills, on chalky limestone, up to about 700 m. Rhône blends and powerful Cabernet.")
A("willow-creek","Willow Creek District","Paso Robles Willow Creek District","slo","paso-robles","r","Syrah, Grenache, Mourvèdre, Cabernet Sauvignon, Zinfandel",
  "Steep limestone hills with sea wind through the Templeton Gap. Small estates and some of California's most admired Rhône-style reds.")
A("templeton-gap","Templeton Gap District","Templeton Gap District","slo","paso-robles","r","Zinfandel, Cabernet Sauvignon, Syrah",
  "The break in the coast range that lets the afternoon sea wind in. Old Zinfandel round Templeton.")
A("el-pomar","El Pomar District","El Pomar District","slo","paso-robles","r","Cabernet Sauvignon, Syrah, Merlot, Zinfandel",
  "Rolling country east of Templeton, still cooled by the wind through the gap.")
A("santa-margarita","Santa Margarita Ranch","Santa Margarita Ranch","slo","paso-robles","rw","Cabernet Sauvignon, Merlot, Syrah / Chardonnay, Sauvignon Blanc",
  "The southernmost and wettest district, essentially one vineyard on an old mission ranch.")
A("san-miguel","San Miguel District","San Miguel District","slo","paso-robles","r","Cabernet Sauvignon, Merlot, Syrah",
  "Warm terraces along the Salinas River in the north.")
A("estrella","Estrella District","Paso Robles Estrella District","slo","paso-robles","r","Cabernet Sauvignon, Petite Sirah, Merlot, Syrah",
  "The big, warm plain of the Estrella River, with more vines than any other district.")
A("geneseo","Geneseo District","Paso Robles Geneseo District","slo","paso-robles","r","Cabernet Sauvignon, Petite Sirah, Merlot",
  "Raised, gravelly terraces east of the town, where many of the modern vineyards began in the 1970s.")
A("creston","Creston District","Creston District","slo","paso-robles","r","Cabernet Sauvignon, Merlot, Syrah",
  "High rolling land in the south-east, a little cooler than the plain.")
A("highlands","Highlands District","Paso Robles Highlands District","slo","paso-robles","r","Cabernet Sauvignon, Merlot, Petite Sirah",
  "The far south-east: high, dry and with the biggest swing between day and night.")
A("san-juan-creek","San Juan Creek","San Juan Creek","slo","paso-robles","r","Cabernet Sauvignon, Petite Sirah, Merlot",
  "The hot, dry eastern edge, mostly large vineyards for bigger wineries.")
A("york-mountain","York Mountain","York Mountain","slo",None,"r","Pinot Noir, Syrah, Zinfandel, Tempranillo",
  "A cool, wet pocket at the top of the coast range, 11 km from the sea, with its own AVA beside Paso Robles.")
A("slo-coast","San Luis Obispo Coast","San Luis Obispo Coast","slo",None,"wr","Pinot Noir, Syrah / Chardonnay, Albariño",
  "The 'SLO Coast', a strip within about 10 km of the Pacific, an AVA since 2022. Among the coolest vineyards in California.")
A("edna-valley","Edna Valley","Edna Valley","slo","slo-coast","wr","Pinot Noir, Syrah / Chardonnay, Albariño",
  "A valley that opens straight to Morro Bay, on dark marine clay. A very long, even season; Chardonnay first.")
A("arroyo-grande","Arroyo Grande Valley","Arroyo Grande Valley","slo","slo-coast","rw","Pinot Noir, Zinfandel, Syrah / Chardonnay",
  "Cool and foggy near the sea, warm enough for 1880s Zinfandel at the top end.")
# ---------------- Santa Barbara County
A("santa-maria-valley","Santa Maria Valley","Santa Maria Valley","sb",None,"wr","Pinot Noir, Syrah / Chardonnay",
  "A funnel open to the Pacific, foggy and windy, so cool that grapes hang into October. Chardonnay and Pinot Noir; Bien Nacido is the famous vineyard.")
A("santa-ynez-valley","Santa Ynez Valley","Santa Ynez Valley","sb",None,"rw","Syrah, Cabernet Sauvignon, Pinot Noir, Grenache / Sauvignon Blanc, Chardonnay",
  "The coast range runs east to west here, so sea air reaches far inland and each mile east is warmer: Pinot Noir near the ocean, Syrah in the middle, Cabernet at the far end.")
A("sta-rita-hills","Sta. Rita Hills","Sta. Rita Hills","sb","santa-ynez-valley","rw","Pinot Noir, Syrah / Chardonnay",
  "The cold western end of the Santa Ynez Valley, with chalky, diatom-rich soil. Intense, saline Pinot Noir and Chardonnay. Spelled 'Sta.' to avoid confusion with Santa Rita in Chile.")
A("ballard-canyon","Ballard Canyon","Ballard Canyon","sb","santa-ynez-valley","r","Syrah, Grenache / Roussanne, Viognier",
  "A north-south canyon of sand and limestone, and the only AVA in the country built round Syrah.")
A("los-olivos","Los Olivos District","Los Olivos District","sb","santa-ynez-valley","rw","Cabernet Sauvignon, Cabernet Franc, Syrah, Grenache / Sauvignon Blanc",
  "A flat, gravelly terrace round Los Olivos and Santa Ynez. Sauvignon Blanc and Bordeaux and Rhône reds.")
A("happy-canyon","Happy Canyon of Santa Barbara","Happy Canyon of Santa Barbara","sb","santa-ynez-valley","rw","Cabernet Sauvignon, Merlot, Cabernet Franc / Sauvignon Blanc",
  "The warm eastern end, on red serpentine soil. Cabernet and barrel-fermented Sauvignon Blanc.")
A("alisos-canyon","Alisos Canyon","Alisos Canyon","sb",None,"r","Syrah, Grenache / Viognier",
  "A small canyon between Los Alamos and Foxen Canyon, an AVA since 2020. Syrah.")
# ---------------- Sierra Foothills
A("sierra-foothills","Sierra Foothills","Sierra Foothills","sierra",None,"r","Zinfandel, Syrah, Barbera, Petite Sirah, Cabernet Sauvignon / Viognier",
  "Gold Rush country: eight counties of granite and volcanic hills, with Zinfandel planted since the 1850s and small family wineries.")
A("shenandoah-valley","California Shenandoah Valley","California Shenandoah Valley","sierra","sierra-foothills","r","Zinfandel, Barbera, Syrah, Sangiovese",
  "Rolling granite-sand country at about 450 m in Amador County. Ripe, spicy old-vine Zinfandel; some vines go back to 1869.")
A("fiddletown","Fiddletown","Fiddletown","sierra","sierra-foothills","r","Zinfandel, Syrah",
  "Higher and cooler than Shenandoah Valley next door. Old Zinfandel.")
A("el-dorado","El Dorado","El Dorado","sierra","sierra-foothills","rw","Zinfandel, Cabernet Sauvignon, Syrah, Barbera / Viognier, Riesling",
  "Vineyards from about 370 m to over 900 m, some of the highest in the state, often with winter snow.")
A("fair-play","Fair Play","Fair Play","sierra","el-dorado","r","Zinfandel, Syrah, Petite Sirah, Barbera",
  "Granite hills between about 600 and 900 m in the south of El Dorado County.")
A("north-yuba","North Yuba","North Yuba","sierra","sierra-foothills","rw","Syrah, Cabernet Sauvignon, Pinot Noir / Riesling, Sémillon",
  "A remote ridge in Yuba County. Most of its vines were planted by the Renaissance estate from the 1970s.")
# ---------------- Lodi and the Delta
A("lodi","Lodi","Lodi","valley",None,"rw","Zinfandel, Cabernet Sauvignon, Petite Sirah, Merlot, Cinsault, Carignan / Chardonnay, Sauvignon Blanc, Albariño",
  "California's biggest wine district by vineyard, with more old-vine Zinfandel than anywhere else, some of it from the 1880s. Hot days, and a cool evening breeze from the Delta. Seven smaller AVAs were drawn inside it in 2006.")
A("mokelumne-river","Mokelumne River","Mokelumne River","valley","lodi","rw","Zinfandel, Cinsault, Carignan, Cabernet Sauvignon / Chardonnay",
  "Lodi's old core, on deep, sandy soil that kept phylloxera out, so many old vines are on their own roots.")
A("clements-hills","Clements Hills","Clements Hills","valley","lodi","rw","Zinfandel, Tempranillo, Petite Sirah, Cabernet Sauvignon / Albariño",
  "Hillier and stonier ground to the south-east. Spanish grapes do well.")
A("borden-ranch","Borden Ranch","Borden Ranch","valley","lodi","r","Cabernet Sauvignon, Petite Sirah, Zinfandel, Malbec",
  "Red clay and cobbles in the east. Firm reds.")
A("jahant","Jahant","Jahant","valley","lodi","rw","Merlot, Zinfandel, Cabernet Sauvignon / Chardonnay",
  "Pink sandy soil just north of the Mokelumne River.")
A("alta-mesa","Alta Mesa","Alta Mesa","valley","lodi","r","Cabernet Sauvignon, Zinfandel, Merlot",
  "A flat clay tableland in the north, warmer and later.")
A("sloughhouse","Sloughhouse","Sloughhouse","valley","lodi","r","Cabernet Sauvignon, Zinfandel, Petite Sirah",
  "The warmest corner of Lodi, reaching to the foothills.")
A("cosumnes-river","Cosumnes River","Cosumnes River","valley","lodi","w","Pinot Noir / Chardonnay, Pinot Gris, Sauvignon Blanc",
  "The coolest part of Lodi, low and close to the Delta. White grapes.")
A("clarksburg","Clarksburg","Clarksburg","valley",None,"wr","Petite Sirah, Pinot Noir, Cabernet Sauvignon / Chenin Blanc, Chardonnay, Pinot Gris",
  "Delta islands and sloughs south-west of Sacramento, on clay, cooled by the evening breeze. Known for dry Chenin Blanc.")
A("merritt-island","Merritt Island","Merritt Island","valley","clarksburg","wr","Petite Sirah, Merlot / Chenin Blanc, Chardonnay",
  "One island in the Delta, inside Clarksburg.")
A("dunnigan-hills","Dunnigan Hills","Dunnigan Hills","valley",None,"rw","Syrah, Tempranillo, Cabernet Sauvignon, Malbec / Chardonnay",
  "Low, dry hills north-west of Sacramento.")
A("river-junction","River Junction","River Junction","valley",None,"w","/ Chardonnay",
  "A small, cool pocket where the San Joaquin and Stanislaus rivers meet. Mostly Chardonnay for one large winery.")
A("tracy-hills","Tracy Hills","Tracy Hills","valley",None,"rw","Syrah, Cabernet Sauvignon, Petite Sirah / Chardonnay",
  "Dry alluvial slopes on the inland side of the Diablo Range.")
