from playwright.sync_api import sync_playwright
from pathlib import Path
from zipfile import ZipFile
import json,os
fixtures=Path(os.getenv('FORMCORE_FIXTURES','examples/FormCore'))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader'])
 errors=[]
 def start():
  p=b.new_page(offline=True,viewport={'width':1280,'height':850})
  p.set_default_timeout(30000)
  p.on('dialog',lambda d:d.accept())
  p.on('pageerror',lambda e:(print(e),errors.append(str(e))))
  p.goto(Path('Gripform-Offline.html').resolve().as_uri())
  p.wait_for_function("!document.getElementById('download').disabled")
  p.click('#projects');p.click('#makerspace')
  return p
 def export(p,id,name):
  with p.expect_download(timeout=60000) as d:p.click('#'+id)
  d.value.save_as(name)
 def commit(p,alias,note):
  p.fill('#fcBy',alias);p.fill('#fcNote',note);p.fill('#fcOwner','Maker 3')
  p.select_option('#fcStage','Review')
  p.click('#fcCommit');p.wait_for_selector('#fcExchange')
 a=start();a.click('#fcNew');a.fill('#fcName','Field kit 07')
 for f,app in [('test.frameform.json','Frameform'),('braille.json','BrailleForm')]:
  a.set_input_files('#fcLink',fixtures/f)
  a.wait_for_selector('#drop'+app)
 commit(a,'Maker 1','Link a pencil, frame and label')
 export(a,'fcExchange','first20.json');print('Initial exchange')
 a.click('#fcEdit');commit(a,'Maker 1','Check the original dimensions')
 other=start();other.set_input_files('#fcImport','first20.json');other.wait_for_selector('#fcEdit');other.click('#close')
 other.click('#projects');other.set_input_files('#open','examples/Jacket.json');other.wait_for_selector('dialog',state='hidden');other.wait_for_function("!document.getElementById('download').disabled")
 other.click('#projects');other.click('#makerspace');other.click('#fcProject0');other.click('#fcEdit');other.select_option('#fcSource',index=1)
 commit(other,'Maker 2','Try a flexible jacket');export(other,'fcExchange','second20.json');other.close()
 print('Second branch')
 a.click('#fcHome');a.set_input_files('#fcImport','second20.json');a.wait_for_selector('#fcMerge')
 a.click('#fcMerge');a.wait_for_selector('#pickGripform');a.set_viewport_size({'width':390,'height':844})
 assert a.evaluate('document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth+1')
 commit(a,'Maker 3','Keep jacket on the shared kit')
 a.set_viewport_size({'width':1280,'height':850})
 a.screenshot(path='team20.png')
 export(a,'fcPack','kit20.zip')
 with ZipFile('kit20.zip') as z:
  assert not z.testzip()
  history=json.loads(z.read('team.formcore.json'))['revisions']
  assert len(history)==4 and len(history[-1]['parents'])==2
  for f,src in [('frame.frameform.json','test.frameform.json'),('label.json','braille.json')]:
   assert z.read('native/'+f)==(fixtures/src).read_bytes()
  assert json.loads(z.read('grip/project.json'))['mount']=='Flexible jacket'
  assert 'grip/plate.3mf' in z.namelist()
 a.reload();a.wait_for_function("!document.getElementById('download').disabled");a.click('#projects');a.click('#makerspace');a.fill('#fcSearch','Maker 3');a.click('#fcProject0')
 assert a.locator('#fcRev option').count()==4
 a.click('#fcLoad');a.wait_for_selector('dialog',state='hidden');a.wait_for_function("!document.getElementById('download').disabled")
 a.click('#step3');assert a.input_value('#mount')=='Flexible jacket'
 a.click('#undo');assert a.input_value('#mount')=='Slip-on'
 assert not errors
 print('PASS · two offline workspaces, linked files, branch resolution, 390px layout, handoff, reload, load and undo')
