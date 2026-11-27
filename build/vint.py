import json,csv
S='/tmp/claude-0/-home-user/d703d9d6-5d3c-51cb-86b9-f968ea35b486/scratchpad/'
cdn={'2023':(96,'Drink or hold'),'2022':(98,'Drink or hold'),'2021':(92,'Drink or hold'),'2020':(96,'Drink or hold'),'2019':(97,'Drink or hold'),'2018':(93,'Drink or hold'),'2017':(94,'Drink or hold'),'2016':(97,'Drink or hold'),'2015':(98,'Drink or hold'),'2014':(95,'Drink or hold'),'2013':(92,'Drink'),'2012':(95,'Drink'),'2011':(91,'Drink'),'2010':(94,'Drink or hold'),'2009':(95,'Drink or hold'),'2008':(91,'Drink'),'2007':(90,'Drink'),'2006':(92,'Drink or hold'),'2005':(98,'Drink or hold'),'2004':(88,'Drink'),'2003':(93,'Drink'),'2002':(96,'Drink'),'2001':(89,'Drink'),'2000':(86,'Drink or hold'),'1999':(92,'Drink or hold'),'1998':(89,'Drink'),'1997':(85,'Drink'),'1996':(96,'Drink'),'1995':(90,'Drink or hold')}
cdb={'2023':(94,'Drink or hold'),'2022':(96,'Drink or hold'),'2021':(90,'Drink or hold'),'2020':(94,'Drink or hold'),'2019':(95,'Drink or hold'),'2018':(92,'Drink or hold'),'2017':(93,'Drink or hold'),'2016':(94,'Drink or hold'),'2015':(95,'Drink or hold'),'2014':(92,'Drink or hold'),'2013':(89,'Drink'),'2012':(91,'Drink'),'2011':(90,'Drink'),'2010':(91,'Drink or hold'),'2009':(93,'Drink or hold'),'2008':(89,'Drink'),'2007':(88,'Drink'),'2006':(88,'Drink or hold'),'2005':(95,'Drink or hold'),'2004':(85,'Drink'),'2003':(90,'Drink'),'2002':(92,'Drink'),'2001':(84,'Drink'),'2000':(81,'Drink'),'1999':(90,'Drink or hold'),'1998':(83,'Drink'),'1997':(83,'Drink'),'1996':(88,'Drink'),'1995':(83,'Drink')}
wh={r[0]:(r[1],r[2]) for r in csv.reader(open(S+'vint/ws_white.tsv'),delimiter='\t')}
# notes in our own words, from the sources named per year (WS = Wine Spectator chart, JR = Jancis Robinson vintage pages, DEC = Decanter Chablis report)
RN={
'2026':'The earliest and hottest harvest on record, with drought cutting yields and very high ripeness. Too early to judge the wines. (JR)',
'2025':'Very early, with heatwaves in June and August and heavy rain at the start of September; small crop, and growers hopeful. (JR)',
'2024':'A relentlessly wet year; the north lost up to 80% of its red crop. Pale, delicate, high-acid reds, mostly for early drinking. The south fared better. (JR)',
'2023':'A record-sized harvest with charming, fruity reds and no sign of heat stress. (JR)',
'2022':'Ripe, well-fruited, classically built Pinot for the medium to long term. (JR)',
'2021':'Frost, mildew and rain made a tiny crop of light, elegant, low-tannin reds best drunk young. (JR)',
'2020':'Warm, dry and healthy: deep, rich reds with fine acidity and long ageing potential. (JR)',
'2019':'Heatwaves cut yields; reliably good to excellent reds with the concentration to age. (JR)',
'2018':'A hot year with a generous crop: juicy, flattering reds, and a good year to explore village and regional wines. (JR)',
'2017':'A large, early harvest of fruity reds with soft tannins and moderate acidity. (JR)',
'2016':'Frost, hail and mildew slashed yields; quality varies a great deal from place to place. (JR)',
'2015':'Warm, low-yielding and early: very fine, ripe reds, compared by some with 2005. (JR)',
'2014':'A cool, wet summer and Côte de Beaune hail, rescued by a fine September; lighter reds. (JR)',
'2013':'Cold spring, hail and storms, then a drier September: a small crop of balanced fruit. (JR)',
'2012':'Rot, hail and erratic weather left very little wine, but more of it good than expected, with soft tannins. (JR)',
'2011':'An early season dogged by summer rain; quality better than first feared. (JR)'}
WN={
'2026':'Same record-early, record-hot harvest as the reds; quality not yet reported. (JR)',
'2025':'Early and hot, then rain at harvest; growers especially excited about the whites. (JR)',
'2024':'Wet, cloudy and mildew-prone, saved by August sun: fresh, focused whites. Scores are provisional. (WS)',
'2023':'Big and ripe yet with lively, racy acidity; picking dates mattered after September heat. (JR, WS)',
'2022':'Good quality and much-needed volume; fresh, approachable whites for the medium term. (JR, WS)',
'2021':'April frost halved the crop; cool, classic, high-acid whites well worth cellaring. (JR)',
'2020':'Warm, early and balanced, with concentration and crystalline acidity; ages longer than 2019. (JR)',
'2019':'Very small crop after a poor flowering, then heat: rich whites that keep their freshness. (JR)',
'2018':'A huge, early crop of crisp, charming whites; how they age is the open question. (JR)',
'2017':'Cool nights kept acidity up; ripe, healthy and very good. (JR)',
'2016':'Hail and frost cut yields; good whites in a classic, balanced style. (JR)',
'2015':'Warm and dry: richer but less precise than 2014. (JR)',
'2014':'Rich, ripe, dense and concentrated, with good acid; an excellent year. (WS, JR)',
'2013':'Short crop and an erratic summer; careful producers did well, others are lean. (JR, WS)',
'2012':'Very low volumes but concentrated wines with good acidity. (JR, WS)',
'2011':'Less ripe than 2009 and 2010; charming, slender, fleshy whites. (JR, WS)',
'2010':'Pure, ripe and clean without excess weight; the best have real cut. (WS)',
'2009':'Exotic, fleshy and soft; mostly for drinking. (WS)',
'2008':'A small crop with bright acidity balanced by flesh. (WS)',
'2007':'Precise and elegant where picked late; unripe where picked early. (WS)',
'2006':'Pure and balanced at best; some low in acid and heavy. (WS)',
'2005':'Concentrated and structured with ripe fruit and juicy acidity. (WS)',
'2004':'Fresh and mineral at best; some lean and angular. (WS)',
'2003':'The heatwave year: rich, soft and forward. (WS)',
'2002':'Full, ripe and very well balanced. (WS)',
'2001':'Exotic and forward in the Côte de Beaune. (WS)',
'2000':'Elegant and fresh, with a mineral stamp. (WS)',
'1999':'Pleasant and fruity at best, diluted by huge yields at worst. (WS)',
'1998':'Fruity and early-drinking. (WS)',
'1997':'Supple and pleasant, uneven in the Côte d\'Or. (WS)',
'1996':'Racy, elegant and balanced, with well-defined flavours. (WS)',
'1995':'Rich and concentrated, built to age. (WS)',
'1994':'Soft and honeyed; mostly past it. (WS)',
'1993':'Lean and austere. (WS)',
'1992':'Balanced and fine. (WS)',
'1991':'Fruity and charming; past its best. (WS)',
'1990':'Racy, graceful and mineral. (WS)',
'1989':'Rich and opulent, some hot. (WS)',
'1988':'Firm and ungenerous. (WS)',
'1987':'Fresh and simple. (WS)',
'1986':'Opulent and honeyed. (WS)',
'1985':'Bold and powerful yet elegant. (WS)'}
CN={
'2024':'Classic in style but a tiny crop. (DEC)',
'2021':'Frost all but wiped out the crop. (JR)',
'2017':'Frost hit Chablis hard and volumes were very low; what was made is good. (JR)',
'2016':'Hail and frost cut yields by up to half. (JR)',
'2015':'Early-September hail damaged about 300 ha. (JR)',
'2008':'Singled out as great in Chablis. (WS)',
'2005':'More variable in Chablis than in the Côte de Beaune. (WS)',
'2002':'Ripe and rich in Chablis too. (WS)',
'2001':'A year to stick with the top estates in Chablis. (WS)'}
rows=[]
for y in range(2026,1984,-1):
    k=str(y); r={'y':y}
    if k in cdn: r['n']=cdn[k][0]; r['nd']=cdn[k][1]
    if k in cdb: r['b']=cdb[k][0]; r['bd']=cdb[k][1]
    if k in wh: r['w']=wh[k][0] if '-' in wh[k][0] else int(wh[k][0]); r['wd']=wh[k][1]
    if k in RN: r['rn']=RN[k]
    if k in WN: r['wn']=WN[k]
    if k in CN: r['cn']=CN[k]
    rows.append(r)
s=json.dumps(rows,ensure_ascii=False,separators=(',',':'))
open(S+'vint.js','w').write('const VINT='+s+';\n'); print(len(s))
