from playwright.sync_api import sync_playwright
from pathlib import Path
from zipfile import ZipFile
import os,json
root=Path.cwd()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader'])
 ctx=browser.new_context(viewport={'width':1440,'height':990},offline=True,accept_downloads=True)
 p=ctx.new_page();p.set_default_timeout(22000)
 errors=[];req=[]
 p.on('pageerror',lambda e:(errors.append(str(e)),print('ERROR',str(e))))
 p.on('request',lambda r:req.append(r.url.split(':')[0]))
 p.on('dialog',lambda d:(print('Unexpected confirm',d.message),d.dismiss()))
 def click(id):p.locator('#'+id).click()
 def loaded():p.wait_for_function("!document.getElementById('download').disabled")
 def idle():p.wait_for_function("!document.querySelector('#capture')?.inert")
 def pts(x,y):
  p.fill('#photoX',str(x));p.fill('#photoY',str(y));click('putPoint')
 def snap(f):
  p.wait_for_timeout(180);p.screenshot(path=f+'.png')
 def apply():
  p.check('#confirmed');click('applyPhoto');p.wait_for_selector('dialog',state='hidden');loaded()
 def marks():
  idle();p.wait_for_selector('#correct:enabled')
  click('correct');idle();p.wait_for_selector('#method')
 p.goto((root/'Gripform-Offline.html').as_uri());loaded()
 click('measure');click('samplePhoto');marks()
 p.select_option('#method','shape');click('detectEdge');idle()
 print('Example',p.inner_text('#photoRead'))
 assert '18 × 10 mm' in p.inner_text('#photoRead')
 click('recordPhoto');apply()
 click('undo');loaded();click('measure')
 p.set_input_files('#photo','examples/Photo/Concave.png');marks()
 p.select_option('#method','shape');click('detectEdge');idle()
 print('Perspective',p.inner_text('#photoRead'));snap('Photo-outline')
 click('insertPoint');click('photoUndo');click('zoomIn');click('zoomFit')
 click('recordPhoto');click('applyPhoto');assert 'Confirm' in p.inner_text('#photoMsg');p.check('#confirmed');click('applyPhoto');click('widerPhoto');loaded()
 assert p.input_value('#section')=='Outline'
 with p.expect_download(timeout=60000) as d:click('download')
 d.value.save_as('examples/Photo/Measured-grip.zip')
 with ZipFile(d.value.path()) as z:
  assert not z.testzip() and 'Photo-target.pdf' in z.namelist()
  q=json.loads(z.read('project.json'))
  assert q['photoFit'] and q['section']=='Outline'
  assert abs(q['w']-20)<.4 and abs(q['h']-18)<.4
  assert not any('Concave' in k for k in z.namelist())
  assert 'Concave' not in str(z.read('project.json'))
  print('Export',q['w'],q['h'],q['uncertainty'])
 click('undo');loaded()
 p.set_viewport_size({'width':390,'height':844})
 click('edit');click('measure');click('samplePhoto');marks()
 pts(510,600);pts(690,600);click('recordPhoto')
 assert p.get_attribute('#sidePhoto','aria-pressed')=='true'
 click('samplePhoto');marks();pts(560,500);pts(640,500)
 click('recordPhoto');snap('Photo-mobile')
 assert p.input_value('#photoWidth')=='18' and p.input_value('#photoHeight')=='8'
 assert p.input_value('#photoSection')=='Oval'
 assert p.evaluate("document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1")
 apply();print('Two views passed');click('measure');click('samplePhoto');idle()
 p.select_option('#calMode','ruler');p.fill('#known','100')
 pts(100,100);pts(1100,100);click('correct');pts(510,600);pts(690,600)
 print('Ruler',p.inner_text('#photoRead'));assert '18 mm' in p.inner_text('#photoRead')
 click('close');p.wait_for_timeout(200)
 assert not errors and set(req).issubset({'blob','data','file'})
 print('PASS',set(req))
