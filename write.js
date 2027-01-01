'use strict';
(()=>{
const $=id=>document.getElementById(id), draft=new Map();
const form=document.querySelector('form');
let previous='', url='', size='';
const fields=['body','end','sign'];
function edits(){return Object.fromEntries(fields.map(k=>[k,$(k).value]))}
function load(){
  if(previous)draft.set(previous,edits());
  const lang=$('language').value,kind=$('kind').value;
  previous=lang+kind;
  const values=draft.get(previous)||Letters.copy[lang][kind];
  for(const key of fields)$(key).value=values[key];
  $('name').placeholder=(lang==='zh'?(kind==='friend'?'小林':'王老师'):(kind==='friend'?'Alex':'Professor Smith'));
  update();
}
function update(){
  const lang=$('language').value,kind=$('kind').value,name=$('name').value.trim();
  const base=Letters.copy[lang][kind];
  const data={lang,kind,name};
  for(const key of fields)data[key]=$(key).value.trim()||base[key];
  const code=Letters.hash(data);
  const note=Letters.content(Letters.parse(code),lang);
  document.querySelector('.sample').lang=lang==='zh'?'zh-Hans':'en';
  $('salutation').textContent=note.dear;
  $('previewDate').textContent=Letters.copy[lang].date;
  for(const key of ['dear',...fields])$('preview'+key[0].toUpperCase()+key.slice(1)).textContent=note[key];
  $('ending').textContent=kind==='supervisor'?'Cambridge':'Ningbo';
  const loc=new URL('./',document.baseURI);
  loc.hash=code;
  url=loc.href;
  $('preview').href=url;
  $('address').value=url;
  const bytes=new TextEncoder().encode(url).length;
  size=bytes+' bytes in the URL'+(bytes>130?' · Check tag capacity before writing.':'');
  $('result').textContent=size;
}
form.onsubmit=e=>e.preventDefault();
for(const id of ['language','kind'])$(id).addEventListener('change',load);
for(const id of ['name',...fields])$(id).addEventListener('input',update);
$('copy').onclick=async()=>{
  if(!form.reportValidity())return;
  const value=url;
  try{
    await navigator.clipboard.writeText(value);
    if(value===url)$('result').textContent='Link copied · '+size;
  } catch {
    $('address').focus();$('address').select();
    $('result').textContent='Link selected. Use Copy on your device.';
  }
};
$('address').onclick=()=>$('address').select();
load();
})();
