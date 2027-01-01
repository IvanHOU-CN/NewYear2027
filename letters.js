'use strict';
// Link format v1. Keep these published presets stable for tags that are already in the post.
const Letters = (() => {
  const copy = {
    en: {
      title:'A New Year wish from Ivan · 2027', happy:'Happy', year:'New Year', from:'A little wish from Ivan',
      open:'Open your letter', drum:'Shake the rattle drum', replay:'Replay',
      music:['Enable sound','Mute sound'], date:'1 January 2027', cheer:'Happy New Year!',
      verse:['Across the bridge,','a new year begins.'], extra:'Tap the lamb for another wish',
      wishes:['May you find time for the things you love.','Here’s to more days spent together.','May good news find its way to you.','Wishing you good health and a light heart.'],
      friend:{salute:'Dear ',generic:'Dear friend,',body:'I hope 2027 brings us more chances to sit down together and lose track of time.\n\nUntil then, I’m sending you a little luck and a very big smile.',end:'With love,',sign:'Ivan'},
      supervisor:{salute:'Dear ',generic:'Dear Professor,',body:'Thank you for guiding me through my MPhil at Cambridge. I’m grateful for the time you gave me and for the questions that made me think a little harder.\n\nI wish you and your family a happy and healthy 2027.',end:'With warmest wishes,',sign:'Ivan'}
    },
    zh: {
      title:'一封新年贺信 · 2027',happy:'新年',year:'快乐',from:'来自 Ivan 的一份心意',
      open:'开启贺信', drum:'摇一摇拨浪鼓',replay:'重播',
      music:['开启声音','关闭声音'],date:'2027 年 1 月 1 日',cheer:'元旦快乐！',
      verse:['走过小桥，','便是新的一年。'],extra:'轻触小羊，再收一份祝福',
      wishes:['愿你所盼，皆有回响。','愿我们常见面，常欢笑。','愿新的一年，常有好消息。','愿你岁岁平安，日日有喜。'],
      friend:{salute:'亲爱的',generic:'亲爱的朋友：',body:'新年快乐！愿我们在新的一年里，有更多机会坐下来聊聊天，一不小心就忘了时间。\n\n见面之前，先托小羊给你捎来一份好运。愿你平安喜乐，万事顺意！',end:'新年好！',sign:'Ivan'},
      supervisor:{salute:'尊敬的',generic:'尊敬的老师：',body:'感谢您在我剑桥硕士学习期间的悉心指导。您在每次讨论中提出的问题，总能启发我从新的角度思考。\n\n新年伊始，衷心祝愿您和家人身体健康，阖家幸福，万事顺遂！',end:'谨致新年问候',sign:'Ivan'}
    }
  };
  function encode(str) {
    return btoa(String.fromCharCode(...new TextEncoder().encode(str)))
      .replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  }
  function decode(str) {
    const data = atob(str.replaceAll('-','+').replaceAll('_','/'));
    return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(data,c=>c.charCodeAt(0)));
  }
  function hash({lang,kind,name,body,end,sign}) {
    const base=copy[lang][kind];
    const fields=[name||'',body===base.body?'':body,end===base.end?'':end,sign===base.sign?'':sign];
    return '#'+lang+(kind==='supervisor'?'-s':'')+fields.map(x=>'.'+encode(x||'')).join('').replace(/\.+$/,'');
  }
  function parse(str){
    const fallback={lang:'en',kind:'friend',name:'',custom:{}};
    if(!str||str.length>16000) return fallback;
    try {
      const [id,...parts]=str.slice(1).split('.');
      if(!/^(en|zh)(-s)?$/.test(id)||parts.length>4) return fallback;
      const [name='',body,end,sign]=parts.map(decode);
      return {lang:id.slice(0,2),kind:id.endsWith('-s')?'supervisor':'friend',name,custom:{body,end,sign}};
    } catch { return fallback; }
  }
  function content(data,lang){
    const {name,kind,custom}=data, base=copy[lang][kind];
    return {dear:name?base.salute+name+(lang==='zh'?'：':','):base.generic,
      body:custom.body||base.body,end:custom.end||base.end,sign:custom.sign||base.sign};
  }
  return {copy,hash,parse,content};
})();

