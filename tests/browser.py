import os,pathlib,threading,http.server,functools
from playwright.sync_api import sync_playwright
root=pathlib.Path.cwd()
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root/'gripform')))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader'])
 ctx=b.new_context(viewport={'width':1366,'height':820},accept_downloads=True)
 page=ctx.new_page();page.set_default_timeout(12500)
 errors=[];requests=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 ctx.on('request',lambda r:requests.append(r.url[:80]))
 def click(k):print(k);page.locator('#'+k).click()
 def ready():page.wait_for_function("!document.getElementById('download').disabled")
 def download(k,name):
  with page.expect_download(timeout=45000) as d:click(k)
  d.value.save_as(root/name)
 def field(k,v):
  x=page.locator('[data-k="'+k+'"]');x.fill(str(v));x.press('Tab')
 page.goto((root/'Gripform-Offline.html').as_uri());ready()
 page.screenshot(path='screen.png')
 page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(300);page.screenshot(path='phone.png')
 click('design');click('step2');field('d',35);ready();click('preview')
 page.set_viewport_size({'width':1366,'height':820});click('undo');ready()
 for mode in ['Dark','High contrast','Light']:
  click('settings');page.select_option('#theme',mode);click('display');ready()
  page.screenshot(path=mode.split()[0]+'.png')
 click('step0');click('browse');page.fill('#search','teaspoon');click('obj0');ready()
 click('profiles');click('savegrips');click('close')
 click('browse');page.fill('#search','toothbrush');click('obj0');ready()
 click('profiles');click('grips0');ready();assert 'Toothbrush · Barrel' in page.inner_text('#name')
 click('save');click('saveprojects');click('close');click('projects');click('new');click('projects');click('projects0');ready()
 page.reload();ready();assert 'Toothbrush · Barrel' in page.inner_text('#name')
 click('step0');field('w',75);page.wait_for_selector('#fix');click('undo');ready()
 click('step3');page.select_option('#mount','GripCore');ready()
 download('download','complete.zip')
 click('projects');click('new');click('projects');page.set_input_files('#open','complete.zip');page.wait_for_selector('dialog',state='hidden');ready()
 assert 'GripCore' in page.inner_text('#steps')
 click('step0');click('browse');page.uncheck('#keep');page.fill('#search','pencil');click('obj0');ready()
 click('kit');download('generate','examples/Discovery-Kit.zip');click('close')
 page.goto('http://127.0.0.1:%s/'%server.server_port);ready()
 page.evaluate('navigator.serviceWorker.ready');page.wait_for_function('!!navigator.serviceWorker.controller')
 ctx.set_offline(True);page.reload();ready()
 page.keyboard.press('Tab')
 for i in range(80):
  if page.evaluate("document.activeElement.id==='step2'"):break
  page.keyboard.press('Tab')
 page.keyboard.press('Enter')
 for i in range(60):
  if page.evaluate("document.activeElement.id==='shape'"):break
  page.keyboard.press('Tab')
 page.keyboard.press('Home');page.keyboard.press('Enter');ready()
 assert 'Cylinder' in page.inner_text('#name')
 for i in range(60):
  if page.evaluate("document.activeElement.id==='download'"):break
  page.keyboard.press('Shift+Tab')
 with page.expect_download(timeout=35000) as d:page.keyboard.press('Enter')
 d.value.save_as('offline.zip')
 print('errors',errors,'requests',set(requests))
 assert not errors and all(x.startswith(('blob:','file:','http://127.0.0.1:','data:')) for x in requests)
 print('PASS')
