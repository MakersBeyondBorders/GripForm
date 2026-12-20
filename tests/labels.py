from zipfile import ZipFile
import trimesh,io
with ZipFile('examples/BrailleForm-Labels.zip') as z:
 for i in range(1,13):
  m=trimesh.load(io.BytesIO(z.read(str(i)+'.stl')),file_type='stl')
  assert m.is_volume and m.is_watertight
  s=z.read(str(i)+'.txt').decode().splitlines()[-1]
  assert s=='⠼'+''.join('⠚⠁⠃⠉⠙⠑⠋⠛⠓⠊'[int(k)] for k in str(i))
 print('12 numeric text sequences and label solids passed')
