exec(open('tests/inspect_mesh.py').read().split('for f in sorted')[0])
import json
for f in sorted(Path('examples/Discovery').glob('*.zip'))+list(Path('examples').glob('GripCore2-set.zip')):
 with ZipFile(f) as z:
  assert not z.testzip()
  plates=[];solids=[]
  for k in z.namelist():
   if k.endswith('.stl'):
    m=stl(z.read(k));solids+=list(m.split())
    if 'GripCore2' not in f.name:
     a=json.loads(z.read(k[:-4]+'.json'))
     assert abs(max(x.extents[2] for x in m.split())-a['l']-.65)<.001 or a['mount'].startswith('GripCore')
   if k.endswith('.3mf'):
    q=mf(z.read(k))
    assert np.all(q.bounds[0]>=-1e-5) and np.all(q.bounds[1]<[220,220,240])
    plates+=list(q.split())
  assert len(plates)==len(solids)
  assert np.allclose(sorted(x.volume for x in plates),sorted(x.volume for x in solids),rtol=.0001)
  print(f,len(plates),'components passed')
