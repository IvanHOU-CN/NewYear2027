const TagLetters=(()=>{
  const isTag=code=>/^#[a-f0-9]{32}$/.test(code);
  function key(code){
    if(!isTag(code))throw Error('Invalid link');
    const bytes=Uint8Array.from(code.slice(1).match(/../g),x=>parseInt(x,16));
    return crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt']);
  }
  const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
  const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
  async function seal(code,value){
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(code),new TextEncoder().encode(value));
    return [b64(iv),b64(data)];
  }
  async function read(code,entries){
    if(!Array.isArray(entries)||entries.length>10)throw Error('Bad file');
    const k=await key(code);
    for(const [nonce,box] of entries){
      try{
        const result=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(nonce)},k,bytes(box));
        return new TextDecoder().decode(result);
      }catch{}
    }
    return null;
  }
  async function resolve(code){
    if(!isTag(code))return code;
    try{
      const response=await fetch('tags.json',{cache:'no-store',referrerPolicy:'no-referrer'});
      if(!response.ok)throw Error('Pending');
      return await read(code,await response.json())||'#en';
    }catch{return '#en'}
  }
  return {resolve,read,seal,isTag};
})();
'use strict';
(async()=>{
const el=id=>document.getElementById(id);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const score=el('score');
const cinema=el('cinema'),movie=el('movie'),watch=el('watch');
const labels={
  en:['Watch the film','Back to letter','The letter’s journey','The film couldn’t load. Check your connection and try again.','Retry'],
  zh:['观看短片','返回贺信','一封信的旅程','短片暂时无法播放，请检查网络后重试。','重试']
};
const stages=['cover','journey','celebrate','letter'];
let data=Letters.parse(await TagLetters.resolve(location.hash)), lang=data.lang;
let playing=false, muted=false, pausedAt=0, startedAt=null, frame=0, wishIndex=0, fadeWish;
let current='cover';
// Start decoding while the envelope is still on screen. Hold the cover briefly
// on slower connections so the characters and the bridge appear together.
const art=['landscape','run','gallop'].map(el);
const decoded=Promise.allSettled(art.map(img=>img.decode?.()));
let prepared=false;
decoded.then(()=>{prepared=true});
const text=(node,s)=>node.textContent=s;
const attr=(node,key,value)=>node.setAttribute(key,String(value));
const words=()=>Letters.copy[lang];
function audioLabel(){
  const enabled=!muted;
  attr(el('sound'),'aria-pressed',enabled);
  attr(el('sound'),'aria-label',words().music[Number(enabled)]);
}
const article=document.querySelector('article');
function scrollCue(){
  const sign=el('signature');
  const remaining=sign.offsetTop+sign.offsetHeight-article.clientHeight-article.scrollTop;
  el('more').hidden=remaining<4;
  el('more').textContent=lang==='zh'?'向上滑动，继续阅读':'Scroll for more';
}
article.addEventListener('scroll',scrollCue,{passive:true});
const observer=new ResizeObserver(scrollCue);
observer.observe(article);observer.observe(el('message'));observer.observe(el('signature'));
document.fonts.ready.then(scrollCue);
function language(next){
  lang=next;
  const c=words(),note=Letters.content(data,lang);
  document.documentElement.lang=lang==='zh'?'zh-Hans':'en';
  document.title=c.title;
  const [watchText,back,title,error,retry]=labels[lang];
  text(el('watchLabel'),watchText);text(el('return').querySelector('span'),back);
  text(el('movieTitle'),title);text(el('problem').querySelector('p'),error);text(el('retry'),retry);
  for(const id of ['happy','date','cheer'])text(el(id),c[id]);
  text(el('from'),note.sign==='Ivan'?c.from:(lang==='zh'?'来自 '+note.sign+' 的一份心意':'A little wish from '+note.sign));
  text(el('new'),c.year);
  text(el('line1'),c.verse[0]);text(el('line2'),c.verse[1]);
  for(const id of ['open','replay'])text(el(id).querySelector('span'),c[id]);
  attr(el('drum'),'aria-label',c.drum);attr(el('lamb'),'aria-label',c.extra);
  text(el('dear'),note.dear);
  el('message').replaceChildren(...note.body.split(/\n\s*\n/).map(s=>{const p=document.createElement('p');text(p,s);return p}));
  text(el('closing'),note.end);text(el('signature'),note.sign);
  el('signature').classList.toggle('written',note.sign==='Ivan');
  el('signature').classList.toggle('hanzi',/[^\u0000-\u024f]/.test(note.sign));
  Film.inscribe(lang,note.sign);
  el('wish').classList.remove('on');audioLabel();
  article.scrollTop=0;requestAnimationFrame(scrollCue);
}
function music(restart=false){
  if(restart||score.ended)score.currentTime=0;
  else syncScore();
  score.play().catch(error=>{
    if(error.name!=='AbortError'){muted=true;audioLabel()}
  });
}
// The bridge stays visible during the crossfade even after it becomes inert.
// Retire the camera and runners together once the outgoing section is transparent.
const bridge=el('journey');
bridge.addEventListener('transitionend',event=>{
  if(event.target!==bridge||event.propertyName!=='opacity'||current!=='celebrate')return;
  bridge.classList.remove('moving');
  Cast.enter('celebrate');
});
function show(stage){
  current=stage;
  document.body.dataset.scene=stage;
  for(const id of stages){
    const on=stage===id;
    el(id).inert=!on;attr(el(id),'aria-hidden',!on);
  }
  if(stage==='letter') {
    const letter=document.querySelector('article');
    letter.scrollTop=0;scrollCue();letter.focus({preventScroll:true});
  }
  text(el('announcement'),stage==='journey'?words().verse.join(' '):stage==='celebrate'?words().cheer:'');
  Air.enter(stage);
  if(stage!=='celebrate'){
    bridge.classList.toggle('moving',stage==='journey');
    Cast.enter(stage);
  }
}
function finish(){
  cancelAnimationFrame(frame);playing=false;
  document.body.classList.remove('waiting');
  Film.finish();
  if(current!=='letter')show('letter');
  watch.hidden=false;
}
function run(now){
  if(!playing)return;
  if(!prepared&&current==='cover'&&now-startedAt<5500){
    document.body.classList.add('waiting');
    frame=requestAnimationFrame(run);return;
  }
  if(document.body.classList.contains('waiting')){
    document.body.classList.remove('waiting');
    startedAt=now;
    if(!score.paused)score.currentTime=0;
  }
  const t=Math.max(0,now-startedAt)/1000;
  if(t>=22.5||motion.matches){finish();return}
  if(t>=18.52&&current!=='letter')show('letter');
  else if(t>=11.71&&t<18.52&&current!=='celebrate')show('celebrate');
  else if(t>=1.03&&t<11.71&&current==='cover')show('journey');
  Film.seek(t);
  frame=requestAnimationFrame(run);
}
function start(){
  if(playing||current!=='cover')return;
  startedAt=performance.now();
  if(!muted)music(true);
  if(motion.matches){finish();return}
  playing=true;Film.start();
  Cast.respond('drum');
  Air.toss(el('drum'));
  frame=requestAnimationFrame(run);
}
// Only request the selected ending when the reader taps the film button.
let returnMusic=false;
function playFilm(){
  el('problem').hidden=true;
  movie.muted=muted;
  movie.poster='films/first.jpg';
  movie.src=data.kind==='supervisor'?'films/Cambridge.mp4':'films/Ningbo.mp4';
  movie.play().catch(e=>{
    if(cinema.open && e.name==='NotSupportedError')el('problem').hidden=false;
  });
}
watch.onclick=()=>{
  if(current!=='letter'||playing||cinema.open)return;
  returnMusic=!score.paused && !score.ended;
  score.pause();resumeAudio=false;
  cinema.showModal();Cast.pause();Air.pause();
  playFilm();
};
movie.addEventListener('error',()=>{
  if(cinema.open && movie.hasAttribute('src'))el('problem').hidden=false;
});
el('retry').onclick=playFilm;
function leaveFilm(restore=true){
  if(!cinema.open)return;
  movie.pause();
  muted=movie.muted;audioLabel();
  movie.removeAttribute('src');movie.load();
  cinema.close();Cast.resume();Air.resume();
  if(restore){
    watch.focus({preventScroll:true});
    if(returnMusic&&!muted&&!document.hidden)score.play().catch(()=>{});
  }
  returnMusic=false;
}
cinema.oncancel=e=>{e.preventDefault();leaveFilm()};
el('return').onclick=()=>leaveFilm();
cinema.onclick=e=>{if(e.target===cinema)leaveFilm()};
function reset(){
  leaveFilm(false);watch.hidden=true;
  cancelAnimationFrame(frame);playing=false;pausedAt=0;resumeAudio=false;wishIndex=0;clearTimeout(fadeWish);
  document.body.classList.remove('waiting');
  startedAt=null;Film.reset();score.pause();score.currentTime=0;
  el('wish').classList.remove('on');
  show('cover');
}
el('open').onclick=start;
el('drum').onclick=()=>{
  if(current!=='cover'||playing)return;
  Cast.respond('drum');Air.toss(el('drum'));
};
el('replay').onclick=()=>{
  reset();
  el('open').focus({preventScroll:true});
};
el('sound').onclick=()=>{
  muted=!muted;
  audioLabel();
  if(muted)score.pause();
  else if(playing||current!=='cover')music();
};
// Realign the premixed blooms after buffering, switching tabs or unmuting.
function syncScore(){
  if(startedAt===null||document.hidden||document.body.classList.contains('waiting'))return;
  const elapsed=Math.max(0,performance.now()-startedAt)/1000;
  if(Math.abs(score.currentTime-elapsed)>.1 && elapsed<score.duration)score.currentTime=elapsed;
}
score.addEventListener('playing',syncScore);
el('lamb').onclick=()=>{
  const w=words().wishes;
  text(el('wish'),w[wishIndex++%w.length]);el('wish').classList.add('on');
  Cast.respond('lamb');Air.toss(el('lamb'));
  clearTimeout(fadeWish);fadeWish=setTimeout(()=>el('wish').classList.remove('on'),3900);
};
let resumeAudio=false;
document.addEventListener('visibilitychange',()=>{
 document.body.classList.toggle('suspended',document.hidden);
 if(cinema.open){
   if(document.hidden)movie.pause();
   return;
 }
 if(document.hidden){
   Cast.pause();pausedAt=performance.now();resumeAudio=!score.paused;score.pause();cancelAnimationFrame(frame);
 } else {
   Cast.resume();
   if(startedAt!==null&&pausedAt){
     startedAt+=performance.now()-pausedAt;
     if(playing)frame=requestAnimationFrame(run);
   }
   if(resumeAudio&&!muted)music();pausedAt=0;resumeAudio=false;
 }
});
window.addEventListener('hashchange',async()=>{
 const code=location.hash, result=await TagLetters.resolve(code);
 if(code!==location.hash)return;
 data=Letters.parse(result);language(data.lang);reset();
});
language(lang);show('cover');
})();
