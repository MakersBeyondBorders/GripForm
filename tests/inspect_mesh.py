from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
import numpy as np, trimesh, xml.etree.ElementTree as ET
def verify(m):
 assert m.is_watertight and m.is_winding_consistent and m.volume>0 and m.is_volume
 assert np.min(m.area_faces)>0
 for c in m.split(only_watertight=False):assert c.is_volume and c.euler_number in [2,0,-2,-4,-6,-8,-10]
 return m
def stl(b):
 return verify(trimesh.load(BytesIO(b),file_type='stl',process=True))
def mf(b):
 with ZipFile(BytesIO(b)) as z:
  tree=ET.fromstring(z.read('3D/3dmodel.model'))
  assert tree.attrib['unit']=='millimeter'
  out=[]
  for mesh in tree.findall('.//{*}mesh'):
   v=[[float(r.attrib[k]) for k in 'xyz'] for r in mesh.findall('.//{*}vertex')]
   f=[[int(r.attrib[k]) for k in ['v1','v2','v3']] for r in mesh.findall('.//{*}triangle')]
   out.append(verify(trimesh.Trimesh(v,f,process=False)))
  assert len(tree.findall('.//{*}item'))==len(out)
  return trimesh.util.concatenate(out)
def pair(a,b):
 m=stl(a);n=mf(b)
 assert np.allclose(m.bounds,n.bounds,atol=.0001) and np.isclose(m.volume,n.volume)
 return m
for f in sorted(Path('examples').glob('*.stl')):
 print(f)
 m=pair(f.read_bytes(),f.with_suffix('.3mf').read_bytes())
 print(m.extents,len(m.split()))
 if f.stem=='Pencil':
  assert np.allclose(m.extents,[32.96,32.96,78],atol=.002)
  x=m.section([0,0,1],[0,0,33])
  assert abs(min(np.ptp(r[:,0]) for r in x.discrete)-7.6)<.01
 if f.stem in ('Spoon','Toothbrush'):
  x=m.section([0,0,1],[0,0,38])
  assert np.allclose(np.min([np.ptp(r,axis=0)[:2] for r in x.discrete],axis=0),[13.6,3.6] if f.stem=='Spoon' else [14.6,9.6],atol=.01)
for f in ['complete.zip','offline.zip','examples/Discovery-Kit.zip']:
 if Path(f).exists():
  with ZipFile(f) as z:
   assert not z.testzip()
   for k in z.namelist():
    if k.endswith('.stl'):print(f,k,stl(z.read(k)).extents)
   if 'plate.3mf' in z.namelist():pair(z.read('plate.stl'),z.read('plate.3mf'))
print('PASS')
