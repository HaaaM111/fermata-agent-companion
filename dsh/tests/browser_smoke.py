"""Browser smoke test. Optional; needs Chromium + Python Playwright."""
import json,os,subprocess,tempfile,time,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory(prefix='fermata-browser-') as td:
 env={**os.environ,'FERMATA_RUNTIME_DIR':td,'FERMATA_PORT':'0','FERMATA_IDLE_TIMEOUT':'30000'}
 proc=subprocess.Popen(['node','src/server.mjs'],cwd=root,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
 try:
  for _ in range(80):
   try:
    config=json.loads((Path(td)/'connection.json').read_text())
    break
   except (OSError,ValueError):time.sleep(.1)
  else:raise RuntimeError('server failed to start')
  port=config['port'];token=config['token']; url=f'http://127.0.0.1:{port}'
  with sync_playwright() as pl:
   browser=pl.chromium.launch(headless=True, **({'executable_path':shutil.which('chromium'),'args':['--no-sandbox']} if shutil.which('chromium') else {}))
   for w,h in [(1440,900),(390,844)]:
    page=browser.new_page(viewport={'width':w,'height':h},reduced_motion='reduce')
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url+'/companion.html',wait_until='domcontentloaded')
    page.wait_for_timeout(300)
    assert page.get_by_text('Explore the states.').count()==1
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
    assert 'available' in page.locator('#connection-label').inner_text()
    assert not page.locator('.fermata-hud').first.get_attribute('data-mode') or page.locator('.fermata-hud').first.get_attribute('data-mode')=='idle'
    import urllib.request
    data=json.dumps({'state':'tool'}).encode()
    rq=urllib.request.Request(url+'/api/event',data=data,headers={'Content-Type':'application/json','X-Fermata-Token':token},method='POST')
    with urllib.request.urlopen(rq,timeout=2) as response: assert response.status==200
    page.wait_for_timeout(220)
    assert page.locator('.fermata-hud').first.get_attribute('data-mode')=='tool'
    assert page.locator('.fermata-hud .ink-art').count()==1
    data=json.dumps({'state':'idle'}).encode()
    rq=urllib.request.Request(url+'/api/event',data=data,headers={'Content-Type':'application/json','X-Fermata-Token':token},method='POST')
    with urllib.request.urlopen(rq,timeout=2) as response:assert response.status==200
    page.wait_for_timeout(180)
    assert page.locator('.fermata-hud').first.get_attribute('data-mode')=='idle'
    assert not errors,errors
    print('PASS browser',w,'live events, artwork, Idle and no errors')
    page.close()
   browser.close()
 finally:
  proc.terminate()
  try:proc.wait(timeout=4)
  except:proc.kill()
