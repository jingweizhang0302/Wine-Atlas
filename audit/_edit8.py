import io
def edit(p, pairs):
    s=io.open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:70]); s=s.replace(a,b)
    io.open(p,'w',encoding='utf-8').write(s)
edit('audit/apply4.js',[
 ('''The first rank in every village follows what critics and merchants have published — which premier crus are argued to deserve promotion, which grands crus lead and which lag — and the 1855 classification of Jules Lavalle where it is on record. Below the first rank very little is published, so the second and third ranks are this atlas's own reading of reputation: which sites good growers bottle on their own and what those wines are known for. Treat the first rank as well founded and the rest as a guide.''',
  '''In the villages that are written about, the first rank follows what critics and merchants have published — which premier crus are argued to deserve promotion, which grands crus lead and which lag — and the 1855 classification of Jules Lavalle where it is on record. Below the first rank very little is published anywhere, so the second and third ranks are this atlas's own reading of reputation: which sites good growers bottle on their own and what those wines are known for. In the quieter villages nothing is published at all, and each card says so. Treat a first rank with published support as well founded and everything else as a guide.'''),
])
print('ok')
