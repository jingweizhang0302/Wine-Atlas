/* Break the split on purpose, one way at a time, and confirm the checker notices each. */
const fs=require("fs"), path=require("path"), {execFileSync}=require("child_process");
const B=fs.readFileSync("split/out/burgundy.html","utf8"), C=fs.readFileSync("split/out/chablis.html","utf8");
const muts={
  "a Chablis outline row lost": [B, C.replace(/\nchablis\t1\tVaucoupin\t[^\n]*/,"")],
  "a Mâconnais note left behind": [B.replace('const RNOTE={','const RNOTE={"pouilly-fuisse|p|Les Ménétrières":"x",'), C],
  "a register owner's hectares changed": [B.replace(/(#fixin\nClos de la Perrière\t[0-9a-z]+:)6\.55/,"$16.5"), C],
  "a premier cru's rank changed": [B.replace('"Les Amoureuses*"','"Les Amoureusesx*"'), C],
  "a Chablis wine left in the Burgundy atlas": [B.replace('"Joseph Drouhin":[','"Joseph Drouhin":[["Chablis Vaudésir","g"],'), C],
  "a producer listing dropped": [B.replace('["Domaine Joliet",2],',''), C],
  "the checker itself cannot read a file": [B.replace("const DATA = [","const DATA = [[["), C],
  "page code that changes what a card shows": [B.replace("Click any climat for the growers who hold vines in it.","Click a climat."), C],
  "a map panel that loses its monopole row": [B.replace('function monoOf(vk,lv,nm){ return MONO[vk+"|"+lv+"|"+nm]||null; }','function monoOf(){ return null; }'), C],
  "the Petit Chablis shape missing": [B, C.replace(/"petit-chablis":\[\[\[[^\]]*\]/,'"petit-chablis":[[[0,0]')],
};
let caught=0;
for(const [n,[b,c]] of Object.entries(muts)){
  const d=path.join("split","mut"); fs.mkdirSync(d,{recursive:true});
  if(b===B&&c===C){ console.log("MUTATION DID NOT APPLY:",n); continue; }
  fs.copyFileSync("split/out/ledger.json",path.join(d,"ledger.json")); fs.writeFileSync(path.join(d,"burgundy.html"),b); fs.writeFileSync(path.join(d,"chablis.html"),c);
  let out=""; try{ out=execFileSync("node",["split/check.js","audit/atlas.full.html",d],{encoding:"utf8",stdio:["ignore","pipe","ignore"]}); }catch(e){ out=e.stdout||""; }
  const f=out.split("\n").filter(l=>l.startsWith("FAIL")).map(l=>l.slice(6,90));
  console.log((f.length?"caught ":"MISSED ")+n+(f.length?"  → "+f[0]:"")); if(f.length) caught++;
}
console.log(caught+"/"+Object.keys(muts).length+" mutations caught");
