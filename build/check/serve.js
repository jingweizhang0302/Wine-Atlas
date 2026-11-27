/* Serves the wine-atlas folder to a Playwright browser context without opening a port:
   every request to http://atlas.local/<path> is answered from <root>/<path>, and any other
   host is refused (the pages must work offline, and the check must not reach the web; web fonts
   fall back to system fonts). http://atlas.local/__shell__.html?page=<file>&key=<tab> is a
   stand-in for index.html, so a page that is not in the shell yet (a new tab being built) can be
   checked on its own: the pages redirect to index.html unless they sit in a shell frame. */
const fs=require('fs'), path=require('path');
const MT={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
function shell(page,key,tabs){
  const nav=tabs.concat(tabs.includes(key)?[]:[key]).map(t=>`<button role="tab" data-tab="${t}">${t}</button>`).join('');
  return `<!doctype html><meta charset="utf-8"><title>check shell</title>
<style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:calc(100% - 30px)}nav{height:30px}</style>
<nav>${nav}</nav><iframe id="f-${key}" src="${page}"></iframe>
<script>window.__showTab=t=>document.getElementById("f-${key}");window.__setPlace=()=>{};
window.__goPlace=(tab,k,s,n)=>{ window.__wentTo=[tab,k,s,n]; };</script>`;
}
module.exports=async function serve(ctx,root,tabs){
  root=path.resolve(root);
  await ctx.route(/^https?:\/\//,async r=>{
    const u=new URL(r.request().url());
    if(u.host!=='atlas.local') return r.abort();
    if(u.pathname==='/__shell__.html') return r.fulfill({status:200,contentType:MT['.html'],body:shell(u.searchParams.get('page'),u.searchParams.get('key'),tabs||[])});
    const f=path.join(root,decodeURIComponent(u.pathname));
    if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()) return r.fulfill({status:404,body:'not found'});
    r.fulfill({status:200,contentType:MT[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)});
  });
};
