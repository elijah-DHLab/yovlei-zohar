from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlparse,unquote
import mimetypes, json
root=Path(__file__).resolve().parents[1]; errors=[]; bad=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);ctx=b.new_context(viewport={'width':1500,'height':1000});page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  u=urlparse(r.request.url)
  if u.hostname!='edition.test':return r.abort()
  f=root/unquote(u.path).lstrip('/'); f=f/'index.html' if f.is_dir() else f
  if not f.exists():bad.append(u.path);return r.fulfill(status=404,body='not found')
  typ=mimetypes.guess_type(str(f))[0] or 'application/octet-stream'
  if f.suffix=='.js':typ='text/javascript'
  return r.fulfill(status=200,content_type=typ,body=f.read_bytes())
 import base64,re
 cache={}
 def bundle(name):
  if name not in cache:
   src=(root/'app'/name).read_text()
   src=re.sub(r"(?<=from )['\"]\./([^'\"]+)['\"]",lambda m:repr(bundle(m.group(1))),src)
   cache[name]='data:text/javascript;base64,'+base64.b64encode(src.encode()).decode()
  return cache[name]
 page.expose_function('localAsset',lambda u:json.loads((root/u).read_text()) if u.startswith('data/') else None)
 h=(root/'index.html').read_text();h=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (root/m.group(1)).read_text()+'</style>',h);h=re.sub(r'<script type="module" src="[^"]+"></script>','',h);h=re.sub(r' src="https://[^"]+"','',h)
 page.set_content(h);page.evaluate('''()=>{window.fetch=async u=>({ok:true,json:()=>localAsset(String(u))});history.replaceState=()=>{};const store={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v}})}''');page.evaluate('(u)=>import(u)',bundle('edition.js'));page.wait_for_selector('.passage',timeout=20000);print('reader',page.locator('#title').inner_text(),flush=True)
 page.click('#addColumn');page.locator('#picker [data-add=CR]').click();page.wait_for_selector('.aligned-row')
 def align():return page.evaluate('''()=>[...document.querySelectorAll('.aligned-row')].every(r=>{let a=[...r.querySelectorAll('.passage')].map(p=>p.getBoundingClientRect());return a.every(x=>Math.abs(x.top-a[0].top)<1&&Math.abs(x.height-a[0].height)<1)})''')
 assert align();page.locator('[data-act=app]').first.click();page.locator('details[data-app] summary').first.click();assert align();print('shared row geometry + apparatus PASS',flush=True)
 page.click('#scoreMode');page.wait_for_selector('.score-line');print('score rows',page.locator('.score-line').count(),'direct',page.locator('.score-line:not(.fallback)').count(),flush=True);assert page.locator('.score-text').count();assert page.evaluate("[...document.querySelectorAll('.score-text')].some(e=>e.textContent.includes('\\t'))")
 page.screenshot(path='/mnt/data/yz6-score.png');page.locator('header [data-info=about]').click();page.wait_for_selector('#infoBody h1');assert page.locator('#infoWorkspace').is_visible();assert page.locator('#toc').is_visible();assert page.locator('#infoBody h1').inner_text()=='מהדורה סינופטית דיגיטלית';page.locator('#infoNav [data-info=signs]').click();page.wait_for_selector('#infoBody table');assert page.locator('#infoBody tbody tr').count()==22;page.locator('#infoNav [data-info=intro]').click();page.wait_for_selector('#infoBody .source-intro');page.locator('#infoNav [data-return-previous]').click();assert page.locator('#reader').is_visible();print('About/intro/signs/return in one document PASS',flush=True)
 page.click('#modelTab');page.wait_for_selector('#stemmaNode');page.select_option('#stemmaNode','neofiti');assert 'ניאופיטי' in page.locator('#stemmaDetail').inner_text();page.evaluate("document.querySelector('#modelBody img').src='data:image/png;base64,'+"+repr(base64.b64encode((root/'app/assets/stemma-source.png').read_bytes()).decode()));page.screenshot(path='/mnt/data/yz6-model.png');page.locator('[data-model=families]').first.click();page.wait_for_selector('#modelBody table');assert page.locator('#modelBody table').count()>=3;page.locator('#modelNav [data-model=divisions]').click();page.wait_for_selector('[data-div=A]');page.click('[data-div=A]');page.wait_for_selector('#divisionHits [data-gounit]');page.locator('#modelNav [data-model=coverage]').click();page.wait_for_selector('#covRun');page.click('#covRun');page.wait_for_selector('#covResults table');assert page.locator('#covResults tbody tr').count()==9;print('model pages and computed coverage PASS',flush=True)
 page.click('#advancedLabel');page.wait_for_selector('#advancedNav');assert page.locator('#advancedNav [data-legacy]').count()==7
 for tab in ['unit','families','search','witness','notes','map','text']:
  page.locator(f'#advancedNav [data-legacy={tab}]').click();assert page.locator(f'#advancedNav [data-legacy={tab}]').get_attribute('aria-pressed')=='true';assert ('t='+tab) in page.locator('#legacyFrame').get_attribute('src');print('legacy navigation state',tab,'PASS',flush=True)
 page.screenshot(path='/mnt/data/yz6-advanced.png');page.click('#readingTab');page.wait_for_selector('#reader');assert page.locator('#legacyWorkspace').is_hidden();print('return to reader PASS; embedded network integration not tested',flush=True)
 page.click('#philologyTab');page.wait_for_selector('#pcontent h3');page.click('#researchTab');page.wait_for_selector('#result h2');print('research and philology PASS',flush=True)
 print('page errors',errors,'404',bad,flush=True);assert not errors,errors;b.close()
