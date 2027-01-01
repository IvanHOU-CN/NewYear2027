'use strict';
// All coordinates in the scene are in units of the 941 x 1672 painted page.
// The two character sheets use a 900 x 600 reference grid for the joint positions.
const Cast=(()=>{
 const $=id=>document.getElementById(id);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const page={cover:$('greeting'),journey:$('runners'),letter:$('farewell')};
 const tau=Math.PI*2, {sin,cos}=Math;
 const clamp=u=>Math.max(0,Math.min(1,u));
 const arc=u=>4*clamp(u)*(1-clamp(u));
 const loaded=img=>img.complete&&img.naturalWidth>0;
 let scene,origin=0,tap=-100,frame=0,pauseTime=0,last=0;

 function shadow(c,x,y,w,h,opacity){
   c.save();c.translate(x,y);c.scale(w,h);
   const grad=c.createRadialGradient(0,0,0,0,0,1);
   grad.addColorStop(0,'rgba(115,56,20,'+opacity+')');
   grad.addColorStop(1,'rgba(126,72,26,0)');
   c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore();
 }
 function sparkle(c,x,y,r,light){
   c.save();c.globalAlpha=light;c.translate(x,y);c.scale(r,r);
   c.fillStyle='#fff8d5';c.beginPath();c.moveTo(0,-1);
   for(let n=0;n<4;n++){c.quadraticCurveTo(.08,-.1,.84,0);c.rotate(Math.PI/2)}
   c.fill();c.restore();
 }
 function coin(c,x,y,r,t){
   c.save();c.translate(x+sin(t*1.39)*12,y+20*cos(t*2.1));c.rotate(t*.73);
   c.scale(r*(.19+.81*Math.abs(cos(t*1.73))),r);
   const gilt=c.createLinearGradient(-.95,-.7,1,.6);
   ['#bc8129','#f8c665','#ffe495','#d0912b','#f6c265'].forEach((v,i)=>gilt.addColorStop(i/4,v));
   c.beginPath();c.arc(0,0,1,0,tau);c.rect(-.32,-.32,.64,.64);
   c.fillStyle=gilt;c.fill('evenodd');c.strokeStyle='#bf761ca6';c.lineWidth=.045;c.stroke();
   c.beginPath();c.arc(0,0,.84,0,tau);c.strokeStyle='#ffeaa2';c.stroke();
   sparkle(c,.36,-.63,.48,Math.pow(.5+.5*cos(t*3.8),3));c.restore();
 }
 // Rotate a painted part about its own joint. Clip the rest of the
 // illustration to the complementary path so the original part never shows.
 const drum=new Path2D('M 358 129 L 366 113 L 346 86 L 316 90 L 316 0 H 492 V 216 H 401 L 390 143 L 382 136 L 369 130 Z');
 const ear=new Path2D('M 764 136 L 782 161 L 785 188 L 860 181 L 855 93 L 773 104 Z');
 const jumpGirl=new Path2D('M 0 0 H 494 V 280 L 422 475 V 600 H 0 Z');
 const jumpLamb=new Path2D('M 494 0 H 900 V 600 H 422 V 475 L 494 280 Z');
 function articulated(c,img,left,right,path,x,y,angle){
   if(!loaded(img))return;
   const k=img.naturalWidth/900;
   const render=()=>c.drawImage(img,left*k,0,(right-left)*k,img.naturalHeight,left,0,right-left,600);
   if(!angle){render();return}
   const rest=new Path2D(path);rest.rect(left,0,right-left,600);
   c.save();c.clip(rest,'evenodd');render();c.restore();
   c.save();c.translate(x,y);c.rotate(angle);c.translate(-x,-y);
   c.clip(path);render();c.restore();
 }
 function blink(c,x,y,t){
   // A brief blink on the beat, with the lashes aligned to the tilted face.
   const b=clamp(1-Math.abs(t%4.45-3.6)*11);
   if(!b)return;
   c.save();c.translate(x,y);c.rotate(-.42);
   c.beginPath();c.ellipse(0,-5,24,24,0,0,tau);c.clip();
   const fill=c.createRadialGradient(0,-3,12,0,-3,24);
   fill.addColorStop(0,'#ffdfbf');fill.addColorStop(1,'rgba(255,222,191,0)');
   c.fillStyle=fill;c.fillRect(-26,-30,52,15+22*b);
   c.beginPath();c.moveTo(-16,3*b-11);c.quadraticCurveTo(-1,27*b-24,16,3*b-11);
   c.lineCap='round';c.strokeStyle='#421808';c.lineWidth=3.4;c.stroke();c.restore();
 }
 function cover(c,t,elapsed){
   const response=arc(elapsed/1.12),kick=sin(elapsed*27)*response;
   const bounce=sin(t*3.28),bound=sin(t*3.28-1.3);
   const img=$('jump');
   if(!loaded(img))return;
   coin(c,746,326,29,t);coin(c,84,624,21,t+.89);coin(c,353,943,28,t+1.7);
   c.save();c.translate(324+sin(t*2)*15,550-28*bounce-62*response);
   c.rotate(.036*cos(t*3.28)-.064*kick);c.scale(1.23,1.23);c.translate(-243,-295);
   const shake=.062*sin(5.8*t)+.22*kick;
   c.save();c.clip(jumpGirl);
   articulated(c,img,0,484,drum,373,133,shake);c.restore();
   blink(c,220,201,t);blink(c,276,170,t);
   c.translate(373,133);c.rotate(shake);c.translate(-373,-133);
   sparkle(c,420,35,12,.52+.48*cos(t*4));
   const p=c.getTransform().transformPoint(new DOMPoint(400,64));
   const button=$('drum');
   button.style.left=100*p.x/c.canvas.width+'%';button.style.top=100*p.y/c.canvas.height+'%';
   c.restore();
   c.save();c.translate(660+sin(t*2.5)*14,692-39*bound-84*arc((elapsed-.13)/.87));
   c.rotate(.064*cos(t*3.28-1.3)+.055*response);c.scale(1.19,1.19);c.translate(-666,-319);
   c.clip(jumpLamb);
   articulated(c,img,445,900,ear,777,157,.078*sin(t*5.5));
   sparkle(c,753,304,10,.5-.5*cos(t*4.7));c.restore();
 }

 // The entire painted sleeve, cuff and hand swing together. The stationary
 // coat extends underneath the sleeve, so the two layers overlap at the
 // shoulder throughout the wave. The upper contour clears both hair ribbons.
 const armEdge='M 61 314 L 61 266 Q 66 242 90 232 L 119 233 L 130 234 L 141 234 L 151 248 L 163 251 L 184 268 ';
 const sleeve=new Path2D(armEdge+
   'L 187 271 C 207 282 216 307 205 326 Q 191 351 158 360 L 84 353 Z');
 const behindSleeve=new Path2D(armEdge+
   'L 187 271 C 184 275 177 274 176 282 L 176 324 L 163 350 L 127 349 L 84 353 Z');
 behindSleeve.rect(0,0,440,600);
 function waveGirl(c,img,t){
   const drawGirl=()=>c.drawImage(img,0,0,img.naturalWidth*440/900,img.naturalHeight,0,0,440,600);
   const angle=-.088*(1-cos(8*t))*(.5+.5*cos(2*t));
   c.save();c.clip(behindSleeve,'evenodd');drawGirl();c.restore();
   c.save();c.translate(185,280);c.rotate(angle);c.translate(-185,-280);
   c.clip(sleeve);drawGirl();c.restore();
 }
 function letter(c,t,elapsed){
   const img=$('sit');
   if(!loaded(img))return;
   const hop=arc(elapsed/.62)+.52*arc((elapsed-.62)/.48);
   shadow(c,318,1555,237,34,.21);shadow(c,668,1532,225-39*hop,30,.24-.12*hop);
   c.save();c.translate(327,1562);c.rotate(.022*sin(t*2.65));c.scale(1.08,1.08);
   c.translate(-266,-573);
   waveGirl(c,img,t);
   blink(c,229,208,t);blink(c,295,179,t);c.restore();
   c.save();c.translate(674+8*sin(t*2.65),1535-76*hop-5*sin(t*3));
   c.rotate(.032*sin(2.65*t+.4)+.075*hop);c.scale(1.075,1.075);c.translate(-682,-528);
   c.drawImage(img,img.naturalWidth/2,0,img.naturalWidth/2,img.naturalHeight,450,0,450,600);
   sparkle(c,615,371,12,.5+.5*cos(5*t));c.restore();
 }

 // Each pose records its bounds, the centre of the eyes and the contact height.
 // Registering each frame to the eyes avoids a jittering face while the feet move.
 const child=[[47,17,456,480,340,157,488],[545,21,438,468,825,159,475],[1031,14,479,421,1321,149,419],[42,528,458,483,339,674,996],[552,528,436,469,822,673,986],[1036,523,481,417,1329,668,919]];
 const sheep=[[22,21,272,230,193,90,237],[316,33,258,238,487,102,260],[624,39,249,236,786,111,265],[45,325,238,235,203,398,550],[330,311,234,259,490,380,558],[611,311,269,245,795,381,545]];
 const deck=x=>1047+118*((x-461)/470)**2;
 function stride(c,img,frames,x,cycle,isLamb){
   if(!loaded(img))return;
   const phase=cycle%1,i=Math.floor(phase*6)%6;
   const [sx,sy,w,h,ax,ay]=frames[i];
   // Ease the eye height between footfalls, even as the drawn pose changes.
   const height=j=>frames[(j+6)%6][6]-frames[(j+6)%6][5];
   const beat=phase*6-.5,from=Math.floor(beat),f=beat-from;
   const eyeLevel=height(from)+(height(from+1)-height(from))*f*f*(3-2*f);
   const jump=isLamb?arc(((phase+.30)%1)/.69):arc(((phase*2+.83)%1)/.79);
   const size=isLamb?1.03:.745;
   const lift=(isLamb?57:34)*jump+Math.max(0,(isLamb?153:318)-eyeLevel)*size;
   const y=deck(x)+(isLamb?6:-3);
   const k=img.naturalWidth/(isLamb?900:1536);
   const pitch=Math.atan((x-461)*236/470**2)*.52;
   shadow(c,x,y,90-25*jump,14-4*jump,.37-.2*jump);
   c.save();c.translate(x,y-lift);c.rotate(pitch);c.scale(size,size);
   const xOffset=isLamb?45:48;
   c.drawImage(img,sx*k,sy*k,w*k,h*k,sx-ax+xOffset,sy-ay-eyeLevel,w,h);
   c.restore();
 }
 function water(c,t){
   c.save();c.lineCap='round';
   for(let i=0;i<38;i++){
     const x=265+i*317%553+sin(t*1.65+i)*24,y=1310+i*73%334+sin(t*2+i)*5;
     const shine=.5+.5*sin(t*2.45+i*9.81);
     c.globalAlpha=.82*shine;c.strokeStyle='#fffdf6';c.lineWidth=2+2*shine;
     c.beginPath();c.moveTo(x-12*shine,y);c.lineTo(x+24*shine,y);c.stroke();
     if(i%6===0)sparkle(c,x,y,11*shine,shine*shine);
   }
   for(let j=0;j<4;j++){
     const u=(.32*t+.26*j)%1;
     c.globalAlpha=.84*(1-u);c.strokeStyle='#fffdfa';c.lineWidth=2.8;
     c.beginPath();c.ellipse(350+124*j,1360+163*j%220,6+92*u,2+13*u,0,0,tau);c.stroke();
   }
   c.restore();
 }
 function journey(c,t){
   water(c,t);
   // Match the camera path through the end of the bridge's fade.
   const u=clamp(t/9.55),x=18+593*u+23*sin(tau*u);
   stride(c,$('gallop'),sheep,x+248+12*sin(t*1.45),t*1.49+.87,true);
   stride(c,$('run'),child,x,t*1.26+.25,false);
 }
 const draw={cover,journey,letter};
 function size(){
   const canvas=page[scene];if(!canvas)return;
   const ratio=Math.min(2.5,devicePixelRatio||1);
   canvas.width=Math.min(1500,Math.round(canvas.clientWidth*ratio));
   canvas.height=Math.min(2670,Math.round(canvas.clientHeight*ratio));
   canvas.getContext('2d').setTransform(canvas.width/941,0,0,canvas.height/1672,0,0);
 }
 function paint(now){
   const canvas=page[scene];if(!canvas)return;
   const c=canvas.getContext('2d');c.clearRect(0,0,941,1672);
   const t=reduced.matches?0:Math.max(0,(now-origin)/1000);
   draw[scene](c,t,t-tap);
 }
 function loop(now){
   if(!page[scene]||document.hidden||pauseTime)return;
   if(!reduced.matches)frame=requestAnimationFrame(loop);
   if(!last||now-last>13.5){paint(now);last=now}
 }
 function enter(next){
   cancelAnimationFrame(frame);scene=next;origin=performance.now();tap=-100;last=0;
   size();loop(origin);
 }
 function pause(){pauseTime=performance.now();cancelAnimationFrame(frame)}
 function resume(){
   if(!pauseTime)return;
   const now=performance.now();origin+=now-pauseTime;pauseTime=0;loop(now);
 }
 function respond(target){
   if(reduced.matches||target!==(scene==='cover'?'drum':'lamb'))return;
   tap=(performance.now()-origin)/1000;
 }
 function redraw(){size();paint(performance.now())}
 for(const img of document.querySelectorAll('#sheets img'))img.addEventListener('load',()=>paint(performance.now()));
 window.addEventListener('resize',redraw);
 reduced.addEventListener('change',()=>enter(scene));
 return {enter,respond,pause,resume};
})();
