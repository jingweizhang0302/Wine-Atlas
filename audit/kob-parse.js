/* The village maps (see audit/apply19.js). KOB holds, per appellation, lines of:
     K  a climat the cards list but the survey left without an outline: the official lieu-dit,
        cut to the premier/grand cru area the Burgundy Report village map shows
     P  a village-level lieu-dit: the official lieu-dit, cut to the map's vineyard area, with
        the classified climats taken out
     F B A  woods, buildings, water;  R S T  roads, streams, railway;  C  commune boundaries
   Coordinates are map units x100, each point a step from the one before. */
function kobPts(s){ const n=s.split(",").map(Number), out=[]; let x=0,y=0;
  for(let i=0;i<n.length;i+=2){ x+=n[i]; y+=n[i+1]; out.push([x/100,y/100]); } return out; }
const kpth=(pts,close)=>"M"+pts.map(q=>q[0].toFixed(2)+" "+q[1].toFixed(2)).join("L")+(close?"Z":"");
const KP=[], KG={F:[],B:[],A:[],R:[],S:[],T:[],C:[]};
Object.keys(KOB).forEach(s=>{ const vi=SIDX[s];
  KOB[s].split("\n").forEach(ln=>{ const p=ln.split("\t");
    if(p[0]==="K"){ if(vi===undefined) return;
      RF.push({v:vi, r:p[2], nm:p[1], rings:p[3].split("|").map(q=>kobPts(q.split(";")[0])), kob:true, kobm:p[4]==="m"}); }
    else if(p[0]==="P"){ if(vi===undefined) return; const lab=p[5].split(",").map(Number);
      const outer=p[6].split("|").map(q=>kobPts(q.split(";")[0]));
      KP.push({v:vi, nm:p[1], app:p[2], lvl:p[3], ha:+p[4], lx:lab[0], ly:lab[1], lw:lab[2], lh:lab[3],
        pts:[].concat(...outer).filter((q,k)=>k%3===0),
        d:p[6].split("|").map(q=>q.split(";").map(r=>kpth(kobPts(r),true)).join("")).join("")}); }
    else if(KG[p[0]]) KG[p[0]].push(p[1].split("|").map(r=>kpth(kobPts(r),"FBA".indexOf(p[0])>=0)).join(""));
  }); });
/* a village with only a generated shape gets one traced around its mapped vineyards (Marsannay);
   runs just before EXT is built */
function kobTraced(){ Object.keys(KOB).forEach(s=>{ if(VOUT[s]&&VOUT[s].length) return;
  const o=KOB[s].split("\n").find(l=>l.slice(0,2)==="O\t"); if(o) VOUT[s]=o.slice(2).split("|").map(kobPts); }); }
