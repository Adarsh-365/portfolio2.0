"""Build a portable, single-file copy of Portfolio City. Python 3, no packages."""
import base64
import json
from pathlib import Path

root = Path(__file__).resolve().parent
site = root / 'dist'
def read(file):
    return (site / file).read_text(encoding='utf8')
def inline(file, mime):
    return 'data:' + mime + ';base64,' + base64.b64encode(file.read_bytes()).decode('ascii')

assets = {p.stem: inline(p, 'image/webp') for p in sorted((site/'town').glob('*.webp'))}
css = read('style.css')
for p in site.glob('*.woff2'):
    css = css.replace(p.name, inline(p, 'font/woff2'))
licenses = '\n'.join(read(file) for file in ['fredoka-LICENSE.txt','nunito-LICENSE.txt'])
html = read('index.html').replace('town/avatar.webp', assets['avatar'])
html = html.replace('<link rel="stylesheet" href="style.css">','<style>\n'+css+'\n</style>')
html = html.replace('<script src="data.js"></script>','<script>\nwindow.TOWN_ASSETS='+json.dumps(assets)+';\n'+read('data.js')+'\n</script>')
html = html.replace('<script src="app.js"></script>','<script>\n'+read('app.js')+'\n</script>')
html = html.replace('</body>', '<!--\n'+licenses.replace('--','- -')+'\n-->\n</body>')
out = root/'Adarsh-Portfolio-City.html'
out.write_text(html,encoding='utf-8')
print('Ready',out)
