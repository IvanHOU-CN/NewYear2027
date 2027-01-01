'use strict';
// One time base in seconds for the camera, handwriting and foreground artwork.
// The percussion pulse is approximately 0.469 s. Muting leaves the same cues.
const Film=(()=>{
 const $=id=>document.getElementById(id);
 const q=s=>document.querySelector(s);
 const cover=q('.pushIn'),invite=q('.invitation'),land=q('.panorama'),plum=q('.plum'),verse=q('.verse');
 const sky=$('sky'),salute=q('.salute'),digits=[...q('.digits').children];
 const cheer=$('cheer'),signature=$('signature'),date=$('date'),note=q('.note');
 const seated=$('farewell'),stationery=q('.stationery'),more=$('more');
 const {sin,cos,PI}=Math,tau=PI*2;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ramp=(t,a,b)=>clamp((t-a)/(b-a));
 const smooth=x=>x*x*(3-2*x);
 const ease=(t,a,b)=>smooth(ramp(t,a,b));
 const mix=(a,b,t)=>a+(b-a)*t;
 let time=0,active=false;
 // Distinct pen strokes let each ascender, loop and crossbar be drawn in order.
 const letters={
   H:[91,['M5 45 C-2 19 54 3 42 28 L10 94','M49 77 C72 26 96 3 86 24 C74 47 46 97 64 92 Q77 88 91 71','M13 66 Q39 52 75 52']],
   a:[45,['M31 66 C33 46 0 64 2 85 C4 102 25 77 36 58 C19 89 22 107 45 72']],
   p:[44,['M0 72 L14 56 L-16 124','M4 80 C26 45 44 53 27 79 Q17 96 8 87 Q21 98 44 72']],
   y:[46,['M0 72 Q26 36 13 68 C-8 117 25 79 37 57 L11 112 C-6 144 -23 120 4 105 Q27 93 46 72']],
   N:[92,['M4 91 C-8 105 16 81 37 28 C42 10 19 14 7 37','M37 27 L48 92 C64 46 79 5 98 20 Q102 25 95 30']],
   e:[33,['M0 72 C33 69 24 43 9 63 C-9 91 6 105 33 72']],
   w:[63,['M0 72 C31 32 2 78 4 88 Q8 100 34 59 C12 102 37 97 50 71 C62 45 41 58 50 71 Q55 77 63 72']],
   Y:[83,['M1 42 C11 14 42 10 31 33 C2 92 35 84 73 20 L39 88 C13 139 -26 106 8 96 Q39 86 83 72']],
   r:[41,['M0 72 Q22 47 11 54 C1 60 15 63 27 56 C4 91 19 103 41 72']],
   '!':[34,['M10 73 Q22 42 39 20','M4 89 L3 91']],
   I:[62,['M2 42 C7 13 88 8 68 26 C45 44 38 92 9 92 Q-6 92 5 82 Q26 77 61 90']],
   v:[40,['M0 72 C30 35 1 87 10 91 C16 94 37 68 34 59 C28 57 27 77 40 72']],
   n:[55,['M0 72 L13 57 L-2 91 Q42 33 30 69 C13 105 42 90 54 65']]
 };
 function script(node,words,small){
   const ns='http://www.w3.org/2000/svg';
   const svg=document.createElementNS(ns,'svg');
   svg.setAttribute('aria-hidden','true');svg.setAttribute('class','ink');
   let x=8,len=0;const parts=[];
   for(const ch of words){
     if(ch===' '){x+=36;continue}
     const [advance,paths]=letters[ch];
     for(const d of paths){
       const path=document.createElementNS(ns,'path');
       path.setAttribute('d',d);path.setAttribute('transform','translate('+x+' 0)');
       path.setAttribute('stroke-width',small?5.1:4.35);svg.appendChild(path);
       parts.push(path);
     }
     x+=advance;
   }
   svg.setAttribute('viewBox','0 3 '+(x+16)+' '+(small?104:128));
   const label=document.createElement('span');label.className='sr';label.textContent=words;
   node.replaceChildren(label,svg);
   const strokes=parts.map(p=>{
     const size=p.getTotalLength()+1, start=len;len+=size;
     p.style.strokeDasharray=size+' '+size;
     return {p,size,start};
   });
   let prev;
   return u=>{if(u===prev)return;prev=u;for(const {p,size,start} of strokes){
     p.style.strokeDashoffset=Math.min(size,Math.max(0,size+start-u*len));
   }};
 }
 let writeGreeting,writeName;
 function inscribe(lang,name){
   cheer.removeAttribute('aria-label');signature.removeAttribute('aria-label');
   if(lang==='en')writeGreeting=script(cheer,cheer.textContent,false);
   else{
     const chars=[...cheer.textContent].map(ch=>{
       const span=document.createElement('span');span.className='han';span.textContent=ch;return span;
     });
     cheer.replaceChildren(...chars);
     writeGreeting=u=>chars.forEach((el,i)=>{
       const p=clamp(u*(chars.length+.5)-i);
       el.style.clipPath='inset(0 0 '+((1-p)*100)+'% 0)';el.style.opacity=clamp(3*p);
     });
   }
   if(name==='Ivan')writeName=script(signature,name,true);
   else writeName=u=>{signature.style.clipPath=u>=1?'none':'inset(-30% '+(100-u*100)+'% -30% -10%)'};
   if(name==='Ivan')signature.style.removeProperty('clip-path');
   writeGreeting(active?ramp(time,14.05,16.25):1);
   writeName(active?ramp(time,21.1,22.2):1);
 }
 const staged=[cover,invite,land,plum,verse,sky,salute,...digits,cheer,stationery,seated,note,date,$('dear'),$('message'),$('closing'),$('replay'),more];
 const translate=(node,y)=>node.style.translate='0 '+y+'px';
 function seek(t){
   time=t;
   const h=window.innerHeight;
   const depth=Math.max(h,land.clientHeight);
   const push=ramp(t,0,1.84);
   cover.style.scale=1+.225*push*push;
   invite.style.opacity=1-ease(t,.46,1.17);
   // Move the whole painting, including the running layer. The feathered
   // top of the paper recedes into the same warm sky as the rocket.
   const lift=ease(t,9.36,11.83);
   translate(land,1.38*depth*lift);
   translate(plum,h*1.25*lift);
   plum.style.opacity=1-ease(t,9.57,10.89);
   verse.style.opacity=1-ease(t,8.66,9.94);
   verse.style.translate='0 '+(lift*h*.55)+'px';
   const down=ease(t,17.8,19.92);
   sky.style.opacity=ease(t,9.25,11.62)*(1-ease(t,18.25,20.2));
   translate(salute,-down*h*.74);
   salute.style.opacity=1-ease(t,18.03,19.32);
   digits.forEach((el,i)=>{
     const p=ease(t,13.32+.19*i,13.96+.19*i);
     el.style.opacity=p;el.style.transform='none';
     el.style.color=p===1?'':'rgb('+mix(226,168,p)+' '+mix(150,43,p)+' '+mix(42,29,p)+')';
   });
   cheer.style.opacity=ease(t,14,14.23);
   writeGreeting(ramp(t,14.05,16.25));
   // Follow the petal as it settles onto the stationery. The note is kept
   // in place for accurate landing, scrolling and personal greetings.
   const paper=ease(t,18.5,20.1);
   translate(stationery,h*.36*(1-paper));
   const settle=ease(t,18.89,20.35);
   translate(seated,h*.31*(1-settle)-12*sin(PI*ease(t,19.85,20.58)));
   seated.style.opacity=settle;
   date.style.opacity=ease(t,19.47,20.12);
   $('dear').style.opacity=ease(t,19.95,20.6);
   $('message').style.opacity=ease(t,20.24,21.08);
   $('closing').style.opacity=ease(t,20.74,21.36);
   $('replay').style.opacity=more.style.opacity=ease(t,19.8,20.6);
   writeName(ramp(t,21.1,22.2));
 }
 function start(){active=true;seek(0)}
 function reset(){
   active=false;time=0;
   for(const el of staged)el.removeAttribute('style');
   writeName(1);writeGreeting(1);
 }
 function finish(){
   active=false;time=22.5;
   // No camera or writing state is left on the readable letter.
   for(const el of staged)el.removeAttribute('style');
   writeName(1);writeGreeting(1);
 }
 const breeze=()=>active?1-ease(time,9.3,11.2)+ease(time,19.4,21):1;


 // Watercolour foreground. Pre-render the soft edges once so the closest
 // petals can cross the lens without applying live blur to a phone screen.
 const reds=['#c32c1c','#e76e56','#d73e22','#c54937','#df533d'];
 const petalShape=new Path2D('M0 1C-.08 .68 -1.04 -.05 -.67 -.66Q-.37 -1.07 -.08 -.79Q.47 -1.23 .68 -.51C.87 .18 .18 .66 0 1Z');
 function petalTile(i){
   const tile=document.createElement('canvas');tile.width=tile.height=160;
   const c=tile.getContext('2d');c.translate(80,80);c.scale(62,62);
   const wash=c.createLinearGradient(-.7,-.6,.48,.7);
   wash.addColorStop(0,'#ffab87');wash.addColorStop(.52,reds[i%reds.length]);wash.addColorStop(1,'#b02318');
   c.fillStyle=wash;c.fill(petalShape);c.strokeStyle='#9e24192a';c.lineWidth=.027;c.stroke(petalShape);
   c.strokeStyle='#ffd1a67a';c.lineWidth=.02;c.beginPath();c.moveTo(0,.86);c.quadraticCurveTo(-.22,.3,-.18,-.2);c.stroke();
   if(i<5)return tile;
   const soft=document.createElement('canvas');soft.width=soft.height=160;
   const brush=soft.getContext('2d');brush.filter='blur(5px)';brush.drawImage(tile,0,0);return soft;
 }
 const tiles=Array.from({length:8},(_,i)=>petalTile(i));
 function flutter(c,x,y,r,a,roll,i,alpha){
   c.save();c.globalAlpha=clamp(alpha);c.translate(x,y);c.rotate(a);
   c.scale(.18+.82*Math.abs(cos(roll)),1);
   c.drawImage(tiles[i],-r*1.29,-r*1.29,2.58*r,2.58*r);c.restore();
 }
 const wind=Array.from({length:114},(_,i)=>{
   const front=i>=104,z=front?1:.2+.8*Math.random();
   return {z,front,phase:Math.random()*tau,start:(front?.44:.08)+Math.random()*.89,
     span:front?.67:1.36-.38*z,y:front?(i-104)/9:Math.random()*1.4-.2,i:front?5+i%3:i%5};
 });
 function gust(c,w,h,t){
   const m=Math.min(w,h);
   for(const p of wind){
     const u=(t-p.start)/p.span;if(u<=0||u>=1)continue;
     const x=w*(-.32+1.64*u);
     const y=h*(p.y+.12*sin(u*4+p.phase)+.23*(.5-u));
     const size=m*(p.front?.125+.053*sin(p.phase):.012+.047*p.z*p.z);
     flutter(c,x,y,size,-1.1+p.phase+3*u,4*u+p.phase,p.i,.92*Math.sin(PI*u)**.56);
   }
 }
 function star(c,x,y,r,angle){
   c.save();c.translate(x,y);c.rotate(angle);
   c.beginPath();c.moveTo(0,-r);
   for(let i=0;i<4;i++){c.quadraticCurveTo(.09*r,-.09*r,r,0);c.rotate(PI/2)}
   c.fill();c.restore();
 }
 function halo(c,x,y,r,amount){
   c.save();c.globalAlpha=clamp(amount);
   const shine=c.createRadialGradient(x,y,0,x,y,r);
   shine.addColorStop(0,'#fffffc');shine.addColorStop(.23,'#ffd469e8');shine.addColorStop(1,'#ffa92100');
   c.fillStyle=shine;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
 }
 const gold=['#be6516','#e49921','#eeb958','#c84523','#f9bd43'];
 const fuse=Array.from({length:49},()=>[Math.random(),Math.random()-.5,Math.random()]);
 function launch(c,w,h,t){
   const f=ease(t,11.12,12.19),m=Math.min(w,h);
   const x=u=>w*(.58-.08*u+.019*sin(PI*u)),y=u=>h*(1.04-.76*u);
   c.save();c.lineCap='round';
   for(let j=1;j<=36;j++){
     const b=f-.007*(j-1),a=b-.007;if(a<0)break;
     c.globalAlpha=(1-j/36)*(1-ease(t,12.15,12.52));
     c.lineWidth=m*.009*(1-.8*j/36);c.strokeStyle='#e99219';
     c.beginPath();c.moveTo(x(a),y(a));c.lineTo(x(b),y(b));c.stroke();
   }
   for(const [speed,drift,seed] of fuse){
     const age=((t-11)*2+speed)%1,u=f-.31*age;if(u<0)continue;
     c.globalAlpha=(1-age)*(1-ease(t,12.14,12.69));c.fillStyle=seed>.5?'#b84412':'#f5ba30';
     star(c,x(u)+drift*m*.09*age,y(u)+age*age*22,(.004+seed*.009)*m,seed+age);
   }
   if(t<12.22){
     halo(c,x(f),y(f),.079*m,.88);c.globalAlpha=1;c.fillStyle='#fffcce';
     star(c,x(f),y(f),.032*m,0);
   }
   c.restore();
 }
 // Expanding spokes, then falling embers. Positions are relative to the
 // frame, allowing an orientation change without restarting any burst.
 // Irregular pairs and pauses. Keep the launch and the final petal anchored.
 const salvos=[
   [12.18,.5,.28,.34,0],[12.69,.17,.46,.21,1],[12.88,.84,.37,.25,0],
   [13.6,.25,.76,.19,0],[14.08,.79,.78,.2,1],[14.77,.09,.23,.19,1],
   [15.02,.86,.19,.17,0],[15.29,.13,.67,.15,0],[15.96,.9,.57,.16,1],
   [16.43,.33,.22,.14,1],[16.66,.67,.79,.17,0],[17.33,.62,.24,.22,1]
 ].map(([at,x,y,r,hue],idx)=>{
   const n=idx===0?90:54,offset=Math.random()*PI;
   const sparks=Array.from({length:n},(_,i)=>{
     const a=i/n*tau+offset,dist=(.89+Math.random()*.19)*(i%3===0?.59:1);
     const color=(i%4===0?'#f4b640':hue?'#cc4326':i%2?'#e89b26':'#b6381c');
     return {dx:cos(a)*dist,dy:sin(a)*dist,delay:Math.random()*.065,
       life:1.3+.66*Math.random(),thickness:1+Math.random()*1.4,color,a};
   });
   return {at,x,y,r,sparks};
 });
 function firework(c,w,h,t,b){
   const age=t-b.at;if(age<0||age>2.06)return;
   const m=Math.min(w,h),r=b.r*m,x=w*b.x,y=h*b.y;
   const unit=Math.min(1.55,Math.max(.77,m/480));
   c.save();c.lineCap='round';
   if(age<.52)halo(c,x,y,r*(.2+age*1.45),1-age/.52);
   for(const p of b.sparks){
     const u=(age-p.delay)/p.life;if(u<0||u>1)continue;
     const old=Math.max(0,u-.125*(1-u)),d=1-(1-u)**4,k=1-(1-old)**4;
     const X=x+p.dx*r*d,Y=y+p.dy*r*d+r*.42*u*u;
     const xx=x+p.dx*r*k,yy=y+p.dy*r*k+r*.42*old*old;
     c.globalAlpha=(1-u*u)*(.87+.13*sin(p.a+age*17));
     c.fillStyle=c.strokeStyle=p.color;c.lineWidth=p.thickness*unit*(1-u*.69);
     c.beginPath();c.moveTo(xx,yy);c.lineTo(X,Y);c.stroke();
     if(p.delay<.017)star(c,X,Y,unit*(4.6-2.6*u),p.a+age);
     else{c.beginPath();c.arc(X,Y,unit*p.thickness*(1-.65*u),0,tau);c.fill()}
     if(u>.34&&p.delay<.014&&b.at>=16.39){
       const fall=ramp(u,.34,1);
       flutter(c,X,Y+fall*fall*h*.19,unit*(2+9*fall),p.a+u*4,p.a+u,2,Math.sin(PI*fall)*.85);
     }
   }
   c.restore();
 }
 // Sample the same local Garamond outlines as the four live digits. A few
 // hundred sparks peel off the burst and collect on those outlines, then
 // hand over to sharp, selectable type. No stored frame sequence is needed.
 let clouds;
 function constellations(){
   const sheet=document.createElement('canvas');
   sheet.width=160;sheet.height=180;
   const brush=sheet.getContext('2d',{willReadFrequently:true});
   const em=140;
   brush.font='500 '+em+'px Garamond,Georgia,serif';
   brush.textAlign='center';brush.textBaseline='alphabetic';
   return digits.map((el,i)=>{
     brush.clearRect(0,0,160,180);
     brush.fillText(el.textContent,80,142);
     const pixels=brush.getImageData(0,0,160,180).data,points=[];
     for(let y=10;y<174;y+=5)for(let x=0;x<160;x+=5){
       if(pixels[(y*160+x)*4+3]<120)continue;
       const a=Math.random()*tau,r=.12+.33*Math.random();
       points.push({x:(x-80)/em,y:(y-142)/em,delay:Math.random()*.27,
         vx:cos(a)*r,vy:sin(a)*r,size:.7+Math.random()*1.9});
     }
     return points;
   });
 }
 document.fonts.ready.then(()=>{clouds=null});
 function gather(c,w,h,t){
   if(!clouds)clouds=constellations();
   const scale=Math.min(w,h);
   c.save();
   digits.forEach((el,i)=>{
     const end=13.52+i*.19;
     if(t>end+.42)return;
     const em=parseFloat(getComputedStyle(el).fontSize);
     const box=el.parentElement.getBoundingClientRect(),mid=el.offsetLeft+el.offsetWidth*.5;
     const bx=box.left+mid+em*.0275;
     const by=box.top+el.firstElementChild.offsetTop;
     for(const p of clouds[i]){
       const u=ease(t,12.32+p.delay,end+p.delay*.34);
       const f=ease(t,12.32+p.delay,12.66+p.delay)*(1-ease(t,end-.27,end+.42));
       if(f<=0)continue;
       const x=mix(w*.5+p.vx*scale,bx+p.x*em,u);
       const y=mix(h*.28+p.vy*scale,by+p.y*em,u)-sin(PI*u)*.08*scale;
       c.globalAlpha=f*(.78+.21*sin(p.delay*97+t*12));
       c.fillStyle=p.vx>0?'#d88413':'#f0b032';
       star(c,x,y,p.size*Math.max(1,scale/365),p.vy*24+t);
     }
   });
   c.restore();
 }

 const motes=Array.from({length:85},(_,i)=>({x:Math.random(),y:Math.random(),angle:tau*Math.random(),n:i}));
 function glitter(c,w,h,t){
   const m=Math.min(w,h);
   c.save();
   const light=ease(t,11.15,12.6)*(1-ease(t,18.25,20.22));
   for(const p of motes){
     const s=sin(p.angle*3+t*2.1),u=(t-12);
     const x=p.x*w+sin(p.angle+u)*.04*m,y=(p.y*h+u*9+ease(t,17.81,20.25)*.24*h)%h;
     c.globalAlpha=light*(.33+.29*s);c.fillStyle=gold[p.n%gold.length];
     if(p.n%5===0)star(c,x,y,m*(.006+.002*s),p.angle+u*.5);
     else{c.beginPath();c.arc(x,y,m*(.0016+.0012*s),0,tau);c.fill()}
   }
   c.restore();
 }
 function follow(c,w,h,t){
   const m=Math.min(w,h),u=ramp(t,17.46,19.94);
   const target=date.getBoundingClientRect();
   const landingX=target.left-Math.min(17,target.left*.43);
   const landingY=target.top+target.height*.47;
   const swept=ease(u,.1,1);
   const x=mix(.62*w,landingX,swept)+.14*m*sin(2.6*PI*u)*sin(PI*u);
   // The camera overtakes the petal while descending to the paper.
   const y=mix(.24*h,landingY,swept)+.27*h*sin(PI*u)**2+.045*m*sin(tau*u)*sin(PI*u);
   const rad=mix(.062*m,Math.min(10,target.left*.31),ease(u,.54,1));
   c.save();
   const alpha=ease(t,17.46,17.74)*(1-ease(t,21.45,22.43));
   for(let i=0;i<26;i++){
     const a=i*2.4,k=(i/26+t*1.45)%1;
     c.fillStyle=gold[i%5];c.globalAlpha=alpha*(1-k)*.9;
     star(c,x+rad*k*2.5*cos(a),y-rad*k*(1.9+sin(a)),rad*(1-k)*.21,a+t);
   }
   flutter(c,x,y,rad,1.1+u*4.6+.64*sin(u*PI*5),.18+.76*sin(u*PI*4),0,alpha);
   c.restore();
 }
 function draw(c,w,h){
   if(!active)return;
   const t=time;
   if(t<2.7)gust(c,w,h,t);
   if(t>11.1&&t<20.3){
     glitter(c,w,h,t);
     if(t<12.7)launch(c,w,h,t);
     for(const burst of salvos)firework(c,w,h,t,burst);
     if(t>=12.32&&t<14.55)gather(c,w,h,t);
   }
   if(t>17.46)follow(c,w,h,t);
 }
 return {start,seek,finish,reset,inscribe,draw,breeze};
})();

