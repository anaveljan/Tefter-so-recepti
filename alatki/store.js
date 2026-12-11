/* ===== Складиште: GitHub (recepti.json + slike/) ===== */
var LOCALPH={};
const BR="main";
function ghRepo(){
  try{const s=JSON.parse(localStorage.getItem("gh-repo")||"null");if(s&&s.owner&&s.repo)return s}catch(e){}
  const h=location.hostname.match(/^([\w-]+)\.github\.io$/i);if(!h)return null;
  const seg=location.pathname.split("/").filter(Boolean)[0];return{owner:h[1],repo:seg||h[1]+".github.io"}}
const REPO=ghRepo();
const tok=()=>localStorage.getItem("gh-token")||"";
const API=p=>`https://api.github.com/repos/${REPO.owner}/${REPO.repo}/contents/${p}`;
const hdr=()=>{const h={"Accept":"application/vnd.github+json"};if(tok())h.Authorization="Bearer "+tok();return h};
const dec=b=>new TextDecoder().decode(Uint8Array.from(atob(String(b).replace(/\s/g,"")),c=>c.charCodeAt(0)));
function b64bytes(u8){let s="";for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)}
const enc=t=>b64bytes(new TextEncoder().encode(t));
async function ghGet(){
  const r=await fetch(API("recepti.json")+"?ref="+BR+"&t="+Date.now(),{headers:hdr(),cache:"no-store"});
  if(r.status===401){const e=new Error("auth");e.auth=true;throw e}
  if(!r.ok)throw new Error("get "+r.status);
  const j=await r.json();return{list:JSON.parse(dec(j.content)),sha:j.sha}}
async function ghPut(path,b64,msg,sha){
  const r=await fetch(API(path),{method:"PUT",headers:{...hdr(),"Content-Type":"application/json"},body:JSON.stringify({message:msg,content:b64,branch:BR,...(sha?{sha}:{})})});
  if(r.status===401||r.status===403){const e=new Error("auth");e.auth=true;throw e}
  if(r.status===409||r.status===422){const e=new Error("conflict");e.conflict=true;throw e}
  if(!r.ok)throw new Error("put "+r.status);return r.json()}
async function commit(mut,msg){
  for(let i=0;;i++){
    const{list,sha}=await ghGet();const nl=mut(list);
    try{await ghPut("recepti.json",enc(JSON.stringify(nl,null,1)+"\n"),msg,sha);apply(nl);return}
    catch(e){if(!e.conflict||i>=3)throw e}}}
function apply(list){
  all=(Array.isArray(list)?list:[]).filter(r=>r&&r.title);recipes=all.filter(r=>!r.deleted);
  try{localStorage.setItem("rec-cache",JSON.stringify(all))}catch(e){}
  const nt=all.length-recipes.length;$("#trash").hidden=!(nt&&db);$("#trash").textContent="Корпа ("+nt+")";
  $("#warn").innerHTML="";loaded=true;render();
  if(!openedHash){const h=location.hash.slice(1);if(h&&recipes.some(r=>r.id===h)){openedHash=true;openView(h)}}}
col={doc:id=>({
  set:d=>commit(l=>{const r={...d,id};const k=l.findIndex(x=>x.id===id);if(k<0)l.push(r);else l[k]=r;return l},(d.deleted?"Корпа: ":"Рецепт: ")+(d.title||id)),
  delete:()=>commit(l=>l.filter(x=>x.id!==id),"Избришан рецепт: "+id)})};
assets={upload:async f=>{
  const blob=await shrink(f);const id=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,"0")).join("");
  await ghPut("slike/"+id+".jpg",b64bytes(new Uint8Array(await blob.arrayBuffer())),"Фотографија",null);
  LOCALPH[id]=URL.createObjectURL(blob);return id}};
async function shrink(f){
  try{const bm=await createImageBitmap(f);const s=Math.min(1,1400/Math.max(bm.width,bm.height));
    const c=document.createElement("canvas");c.width=Math.round(bm.width*s);c.height=Math.round(bm.height*s);c.getContext("2d").drawImage(bm,0,0,c.width,c.height);
    return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(),"image/jpeg",0.85))}catch(e){return f}}
/* Слика што уште не е објавена на страницата: земи ја директно од GitHub */
document.addEventListener("error",e=>{const im=e.target;if(!(im instanceof HTMLImageElement)||im.dataset.fb||!REPO)return;
  const m=(im.getAttribute("src")||"").match(/^slike\/([\w-]+)\.jpg$/);if(!m)return;im.dataset.fb="1";
  im.src=`https://raw.githubusercontent.com/${REPO.owner}/${REPO.repo}/${BR}/slike/${m[1]}.jpg`},true);

async function loadAll(){
  try{if(REPO){const{list}=await ghGet();apply(list);return}}catch(e){if(e.auth){localStorage.removeItem("gh-token");db=null}}
  try{const r=await fetch("recepti.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)throw 0;apply(await r.json())}
  catch(e){if(!all.length){loaded=true;$("#warn").innerHTML='<div class="note">Нема интернет, а рецептите уште не се зачувани на телефонот. Пробај повторно кога ќе имаш интернет.</div>';render()}}}
db=tok()&&REPO?true:null;
try{const c=JSON.parse(localStorage.getItem("rec-cache")||"null");if(Array.isArray(c)&&c.length)apply(c)}catch(e){}
loadAll();
let lastLoad=Date.now();
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&Date.now()-lastLoad>30000){lastLoad=Date.now();loadAll()}});

function openSettings(fromAdd){
  const d=$("#setd"),has=!!tok();
  const link=REPO?`https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent("Мои рецепти")}&description=${encodeURIComponent("Уредување рецепти од апликацијата")}&target_name=${encodeURIComponent(REPO.owner)}&expires_in=none&contents=write`:"https://github.com/settings/personal-access-tokens/new";
  d.innerHTML=`<div class="dh"><h2>${fromAdd?"Додавање рецепти":"Поставки"}</h2><button class="x" data-close aria-label="Затвори">✕</button></div><div class="db">
  ${has?`<p>✓ Овој уред е поврзан. Можеш да додаваш, уредуваш и бришеш рецепти.</p><div class="foot"><button class="btn ghost" id="tokoff">Исклучи уредување на овој уред</button></div>`:
  `<p>${fromAdd?"Рецепти можеш секогаш да додаваш преку Claude: прати слика од рецептот и тој ќе се појави тука.":""} За да додаваш и уредуваш и директно од апликацијата, овој уред треба еднаш да се поврзе со GitHub:</p>
  <ol style="line-height:1.6;padding-inline-start:22px">
   <li><a href="${link}" target="_blank" rel="noopener">Отвори ја оваа страница на GitHub</a> (најави се ако те праша).</li>
   <li>Кај <b>Repository access</b> избери <b>Only select repositories</b> и одбери <b>${esc(REPO?REPO.repo:"recepti")}</b>.</li>
   <li>Кај <b>Permissions</b> → <b>Contents</b> избери <b>Read and write</b>.</li>
   <li>Долу притисни <b>Generate token</b>, па копирај го кодот што почнува со <b>github_pat_</b>.</li>
   <li>Залепи го тука и притисни Поврзи.</li></ol>
  <label class="f">Код (token)<input id="tokin" autocomplete="off" placeholder="github_pat_…"></label>
  <div class="foot"><button class="btn pri" id="tokok">Поврзи</button><button class="btn ghost" data-close>Откажи</button></div>`}
  <p style="font-size:14px;color:var(--mute);margin-top:14px">Кодот останува само на овој уред.</p></div>`;
  if(!d.open)d.showModal()}
document.addEventListener("click",async e=>{const t=e.target.closest("button");if(!t)return;
  if(t.id==="tokoff"){localStorage.removeItem("gh-token");db=null;$("#setd").close();render();toast("Уредувањето е исклучено на овој уред.")}
  if(t.id==="tokok"){const v=$("#tokin").value.trim();if(!v)return;t.disabled=true;t.textContent="Проверувам…";
    try{if(!REPO)throw 0;const r=await fetch(`https://api.github.com/repos/${REPO.owner}/${REPO.repo}`,{headers:{Authorization:"Bearer "+v,Accept:"application/vnd.github+json"}});const j=await r.json();
      if(!r.ok||!j.permissions||!j.permissions.push)throw 0;
      localStorage.setItem("gh-token",v);db=true;$("#setd").close();apply(all);toast("Поврзано! Сега можеш да додаваш рецепти.")}
    catch(err){t.disabled=false;t.textContent="Поврзи";toast("Кодот не работи. Провери дали е избран рецептот и „Read and write“.")}}});
