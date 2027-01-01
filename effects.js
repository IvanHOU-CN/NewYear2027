'use strict';
// Foreground effects render independently of the characters and landscape.
const Air=(()=>{
 const canvas=document.getElementById('air'),ctx=canvas.getContext('2d');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let width,height,scale,last,raf,scene='cover';
 const petals=[],specks=[];
 const colors=['#c73423','#e56951','#ef8669','#d04932','#da9421'];
 const rand=(a,b)=>a+Math.random()*(b-a);
 const pick=arr=>arr[Math.floor(rand(0,arr.length))];
 const tau=Math.PI*2;
 function petal(seed){
   let z=rand(.4,1.1);
   return {x:rand(-.1,1.01)*width,y:seed?rand(0,height):-20,z,
     turn:rand(0,tau),swing:rand(0,tau),color:pick(colors),
     size:scale*z*rand(5,10),opacity:rand(.48,.9),speed:rand(28,56)*z};
 }
 function paint(p){
   ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.turn);
   ctx.scale(p.size*(.24+.76*Math.abs(Math.sin(p.swing))),p.size);
   ctx.globalAlpha=p.opacity;
   ctx.beginPath();ctx.moveTo(0,-.92);ctx.bezierCurveTo(.12,-1.17,1,-.48,.32,.49);
   ctx.quadraticCurveTo(.14,.76,-.04,1);ctx.bezierCurveTo(-.6,.45,-.93,-.6,-.19,-1.03);
   ctx.lineTo(0,-.92);ctx.fillStyle=p.color;ctx.fill();
   ctx.lineWidth=.075;ctx.strokeStyle='#fff4be8c';ctx.beginPath();ctx.moveTo(0,.91);ctx.quadraticCurveTo(-.22,.18,.09,-.36);ctx.stroke();
   ctx.restore();
 }
 function toss(node){
   if(reduced.matches)return;
   const b=node.getBoundingClientRect(),cx=b.x+b.width/2,cy=b.y+b.height/2;
   for(let j=0;j<26;j++){
     const a=rand(0,tau),v=rand(54,186)*scale;
     specks.push({x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,age:0,life:rand(.8,1.65),
       color:pick(colors),r:rand(1.6,5)*scale,leaf:j%3!==0});
   }
 }
 function size(){
   width=canvas.clientWidth;height=canvas.clientHeight;
   const ratio=Math.min(2,devicePixelRatio||1);canvas.width=width*ratio;canvas.height=height*ratio;
   scale=Math.min(1.55,Math.max(.84,Math.min(width,height)/510));ctx.setTransform(ratio,0,0,ratio,0,0);
   petals.length=0;
   for(let i=0;i<Math.ceil(width/90)+5;i++)petals.push(petal(true));
 }
 function tick(now){
   if(reduced.matches||document.hidden)return;
   raf=requestAnimationFrame(tick);
   if(last&&now-last<14)return;
   const dt=Math.min(.06,(now-(last||now))/1000);last=now;
   ctx.clearRect(0,0,width,height);
   if(scene!=='celebrate')for(let i=0;i<petals.length;i++){
     const p=petals[i],speed=scene==='journey'?1.65:.86;
     p.y+=dt*p.speed*speed;p.x+=dt*(13+Math.sin(p.swing)*21)*speed;
     p.swing+=dt*1.9*p.z;p.turn+=dt*(.66+.7*Math.cos(p.swing));
     if(p.y>height+20||p.x>width+28){petals[i]=petal(false);continue}
     if(scene==='letter'&&p.x>width*.06&&p.x<width*(width>height?.57:.94)&&p.y<height*(width>height?.96:.67))continue;
     if(scene==='cover'&&(width>height?(p.x>width*.09&&p.x<width*.44&&p.y>height*.15&&p.y<height*.86):(p.x>width*.1&&p.x<width*.9&&p.y>height*.59)))continue;
     paint({...p,opacity:p.opacity*Film.breeze()});
   }
   for(let j=specks.length-1;j>=0;j--){
     const p=specks[j];p.age+=dt;
     if(p.age>p.life){specks.splice(j,1);continue}
     p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=100*dt;p.vx*=Math.exp(-dt*.55);
     if(p.leaf) paint({...p,turn:p.age*4,swing:p.age*1.7,size:p.r*1.45,opacity:1-p.age/p.life});
     else{ctx.globalAlpha=1-p.age/p.life;ctx.fillStyle='#d78a12';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,tau);ctx.fill()}
   }
   ctx.globalAlpha=1;
   Film.draw(ctx,width,height);
 }
 function enter(s){
   scene=s;
   if(s==='cover'){specks.length=0}
 }
 function sync(){
   cancelAnimationFrame(raf);size();last=0;
   if(!reduced.matches&&!document.hidden&&!document.getElementById('cinema').open)raf=requestAnimationFrame(tick);
 }
 addEventListener('resize',size);document.addEventListener('visibilitychange',sync);
 reduced.addEventListener('change',sync);sync();
 return {enter,toss,pause(){cancelAnimationFrame(raf)},resume:sync};
})();
