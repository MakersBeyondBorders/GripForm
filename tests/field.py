from playwright.sync_api import sync_playwright
import os
exec(open('tests/inspect_mesh.py').read().split('for f in sorted')[0])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader'])
 page=b.new_page(viewport={'width':1366,'height':820},offline=True)
 page.set_default_timeout(12000)
 errors=[]
 page.on('pageerror',lambda e: (print(e),errors.append(str(e))))
 def ready():page.wait_for_function("!document.getElementById('download').disabled")
 def click(k):page.click('#'+k)
 def down(k,name):
  with page.expect_download(timeout=45000) as d:click(k)
  d.value.save_as(name)
  return Path(name).read_bytes()
 page.goto(Path('Gripform-Offline.html').resolve().as_uri());ready()
 click('local')
 for i in range(11):
  if i==9:page.reload();ready();click("local")
  page.select_option('#stock',index=i)
  if i==0:
   page.fill('#gauge','-1');assert not page.query_selector('#fieldZip')
   page.fill('#gauge','3');page.fill('#circ','100')
   stl(down('cradle','jig.stl'))
  with ZipFile(BytesIO(down('fieldZip','shop%d.zip'%i))) as z:
   print(i,z.namelist())
   assert z.read('Workshop.pdf').startswith(b'%PDF')
   for f in z.namelist():
    if f.endswith('.svg'):ET.fromstring(z.read(f))
    if f.endswith('.3mf'):mf(z.read(f))
   if i==0:assert abs(float(ET.fromstring(z.read('wrap.svg')).attrib['width'][:-2])-104-3*np.pi)<.001
   if i==1:assert b'stroke-dasharray' in z.read('wrap.svg')
 page.fill('#fieldBed','10');assert not page.query_selector('#fieldZip')
 page.fill('#fieldBed','240');click('applyPrinter');ready()
 def load(name):
  click('projects');page.set_input_files('#open','examples/'+name+'.json');page.wait_for_selector('dialog',state='hidden');ready()
 load('Clamshell');click('local');page.select_option('#stock',index=8)
 with ZipFile(BytesIO(down('fieldZip','bolt.zip'))) as z:
  assert 'bolt-layout.svg' in z.namelist()
  assert z.read('bolt-layout.svg').count(b'M')==5
 click('close')
 load('Jacket')
 click('local')
 for i in [9,10]:
  page.select_option('#stock',index=i)
  with ZipFile(BytesIO(down('fieldZip','mixed%d.zip'%i))) as z:
   plates=[f for f in z.namelist() if f.endswith('3mf')]
   assert len(plates)==11-i
   for f in plates:mf(z.read(f))
 click('close')
 for code in ['en','es','fr','pt']:
  page.select_option('#language',code)
  page.reload();ready()
  assert page.input_value('#language')==code
  click('local');page.select_option('#stock',index=1)
  page.fill('#circ','300')
  down('fieldPDF','Field-'+code+'.pdf')
  page.set_viewport_size({'width':390,'height':844})
  page.wait_for_timeout(250)
  assert page.evaluate('document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth+1')
  page.set_viewport_size({'width':1366,'height':820})
  click('close')
 assert not errors,errors
 print('Passed')
