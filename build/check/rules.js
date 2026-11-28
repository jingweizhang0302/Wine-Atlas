/* The owner's feedback, as checkable rules. Every rule names where it came from (a CHANGELOG
   entry, or the owner's message in the project chat) so a failure can be traced to the request.

   Page families (detected in the page, not by tab name, so new tabs are covered on their own):
     region    a producer map built from the Bordeaux page's code (Bordeaux, Rhône, Loire, Jura,
               and any new region tab such as Piedmont or Rioja). Contract: globals CH, APPS, REG,
               S, infoCh(ci), infoApp(ai), openApp(ai,anim), mapInfo; list #clist [data-go];
               drawer #cdrawer / #dwBody; backnav.js; the shared base map (osm_addon.js).
     burgundy  the imported Burgundy and Chablis pages (infoClimat0, openDom, mapSites).
     overview  the Old World map (window.R regions with a .tab key, #borders).
     list      Wines to Try (no map).
   A tab whose page fits none of these fails rule F00: it must follow one of the contracts.

   `on` lists the families a rule applies to. Adding a rule: give it an id, a source, a plain
   description of what the owner asked for, and its check in check_feedback.js (CHECKS[id]). */
module.exports = [
  { id:'F00', on:['*'], src:'checker', what:'Page loads in the shell without script errors and follows a known page contract' },
  { id:'F01', on:['region','burgundy'], src:'C023 "when you click on these, it should open up the side pane"', what:'Clicking a row in the producer list opens the side drawer with that producer' },
  { id:'F02', on:['region','burgundy','overview'], src:'C009, C024 "extend the map around the regions more", chat 26 Nov "make sure the map fills up the entire map pane"', what:'The map fills the whole map pane, and the base map covers the view at home, fully zoomed out and panned to each edge (no blank ground)' },
  { id:'F03', on:['region'], src:'C018, C019, C025 "can you break out these chateaus?"', what:'No producer is a merged entry ("X & Y") unless it is on the documented cannot-split list' },
  { id:'F04', on:['region','burgundy'], src:'C026, C027 "use the same as the burgundy page with a toggle for auction"', what:'Wine-Searcher links use /1/usa-ca/-/ndpe (California, by-request and in-bond off); the auction box switches them to ndtpe and is shared through localStorage atlas-ws-auction' },
  { id:'F05', on:['region'], src:'C022, C028 "critic\'s score for each of the vintages for each of the bottle"', what:'Producer panels show a critics\' score grid by vintage (or say no scores are published), and at least some producers have scores' },
  { id:'F06', on:['region'], src:'C022', what:'Producer panels show the top wine with WS and CT links, a tier, rough price and bottles a year where known' },
  { id:'F07', on:['overview'], src:'C031, C032 "for the main grapes, color code them white or red or both"', what:'Old World grape chips are coloured white, red or both, with a legend' },
  { id:'F08', on:['region'], src:'chat 26 Nov "label what the common grapes are and style of wine (white, red, rose) and color code them"', what:'Each appellation panel lists its main grapes and wine styles as chips coloured white, red and rosé (markup: data-gcol on grape chips, data-wstyle on style chips)' },
  { id:'F09', on:['region','burgundy','overview'], src:'C035 "rhone map has issues with the labels"', what:'Town and producer labels are a normal on-screen size (5 to 26 px font, Bordeaux being the accepted reference) and do not overlap each other' },
  { id:'F10', on:['region','burgundy'], src:'C037 "add the back button to go back to the appellation and appellation to the larger appellation"', what:'Every producer panel has a back button to its appellation; appellations with a larger appellation (or a region, on multi-region pages) have one too' },
  { id:'F11', on:['overview'], src:'C036 "clear lines that delineate france, spain and italy"', what:'The Old World map draws national borders' },
  { id:'F12', on:['overview'], src:'C029 "for the regions that have a dedicated tab, include a link"', what:'Every region tab in the shell is linked from at least one Old World region, and every link points at a tab that exists' },
  { id:'F13', on:['region','burgundy'], src:'C003 "remove that function because it\'s not useful"', what:'No "Copy link" button' },
  { id:'F14', on:['region'], src:'C017 "make sure that there is no box around the area selected"', what:'No box is drawn round a selected producer' },
  { id:'F15', on:['region'], src:'C019 "when hovering on a plot of land, show the name of the chateau"', what:'Hovering a producer\'s plot shows its name in the map tooltip' },
  { id:'F16', on:['region'], src:'C020 "the other regions should be greyed out" / "still be able to click on a different region/appellation"', what:'Inside an appellation the other appellations are drawn grey and still respond to clicks' },
  { id:'F17', on:['region','burgundy'], src:'C012, C013 "if the drop off is steeper, the height of the graph should also be higher" / "add a meter drop number on the Y axis"', what:'Slope profiles carry a metres scale' },
  { id:'F18', on:['region','burgundy','overview'], src:'C002, C029', what:'Deep links work: the page exposes __openPlace and opens #tab=<key>&place=… links' },
  { id:'F20', on:['region','burgundy'], src:'chat 26 Nov (producers that make wine in several appellations), first done on the Rhône pages', what:'A producer opened from an appellation stays in that appellation; producers in two or more appellations list them (li[data-pinapp], current one .cur) and show top wines by appellation (dl.tw); on Burgundy and Chablis the domaine drawer lists its appellations (.dw-vills button, current .cur) and top wines by appellation' },
  { id:'F21', on:['overview'], src:'chat 26 Nov "make the old world map\'s region navigation a horizontal pane on the left that is collapsible by country"', what:'The Old World region list is a pane on the left of the map, with one section per country (France, Spain, Italy) that folds and unfolds, and every region in it' },
  { id:'F22', on:['overview'], src:'chat 26 Nov "fix this bug that the hamburger menu doesn\'t expand when clicked"', what:'The Regions button on the Old World map opens the region pane with a real mouse click and a tap, on desktop and phone widths, and the hide button closes it' },
  { id:'F23', on:['list'], src:'chat 27 Nov "the information by score should show on the list level and the descriptions should show in a pane when you click on the wine"', what:'My Cellar shows critics\' scores on each vintage row (.crbtn, the five named critics first) and clicking one opens the notes pane (#cpane) with a summary and review cards, or the reason no scores were found; Escape closes it' },
  { id:'F24', on:['list'], src:'chat 28 Nov "For each of the wine in my cellar, include the grape blend and % for each of the grapes used if that\'s available", then "this looks really busy with the grape blend type tag... make the vintage clickable and when clicked, expands a pane that shows the detail including the grape blend and the critics review detail"', what:'My Cellar rows stay uncluttered (no grape line on the list); each vintage is a button (.vbtn) that opens the detail pane, which starts with the grape blend (.pgr: grapes with % where published, a tag saying what the figures are) followed by the critics; every cellar wine has an entry in tabs/cellar-blends.json' },
  { id:'F26', on:['list'], src:'chat 28 Nov "when there is no top 5 critics scores, just don\'t show any instead of stating none of the five. Do leave the top 5 highlighted as you already have"', what:'My Cellar score lines show no placeholder chip when none of the five named critics scored the wine (only the other critics\' chips); the five named critics keep their highlighted chips (.sc.key)' },
  { id:'F27', on:['list'], src:'chat 28 Nov "Right now, it\'s showing Cuvee > Vintage. It should be Chateau/Producer > Cuvee > Vintage. I also want a second view that shows Chateau/Producer > Vintage > Cuvee. Build a selector for the two different views", then "keep the current view for the 3rd view available in the view selector"', what:'My Cellar has a view selector (#viewbar [data-view]) with three views: Producer > Cuvée > Vintage (pcv, the default: one card per producer, .grp.gc cuvée sections, vintages as rows), Producer > Vintage > Cuvée (pvc: .grp.gy year sections, cuvées as rows) and the earlier Cuvée > Vintage (cv: one card per wine). Every view lists every vintage row with its clickable lead (.vbtn), market price (.mk) and score line (.crbtn), and the choice is remembered' },
  { id:'F28', on:['list'], src:'chat 28 Nov "just show these in $1000s so $17.8K and $28.7K" (Paid and Market value tiles)', what:'My Cellar\'s Paid and Market value summary tiles show dollars in thousands with one decimal ($17.8K), with the exact figure on hover' },
  { id:'F30', on:['list'], src:'chat 28 Nov "allow the producer, cuvee and vintage to be collapsible in all the views if they are not the lowest level, so for cuvee > vintage, the vintage should not be collapsible and for producer > vintage > cuvee, cuvee should not be collapsible"', what:'In every My Cellar view each grouping level above the rows folds (button.fold with aria-expanded, hiding its .fbody): producer cards and cuvée sections in Producer > Cuvée > Vintage, producer cards and vintage sections in Producer > Vintage > Cuvée, wine cards in Cuvée > Vintage; the lowest level (the .vin rows) never folds; Expand all / Collapse all work and folds are remembered per view' },
  { id:'F25', on:['list'], src:'chat 27 Nov "research the average market price for every wine" (CC-007)', what:'My Cellar shows a market price beside the price paid for every row: data/cellar-market.json has an entry for every cellar row in data/cellar-export.json (a positive price, or none:true with a reason, never a guess), it carries a source, currency and date, the built cellar.html bundles it, and the tab totals a Market value' },
  { id:'F19', on:['*'], src:'handoff (PRIMER.md, C016+)', what:'The tab is in the shell (nav button, PAGES, TITLE), its page is in PRIMER.md\'s publish list, and region tabs are built by build_rel.py' },
];
/* Entries that stay merged on purpose, with the reason the owner was given (C025). */
module.exports.MERGED_OK = {
  "Château Boyd-Cantenac & Pouget": "C025: one block of vines run from the same buildings; nothing to anchor a split",
};
/* Pages still in the folder but no longer published (the checker skips them when it looks for new tabs). */
module.exports.RETIRED = {
  "rhone.html": "C039: split into nrhone.html and srhone.html; removed from the artifact",
};
