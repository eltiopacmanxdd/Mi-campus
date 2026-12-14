from pathlib import Path
import base64,json
root=Path(__file__).resolve().parent
a=root/'app/src/main/assets'
html=(a/'index.html').read_text()
data={key:base64.b64encode((a/(key+'.bin')).read_bytes()).decode('ascii') for key in ['model','core','worker','wasm']}
html=html.replace('<link rel="stylesheet" href="campus.css">','<style>'+(a/'campus.css').read_text()+'</style>')
html=html.replace('<script src="calendar.js"></script>','<script>'+(a/'calendar.js').read_text()+'</script>')
html=html.replace('<script src="campus.js"></script>','<script>window.offlineOCR='+json.dumps(data)+';</script><script>'+(a/'campus.js').read_text()+'</script>')
(root/'Mi-campus-0.3.html').write_text(html)
