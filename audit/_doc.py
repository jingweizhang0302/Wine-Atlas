import io
p='/home/claude/cote-dor-producers.md'; s=io.open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:70]); s=s.replace(a,b)
rep('— **Version 31** (audited build, 13 Nov 2026).','— **Version 32** (14 Nov 2026: climats ranked within each village).')
rep('**16,363 ha · 833,234 hl · 565 mapped climats · 703 listed crus','**16,363 ha · 833,234 hl · 562 mapped climats · 703 listed crus')
rep('- **Map** — **565 climats at their real surveyed outlines** (39 grand cru + 526 premier cru)','- **Map** — **562 climats at their real surveyed outlines** (39 grand cru + 523 premier cru; 565 before three outlines borrowed from a neighbouring village were removed — see the ranking section)')
rep('''## 2. Real-tile map (downloadable, opens locally)''','''## Climats ranked within each village (14 November 2026)
Request: "rank the premier cru and grand cru climats within each village by overall quality since not all premier cru and grand cru are created equal."

**What was built.** Every grand cru and premier cru is placed in one of three ranks inside its own village and level — *First rank*, *Second rank*, *Third rank* — or left *Not ranked* when too little is published to place it. 715 climats across 30 villages: 120 first, 295 second, 224 third, 76 unranked. Eleven premier crus carry a ★ ("widely held to be of grand cru standard"): Clos Saint-Jacques, Les Amoureuses, Cros Parantoux, Aux Malconsorts, Les Saints-Georges, Les Rugiens Bas, Meursault Perrières, Puligny Le Cailleret and Les Pucelles, Montée de Tonnerre. A level with a single climat (Clos de Vougeot, Criots-Bâtard-Montrachet) is not ranked; it carries a note instead.

**Why tiers and not 1-to-N.** No official ranking exists inside a level, and published opinion only ever names the top of a village. A strict order of Montagny's 49 or Chassagne's 55 would be invented. Order *within* a rank is display order and means little below the first rank.

**How sure each part is — say this when quoting it.**
- *First rank, well-documented villages*: follows published opinion (sources below). Gevrey, Chambolle, Vosne, Nuits, Beaune, Pommard, Volnay, Meursault, Puligny, Chassagne, Saint-Aubin, Chablis, Mercurey, Givry, Montagny, Fixin; the grands crus of Morey and Corton.
- *Second and third ranks everywhere*: the atlas's own reading of reputation. Almost nothing is published below the top.
- *"Soft" villages* (`RSOFT`): nothing fetched ranks their premier crus at all, so even the first rank is the atlas's reading, and the card says so in place of the standard line. Marsannay, Morey (premier crus), Vougeot, Ladoix, Aloxe-Corton (premier crus), Savigny, Monthélie, Auxey-Duresses, Blagny, Santenay, Maranges, Rully, Pouilly-Fuissé.
- Pouilly-Fuissé's premier crus date from 2020 and Decanter's profile says outright that no settled order exists; Marsannay's date from 2026.

**Where it shows.**
- *Village cards*: each level is split into one list per rank under a pip label (●●● / ●●○ / ●○○ / ○○○). Separate `ul.clist[data-rank]` lists, **not** heading rows inside one list — the grower panel is placed by counting cells in its own list, and a full-width heading would throw the count off. A foot line under the lists states how far to trust the order for that village.
- *Notes*: `RNOTE` gives a one-line reason for about fifty climats (shown under the name and in the map panel). Facts only.
- *Map*: fill opacity encodes rank (`.cellg.q3/q2/q1/q0`), with a legend entry. The climat panel gains a "Standing in <village>" row; the village panel names its first rank.

**Sources for the first rank.** Decanter: Stephen Brook (premier crus of grand cru quality, 2019), Andy Howard MW (best vineyards, 2019), Benjamin Lewin MW (price-based hierarchy), Charles Curtis MW (underrated premier crus, 2025; Mercurey 2024; Pouilly-Fuissé 2021), Clive Coates MW and James Lawther MW on the Chalonnaise, the 2017 Beaune feature. Berry Bros & Rudd guides (white Burgundy appellations, Beaune, Volnay, the Aloxe/Pernand/Savigny/Pommard pages). Burgundy Report village profiles (Morey 2008, Nuits 2012, Chassagne 2006). Lavalle 1855 **second-hand** via Grand Cru Direct and Winehog — the book was not read. iDealwine, Jeroboams, FRW, Polaner's Côte de Beaune primer, Millebuis for Montagny. Links are in the page's footnotes.

**Research gaps.** BBR's individual village pages could not be reached (the index pages carry no links to them and three guessed URLs failed), so Santenay, Maranges, Monthélie, Auxey and Ladoix have no fetched source at all. Wikipedia's climat tables did not extract. Web-fetch subagents share a rate limit: five of seven died mid-run with a 429 and had to be resumed with `SendMessage` after the reset — they kept their fetched context, so resuming is far cheaper than respawning.

### Defects found and fixed along the way
1. **Map panel showed the wrong grand cru's figures.** The old lookup took the first row whose name the climat's name *began with*: Chambertin-Clos de Bèze was shown with Chambertin's 13.2 ha, Corton-Charlemagne with Corton's area. `climRow(f)` now matches exact → accent- and hyphen-blind (`ckey`) → article-blind (`cart`) → longest prefix (grands crus only, for Corton's named plots).
2. **47 premier crus showed no note on the map** because the outlines and the card lists spell names differently (Clos St-Jacques / Clos Saint-Jacques, Les Grands Épenots / Epenots, En Champans / Champans). Same fix, plus `CKALIAS` for five that differ in substance (Clos de l'Arlot → Clos Arlot, Aux Corvées → Clos des Corvées, …).
3. **Climats buried under other outlines could not be clicked.** Drawing premier crus first and grands crus on top, each in source order, hid the smaller of any two overlapping outlines: Vougeot's four premier crus under the Clos de Vougeot polygon, Clos de Tavannes under Les Gravières, Grandes Ruchottes under La Grande Montagne, Charmes-Chambertin under Mazoyères, Corton-Charlemagne under Charlemagne — 25 in all. `drawOrder()` now draws largest first; ties (outlines the source repeats under several names) put the highest-ranked on top; `UNDER` keeps Charlemagne beneath Corton-Charlemagne. Nine names still share an outline with another (Fourchaume and its four satellites, Charmes/Mazoyères, three Chablis pairs): the panel says so (`sharedOutline`).
4. **Three outlines were borrowed from the next village** (`MISFILED`, removed from `RF`): Mercurey "Clos de Paradis" is Givry's Le Paradis — drawn 4 km from the nearest Mercurey vineyard and dragging Mercurey's extent down to Givry; Volnay "Les Grands Champs" is Auxey's; Pernand "Les Basses Vergelesses" is Savigny's (1.4 ha on the map; Pernand's own is 18). Found by looking for identical outlines filed under two villages and comparing distance to each village's other climats. 1 map unit ≈ 185 m. The earlier >12 km centroid check could not catch these.
5. **"Clos Arlot" showed no grower** in the card because the register calls it Clos de l'Arlot; `growersFor` now tries the alias when a row comes up empty.

**Known remaining gaps in the card lists** (source gaps, not matching bugs): Lavaut Saint-Jacques, Aux Raignots, Beaune Clos de l'Ecu and Les Epenotes, Puligny Clavaillon, Chassagne Les Embazées and Chablis's Chapelot / Pied d'Aloup / Côte de Bréchain show no grower.

## 2. Real-tile map (downloadable, opens locally)''')
rep('''`node audit/apply.js && node audit/apply2.js && node audit/apply3.js`''','''`node audit/apply.js && node audit/apply2.js && node audit/apply3.js && node audit/apply4.js`''')
rep('''- **To change a producer or a wine, edit `newdata.js` and re-run all three**''','''- `apply4.js` — the ranking: reads `audit/rankdata.js` (`RANK`, `RNOTE`, `RCAVEAT`, `RSOFT`) and `audit/inject-rank.js` (the page code, kept as a plain file so it needs no escaping), plus the map fixes above. **It refuses to build** if any climat in the card lists is missing from `RANK`, listed twice, or named in `RANK` but not in the lists. To move a climat, edit `rankdata.js`.
- **To change a producer or a wine, edit `newdata.js` and re-run all four**''')
rep('''- Regression suite, all green on Version 31: `realtest`, `sticktest`, `lbltest`, `cardtest`, `jumptest`, `pintest`, `bgtest`, `searchtest`, `feedbacktest`, `regiontest`, `charttest`, `domtest`, `scrollanchor`, `toptest`, `modaltest`, `staytest`.''',
'''- `ranktest.js` — rank data integrity, card grouping and labels, the well-attested first ranks, map shading, nothing wholly buried, the three stray outlines gone, and the map panel **through real clicks** (Clos de Bèze shows 14.7 ha, Clos St-Jacques is matched and starred, Charmes-Chambertin can be clicked at all). Green on Version 32; fails on Version 31.
- `jumptest`, `bgtest` and `searchtest` were changed for the new structure: they now find a climat's list from its button rather than assuming one premier cru list per card, and compare the drawn count with `RF.length` rather than a literal 565.
- Regression suite, all green on Version 32: `realtest`, `sticktest`, `lbltest`, `cardtest`, `jumptest`, `pintest`, `bgtest`, `searchtest`, `feedbacktest`, `regiontest`, `charttest`, `domtest`, `scrollanchor`, `toptest`, `modaltest`, `staytest`, `ranktest`, plus `audit/audittest.js`.
- Version 32 checked on the published page: Gevrey's lists grouped by rank, the map shaded, and a real click on Clos de Bèze showing "Standing in Gevrey-Chambertin — First rank". **A republish can be served stale for a few seconds** — the first load after publishing showed Version 31; reloading with a changed query string showed 32.''')
rep('''- Web research runs through `web-fetch` subagents; plain web search returns links only.''','''- Web research runs through `web-fetch` subagents; plain web search returns links only. They share a rate limit — send them in smaller batches, and resume a cut-off one with `SendMessage` instead of respawning it.''')
rep('Last updated 2026-11-13, after the audit (Version 31).','Last updated 2026-11-14, after the climat ranking (Version 32).')
io.open(p,'w',encoding='utf-8').write(s); print(len(s))
