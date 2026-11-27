/* Which region a wine belongs to, read from its label name, and the scopes of the two atlases.
   A wine named for an appellation goes with that appellation's region. Regional wines
   (Bourgogne, Aligoté, Crémant, Passetoutgrain, Coteaux Bourguignons) belong to no one
   region and travel with their producer. */
const SCOPES={
  burgundy:{regions:["nuits","beaune","chalonnaise","maconnais"]},
  chablis:{regions:["chablis"]}
};
const DROPPED=[];

const fold=s=>s.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
/* longest prefixes first; each is matched at the start of the folded name */
const PREFIX=[
  ["bourgogne cotes d'auxerre","chablis"],["bourgogne cote d'auxerre","chablis"],["bourgogne chitry","chablis"],
  ["bourgogne epineuil","chablis"],["bourgogne tonnerre","chablis"],["bourgogne coulanges","chablis"],
  ["bourgogne vezelay","chablis"],["vezelay","chablis"],["sauvignon de saint-bris","chablis"],
  ["petit chablis","chablis"],["chablis","chablis"],["irancy","chablis"],["saint-bris","chablis"],
  ["bourgogne cote chalonnaise","chalonnaise"],["bourgogne cotes du couchois","chalonnaise"],["cotes du couchois","chalonnaise"],
  ["bouzeron","chalonnaise"],["rully","chalonnaise"],["mercurey","chalonnaise"],["givry","chalonnaise"],["montagny","chalonnaise"],
  ["macon","maconnais"],["pouilly-fuisse","maconnais"],["pouilly-loche","maconnais"],["pouilly-vinzelles","maconnais"],
  ["saint-veran","maconnais"],["vire-clesse","maconnais"],["bourgogne mâcon","maconnais"],
  ["bourgogne hautes-cotes","cote"],["bourgogne hautes cotes","cote"],["cote de nuits","cote"],["cote de beaune","cote"],
  ["bourgogne la chapelle notre-dame","cote"],["bourgogne le chapitre","cote"],["bourgogne montrecul","cote"]
];
const REGIONAL=["bourgogne","coteaux bourguignons","cremant de bourgogne","bourgogne aligote","bourgogne passetoutgrain",
  "bourgogne passe-tout-grains","bourgogne gamay","bourgogne grand ordinaire","bourgogne mousseux"];
function wineRegion(name,level){
  const f=fold(name);
  for(const [p,r] of PREFIX) if(f===p||f.startsWith(p+" ")||f.startsWith(p+"-")||f.startsWith(p+",")) return r;
  if(REGIONAL.some(p=>f===p||f.startsWith(p+" "))) return "regional";
  if(level==="r") return "regional";
  return "cote";   /* every other name on the list is a Côte d'Or village, premier cru or grand cru */
}
/* the Côte d'Or for the atlas means the two Côte regions */
const regionOfWine=(name,level)=>{ const r=wineRegion(name,level); return r==="cote"?"cote":r; };
const atlasHasWineRegion=(scope,r)=>r==="regional"||(r==="cote"&&(scope.regions.includes("nuits")||scope.regions.includes("beaune")))||scope.regions.includes(r);
module.exports={SCOPES,DROPPED,wineRegion,regionOfWine,atlasHasWineRegion,fold};
