from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlparse,unquote
import mimetypes,base64,json
from PIL import Image
from io import BytesIO
root=Path(__file__).resolve().parents[3]; out=root/'docs/design/captures'; out.mkdir(parents=True,exist_ok=True); url='https://chrono.test/docs/design/prototype-v2/index.html'
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox']); print(b.version)
 for name,size in [('desktop',(1920,1080)),('tablette',(1024,768)),('mobile',(390,844))]:
  page=b.new_page(viewport=dict(zip(('width','height'),size)),device_scale_factor=1); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   path=root/unquote(urlparse(r.request.url).path).lstrip('/')
   if path.is_file():r.fulfill(path=path,content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream')
   else:r.fulfill(status=404,body='not found')
  page.route('https://chrono.test/**',route);page.route('https://data.geopf.fr/**',lambda r:r.abort())
  src=root/'docs/design/prototype-v2'; html=(src/'index.html').read_text(); css=(src/'style.css').read_text(); js=(src/'app.js').read_text()
  def data(p):
   im=Image.open(p).convert('RGB'); buf=BytesIO(); im.save(buf,format='WEBP',quality=90); return 'data:image/webp;base64,'+base64.b64encode(buf.getvalue()).decode()
  imgs={p.name:data(p) for p in (root/'docs/illustrations/saint-barthelemy').glob('*.png')}; js='const dataImages='+json.dumps(imgs)+';'+js.replace('${base+file}','${dataImages[file]}').replace('../../cartographie/fourasse_relief_local.png',data(root/'docs/cartographie/fourasse_relief_local.png'))
  html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>').replace('<script src="app.js"></script>','<script>'+js+'</script>');page.set_content(html);page.wait_for_timeout(250)
  for route_name in ['accueil','carte','visite/1']:
   page.evaluate('(h)=>location.hash=h',route_name);page.wait_for_timeout(350); page.screenshot(path=str(out/f'{name}-{route_name.split("/")[0]}.png'),animations='disabled'); assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(name,route_name)
  page.locator('[data-poi]').first.click();assert page.locator('dialog').is_visible();page.screenshot(path=str(out/f'{name}-fiche.png'));page.keyboard.press('Escape');assert not page.locator('dialog').is_visible()
  page.locator('[data-scene="0"]').first.click();page.wait_for_timeout(300);assert 'Le vallon' in page.locator('.scene-bottom h3').inner_text();page.screenshot(path=str(out/f'{name}-aerien.png'))
  page.locator('[data-scene="1"]').first.click();page.wait_for_timeout(300);page.locator('[data-scene="2"]').first.click();page.wait_for_timeout(300);page.screenshot(path=str(out/f'{name}-habitation.png'))
  page.locator('nav a[href="#carte"]').click();page.wait_for_timeout(200);page.locator('[data-compare]').click();assert page.locator('dialog').is_visible();page.screenshot(path=str(out/f'{name}-comparaison.png'));page.keyboard.press('Escape')
  page.locator('[data-layer="hyp"]').uncheck();assert not page.locator('.geo .work-zone').count();page.locator('[data-layer="hyp"]').check();assert page.locator('.geo .work-zone').count();page.locator('[data-era="0"]').click();assert page.locator('.pin').inner_text()=='Fourasse';page.locator('[data-era="1"]').click();assert page.get_by_text('Visite non disponible').is_disabled();page.locator('[data-era="2"]').click();page.locator('[data-ortho]').click();page.wait_for_timeout(400);assert 'indisponible' in page.locator('#mapStatus').inner_text();page.locator('[data-ortho]').click();page.locator('nav a[href="#dossier"]').click();page.wait_for_timeout(150);assert page.locator('.dossier article').count()==7;assert not errors,errors;print(name,size,'OK');page.close()
 b.close()
