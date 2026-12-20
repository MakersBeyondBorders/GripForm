import pathlib,os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':900})
 page.set_default_timeout(30000)
 errors=[]
 page.on('pageerror',lambda e: (errors.append(str(e)),print('ERROR',e)))
 page.on('console',lambda m:print(m.text[:110]))
 def click(id):page.locator('#'+id).click()
 def ready():page.wait_for_function("!document.getElementById('download').disabled")
 page.on('dialog',lambda d:d.accept())
 page.goto(pathlib.Path('Gripform-Offline.html').resolve().as_uri())
 page.wait_for_timeout(1700);print(page.inner_text('body')[-300:]);ready()
 click('tour');click('begin');click('step1');click('wizard');page.check('#contact');page.check('#saveHand');click('use');ready()
 page.screenshot(path='shapes.png')
 click('views');page.check('#opthandModel');click('close')
 click('step0');page.select_option('#section','Outline');click('trace');page.fill('#points','0 0 1 1 0 1 1 0');assert page.is_disabled('#commit')
 page.fill('#points','0 0 10 0 10 4 0 6');click('commit');ready()
 click('browse');page.fill('#search','pencil');click('obj0');ready()
 click('step3');page.select_option('#mount','GripCore 2');ready()
 click('explode');page.wait_for_timeout(300);page.screenshot(path='core.png')
 click('bank')
 with page.expect_download(timeout=75000) as d:click('makeBank')
 d.value.save_as('examples/GripCore2-set.zip');click('close')
 click('kit');page.select_option('#series',index=3)
 assert page.locator('#samples button').count()==12
 page.locator('#content details summary').click();page.fill('#trialA0','3');click('logTrial');click('trialOpen0');click('sam3');ready()
 click('step2');click('adv');page.check('#lockD');assert page.locator('[data-k=d]').is_disabled()
 assert not errors
 print('PASS')
