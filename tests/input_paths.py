import os, pathlib, base64
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':1280,'height':850},offline=True)
 p.set_default_timeout(15000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(pathlib.Path('Gripform-Offline.html').resolve().as_uri())
 p.click('#measure')
 data=base64.b64encode(pathlib.Path('examples/Photo/End.png').read_bytes()).decode()
 for event in ['paste','drop']:
  p.evaluate("""([name,data])=>{const d=new DataTransfer();d.items.add(new File([Uint8Array.from(atob(data),v=>v.charCodeAt(0))],'end.png',{type:'image/png'}));if(name==='paste')document.dispatchEvent(new ClipboardEvent(name,{clipboardData:d}));else document.querySelector('#dropPhoto').dispatchEvent(new DragEvent('drop',{dataTransfer:d}))}""",[event,data])
  p.wait_for_selector('#correct:enabled');print(event,'detected markers')
  if event=='paste':p.click('#forgetPhoto')
 p.click('#correct');p.wait_for_selector('#method');p.select_option('#method','shape')
 c=p.locator('#photoCanvas');c.scroll_into_view_if_needed();w,h=c.evaluate('c=>[c.clientWidth,c.clientHeight]')
 for x,y in [(.36,.42),(.64,.42),(.64,.58),(.36,.58)]:
  c.click(position={'x':x*w,'y':y*h})
 assert p.locator('#pointList option').count()==5
 p.select_option('#pointList','0');c.focus();c.press('ArrowRight');c.press('Enter');p.click('#photoUndo');print('Manual points',p.inner_text('#photoRead'))
 assert not p.is_disabled('#recordPhoto')
 assert not errors
 print('PASS')
