from pathlib import Path
from zipfile import ZipFile
import json
exec(Path('tests/inspect_mesh.py').read_text().split('for f in sorted')[0])
with ZipFile('examples/Photo/Measured-grip.zip') as z:
 assert not z.testzip()
 p=json.loads(z.read('project.json'))
 m=pair(z.read('plate.stl'),z.read('plate.3mf'))
 for name in ['plate.stl','Fit-coupon.stl']:
  m=stl(z.read(name)); sec=m.section(plane_normal=[0,0,1],plane_origin=[0,0,m.extents[2]/2])
  sections=sec.discrete
  assert len(sections)==2
  spans=np.min([np.ptp(r,axis=0)[:2] for r in sections],axis=0)
  print(name,'internal XY span',spans)
  assert np.allclose(spans,[p['w']+2*p['clearance'],p['h']+2*p['clearance']],atol=.02)
 assert json.loads(z.read('passport.json'))['design']['photoFit']
 print('PASS')
