import re,sys
src=open('/home/user/src/artifact.html',encoding='utf-8').read()
def rep(old,new,count=1):
    global src
    n=src.count(old)
    if n!=count: sys.exit(f"count {n} for {old[:70]!r}")
    src=src.replace(old,new)
# head: PWA
src=re.sub(r'<meta name="claude:search"[^>]*>\n','',src)
rep('<meta name="viewport" content="width=device-width, initial-scale=1">',
 '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<meta name="theme-color" content="#b8caa5">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icons/icon-192.png">\n<link rel="apple-touch-icon" href="icons/icon-192.png">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">')
# nav: settings button
rep('<button class="btn pri" id="add">+ Нов рецепт</button>',
 '<button class="btn pri" id="add">+ Нов рецепт</button><button class="btn" id="setb" aria-label="Поставки" title="Поставки">⚙</button>')
rep('<span>Рецептите се чуваат безбедно и се достапни од секој уред.</span>',
 '<span>Рецептите се чуваат на GitHub и се достапни од секој уред.</span>')
rep('<dialog id="imgd"></dialog>','<dialog id="imgd"></dialog>\n<dialog id="setd"></dialog>')
# photo urls
rep('const purl=x=>"/_blob/"+pid(x);','const purl=x=>LOCALPH[pid(x)]||"slike/"+pid(x)+".jpg";')
rep('const PAGE="https://claude.ai/artifact/NCysoCX69mAvrcNcR5t5RX";','const PAGE=location.origin+location.pathname;')
# remove AI fill button
rep("${isNew&&canImg?'<button type=\"button\" class=\"btn\" id=\"imgfill\" style=\"justify-self:start\">Пополни од слика од екран</button>':\"\"}","")
# uploads
rep('async function uploadPhotos(files){if(!assets)return[];const out=[];for(const f of files){try{const a=await assets.upload(f);if(a&&a.id)out.push(a.id)}catch(e){toast("Една фотографија не се качи.")}}return out}',
 'async function uploadPhotos(files){if(!assets)return[];const out=[];for(const f of files){try{const id=await assets.upload(f);if(id)out.push(id)}catch(e){toast("Една фотографија не се качи.")}}return out}')
# save via GitHub
rep('''  try{await col.doc(r.id).set(d);return true}catch(e){toast("Грешка при зачувување. Пробај повторно.");return false}}''',
 '''  try{await col.doc(r.id).set(d);return true}catch(e){toast(e&&e.auth?"Клучот за уредување не важи. Провери во Поставки.":"Грешка при зачувување. Провери интернет и пробај повторно.");return false}}''')
# downloads -> share / download
rep('const dl=await claude.use("downloads").catch(()=>null);','const dl=true;')
rep('async function saveImg(){if(!imgBlob)return;try{const dl=await claude.use("downloads");if(!dl)throw 0;await dl.save({filename:imgName,data:imgBlob});toast("Сликата е зачувана.")}catch(e){toast("Сликата не е зачувана.")}}',
 '''async function saveImg(){if(!imgBlob)return;const f=new File([imgBlob],imgName,{type:"image/jpeg"});
  try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(e){if(e&&e.name==="AbortError")return}
  const a=document.createElement("a");a.href=URL.createObjectURL(imgBlob);a.download=imgName;document.body.appendChild(a);a.click();a.remove();toast("Сликата е зачувана.")}''')
rep('<button class="btn" id="saveimg">Зачувај ја сликата</button>','<button class="btn" id="saveimg">${navigator.canShare?"Сподели или зачувај":"Зачувај ја сликата"}</button>')
# add button
rep('$("#add").addEventListener("click",()=>{if(!db){toast("Складиштето сè уште се поврзува…");return}openEdit(null)});',
 '$("#add").addEventListener("click",()=>{if(!db){openSettings(true);return}openEdit(null)});\n$("#setb").addEventListener("click",()=>openSettings(false));')
# remove AI import block (from /* Од слика ... to let openedHash)
i=src.index('/* Од слика'); j=src.index('let openedHash=false;')
keep='let canImg=false;\n$("#phfile").addEventListener("change",async e=>{const fs=[...e.target.files];e.target.value="";if(!fs.length)return;toast("Ги качувам фотографиите…");const ids=await uploadPhotos(fs);editPhotos.push(...ids);drawPhs();if(ids.length)toast("Фотографиите се додадени. Притисни Зачувај.")});\n\n'
assert '$("#phfile")' in src[i:j]
src=src[:i]+keep+src[j:]
# data loading
i=src.index('const fail=setTimeout('); j=src.index('</script>')
src=src[:i]+open('/home/user/build/store.js',encoding='utf-8').read()+'\n}\n'+src[j:]
src=src.replace('</body>','<script>if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));</script>\n</body>')
open('/home/user/app/index.html','w',encoding='utf-8').write(src)
print("ok",len(src))
