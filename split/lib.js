/* Shared helpers for splitting the Burgundy Atlas build.
   readDecls() finds every top-level `const/let X = <literal>` in the page script and
   evaluates the literal on its own, so the splitter and the checker work on the same
   values the page itself would see. */
const fs=require("fs"), vm=require("vm"), acorn=require("acorn");

function scriptRange(html){
  const a=html.indexOf("<script>"), b=html.lastIndexOf("</script>");
  if(a<0||b<0) throw new Error("no script");
  return [a+"<script>".length, b];
}
/* names of declarations that are plain data (literals, possibly nested) */
function isLiteral(node){
  switch(node.type){
    case "Literal": return true;
    case "TemplateLiteral": return node.expressions.length===0;
    case "ArrayExpression": return node.elements.every(e=>e&&isLiteral(e));
    case "ObjectExpression": return node.properties.every(p=>p.type==="Property"&&!p.computed&&isLiteral(p.value));
    case "UnaryExpression": return node.operator==="-"&&isLiteral(node.argument);
    default: return false;
  }
}
function readDecls(html){
  const [s,e]=scriptRange(html), src=html.slice(s,e);
  const ast=acorn.parse(src,{ecmaVersion:2022,sourceType:"script"});
  const out={};
  for(const st of ast.body){
    if(st.type!=="VariableDeclaration") continue;
    for(const d of st.declarations){
      if(d.id.type!=="Identifier"||!d.init||!isLiteral(d.init)) continue;
      const text=src.slice(d.init.start,d.init.end);
      out[d.id.name]={start:s+d.init.start,end:s+d.init.end,text,value:vm.runInNewContext("("+text+")")};
    }
  }
  return out;
}
/* replace declaration initialisers; edits applied back to front so offsets stay valid */
function writeDecls(html,decls,changes){
  const list=Object.keys(changes).map(k=>{ if(!decls[k]) throw new Error("no decl "+k); return [decls[k].start,decls[k].end,changes[k]]; })
    .sort((a,b)=>b[0]-a[0]);
  for(const [a,b,v] of list) html=html.slice(0,a)+v+html.slice(b);
  return html;
}
const LS=String.fromCharCode(0x2028), PS=String.fromCharCode(0x2029);
const js=v=>JSON.stringify(v).split(LS).join("\\u2028").split(PS).join("\\u2029");
/* the register blocks: "@name|name|…" then "#village" sections of "climat<TAB>id[:ha],…" */
function parseReg(raw){
  const lines=raw.split("\n"), names=lines[0].slice(1).split("|"), secs=[]; let cur=null;
  for(let i=1;i<lines.length;i++){
    const ln=lines[i];
    if(ln.charCodeAt(0)===35){ cur={v:ln.slice(1),rows:[]}; secs.push(cur); continue; }
    const t=ln.indexOf("\t"); if(t<0||!cur) continue;
    cur.rows.push({nm:ln.slice(0,t),own:ln.slice(t+1).split(",").map(x=>{ const c=x.indexOf(":");
      return c<0?[names[parseInt(x,36)],null]:[names[parseInt(x.slice(0,c),36)],x.slice(c+1)]; })});
  }
  return secs;
}
function encodeReg(secs){
  const names=[], idx={};
  const id=n=>{ if(idx[n]===undefined){ idx[n]=names.length; names.push(n); } return idx[n].toString(36); };
  const body=[];
  secs.forEach(s=>{ body.push("#"+s.v); s.rows.forEach(r=>body.push(r.nm+"\t"+r.own.map(o=>id(o[0])+(o[1]==null?"":":"+o[1])).join(","))); });
  return "@"+names.join("|")+"\n"+body.join("\n");
}
module.exports={readDecls,writeDecls,js,parseReg,encodeReg,scriptRange};
