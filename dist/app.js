'use strict';
const $=selector=>document.querySelector(selector);
const world=$('#world'),g=world.getContext('2d',{alpha:false}),radar=$('#radar').getContext('2d'),dialog=$('#panel');
const paths={
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16m6-14v16',
 mute:'M3 9v6h4l5 4V5L7 9z M16 10l5 5m0-5-5 5',
 sound:'M3 9v6h4l5 4V5L7 9z M16 9q3 3 0 6m3-9q6 6 0 12',
 mail:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2z M3 7l9 6 9-6',
 school:'M2 21h20M4 20V10l8-5 8 5v10m-10 0v-6h4v6M12 5V2h4v2h-4M7 12v2m10-2v2',
 cap:'M1 9l11-5 11 5-11 5z M5 11v6q7 5 14 0v-6m3-1v6',
 work:'M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2z M9 7V4h6v3M3 12q9 4 18 0m-9 0v3',
 code:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
 bolt:'M14 2L4 14h7l-1 8 10-13h-7z',eye:'M2 12Q12-3 22 12 12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 camera:'M2 7h6l1-3h6l1 3h6v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 award:'M6 3h12v6q0 6-6 6T6 9z M6 5H2q0 6 4 6m12-6h4q0 6-4 6m-6 4v5m-5 1h10',
 chat:'M3 17V6q0-2 2-2h14q2 0 2 2v10q0 2-2 2H9l-6 3zM7 9h10m-10 4h6',
 mouse:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM12 6v4',
 home:'M2 11l10-9 10 9M5 10v10h5v-6h4v6h5V10',
 phone:'M4 3h5l2 5-3 2q2 4 6 6l2-3 5 2v5Q7 23 3 5z',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',x:'M5 5l14 14M5 19L19 5'
};
function icon(key){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>'}
function badge(p){return '<span class="badge" style="--accent:'+p.color+'">'+icon(p.icon)+'</span>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const artURL=id=>window.TOWN_ASSETS?.[id]||'town/'+id+'.webp';
const byId=id=>places.find(p=>p.id===id);
const tiles=places.concat(parks),images={},reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let sound=false,ac;
function fx(freq=600){
 if(!sound||!ac)return;
 const osc=ac.createOscillator(), gain=ac.createGain(),t=ac.currentTime;
 osc.type='sine';osc.frequency.value=freq;osc.frequency.exponentialRampToValueAtTime(freq*1.46,t+.115);
 gain.gain.value=.06;gain.gain.exponentialRampToValueAtTime(.001,t+.16);
 osc.connect(gain).connect(ac.destination);osc.start();osc.stop(t+.17);
}
$('#sound').onclick=()=>{
 sound=!sound;if(sound&&window.AudioContext){ac=ac||new AudioContext();ac.resume()}
 const btn=$('#sound');btn.innerHTML=icon(sound?'sound':'mute');btn.setAttribute('aria-pressed',sound);
 btn.title='Turn sound '+(sound?'off':'on');btn.setAttribute('aria-label',btn.title);fx(410)
};
for(const p of places){
 const btn=document.createElement('button');btn.className='pin';btn.innerHTML=badge(p)+p.name;
 btn.onclick=()=>navigate(p);btn.hidden=true;p.pin=btn;$('#pins').append(btn);
}
function tags(list){return '<div class="tags">'+list.map(t=>'<span>'+t+'</span>').join('')+'</div>'}
function row(p,small=false){return '<button class="row" data-go="'+p.id+'">'+(small?'<img alt="" src="'+artURL(p.id)+'">':badge(p))+'<span>'+(small?p.name:p.title)+(small?'<small>'+p.group+'</small>':'')+'</span></button>'}
function panel(content,dir=false){
 cancelTrip();release();dialog.classList.toggle('directory',dir);
 $('#page').innerHTML=content;dialog.showModal();dialog.scrollTop=0;
 dialog.querySelectorAll('[data-go]').forEach(btn=>btn.onclick=()=>{dialog.close();navigate(byId(btn.dataset.go))});
 dialog.querySelectorAll('[data-show]').forEach(btn=>btn.onclick=()=>show(byId(btn.dataset.show)));
 if($('#write'))$('#write').onclick=contact;
 if($('#directory'))$('#directory').onclick=directory;
 fx();
}
function show(p){
 let html='<div class="art" style="--accent:'+p.color+'"><img alt="" src="'+artURL(p.id)+'"></div><div class="eyebrow">'+p.group+'</div><h1 id="title">'+p.title+'</h1>';
 if(p.meta)html+='<div class="meta">'+p.meta+'</div>';
 if(p.body)html+=p.body.map(t=>'<p>'+t+'</p>').join('');
 if(p.bullets)html+='<ul>'+p.bullets.map(t=>'<li>'+t+'</li>').join('')+'</ul>';
 if(p.stack)for(const [k,v] of Object.entries(p.stack))html+='<h2>'+k+'</h2>'+tags(v);
 if(p.tags)html+=tags(p.tags);
 if(p.links)html+=p.links.map(id=>row(byId(id))).join('');
 if(p.url)html+='<a class="action" href="'+p.url+'" target="_blank" rel="noopener">Open live demo</a>';
 if(p.id==='school')html+='<button class="action" data-go="hub">Explore projects</button><button class="row" id="write">'+icon('mail')+'Contact me</button>';
 if(p.id==='college')html+=row(byId('nit'));
 if(p.group==='Project')html+='<button class="row" data-show="hub">'+icon('code')+'All projects</button>';
 html+='<button class="row" id="directory">'+icon('map')+'City map</button>';
 panel(html)
}
function directory(){
 panel('<h1 id="title">City map</h1><p>Pick a stop for a ride across town.</p><div class="list">'+places.map(p=>row(p,true)).join('')+'</div>',true)
}
function contact(){
 panel('<div class="eyebrow">Adarsh Tayde</div><h1 id="title">Let’s connect</h1><p>I’m open to engineering roles, research opportunities and collaborations.</p>'+contactLinks.map(([label,val,link,ic])=>'<a class="row" href="'+link+'" '+(link.startsWith('http')?'target="_blank" rel="noopener"':'')+'>'+icon(ic)+'<span><small>'+label+'</small>'+val+'</span></a>').join(''))
}
$('#profile').onclick=()=>show(byId('school'));$('#map').onclick=$('#mini').onclick=directory;$('#contact').onclick=contact;
$('.close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog){let b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}};
const pi=Math.PI,sin=Math.sin,cos=Math.cos,angle=33*pi/180,c=cos(angle),s=sin(angle),tilt=sin(pi/5),up=cos(pi/5);
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const car={x:0,y:0,angle:pi/2},cam={x:0,y:0};
let w,h,dpr,scale,zoom=1,wanted=1,ready=false,dirty=true,frame=0;
const line=x=>16*Math.round(x/16),on=x=>Math.abs(x-line(x))<.001;
const tileSet=new Set(tiles.map(t=>t.x+','+t.y)),hasTile=(x,y)=>tileSet.has(x+','+y);
const hasVSeg=(rx,by)=>hasTile(rx-8,by)||hasTile(rx+8,by);
const hasHSeg=(bx,ry)=>hasTile(bx,ry-8)||hasTile(bx,ry+8);
const vSegs=[],hSegs=[];
{
 const seenV=new Set(),seenH=new Set();
 for(const t of tiles){
  for(const rx of [t.x-8,t.x+8]){const k=rx+','+t.y;if(!seenV.has(k)){seenV.add(k);vSegs.push({x:rx,y:t.y})}}
  for(const ry of [t.y-8,t.y+8]){const k=t.x+','+ry;if(!seenH.has(k)){seenH.add(k);hSegs.push({x:t.x,y:ry})}}
 }
}
const islets=[[-34,26,3.4,2.1,1],[-28,-8,4.2,2.5,1],[32,-25,3.8,2.2,1],[25,40,3.1,1.9,0],[-27,-42,3.3,2.0,0],[44,-12,2.8,1.8,0]];
const beachLobes=[[-40,8,-11.5,2,3.2,2.4],[40,8,11.5,-1,3.3,2.5],[8,40,1,11.5,3.1,2.2],[-8,-40,-2,-11.5,3.2,2.3],[-24,-24,-10.5,-10,2.8,2.4],[24,24,10.5,10,2.9,2.2]];
function proj(x,y,z=0){
 x-=cam.x;y-=cam.y;
 return [w/2+(c*x+s*y)*scale,h*.602+((s*x-c*y)*tilt-z*up)*scale]
}
function ground(x,y){
 let u=(x-w/2)/scale,v=(y-h*.602)/(tilt*scale);
 return {x:cam.x+c*u+s*v,y:cam.y+s*u-c*v}
}
function resize(){
 w=innerWidth;h=innerHeight;dpr=Math.min(2,devicePixelRatio||1);
 world.width=w*dpr;world.height=h*dpr;g.setTransform(dpr,0,0,dpr,0,0);dirty=true;
}
window.onresize=()=>{resize();measurePins()};resize();
function changeZoom(d){wanted=clamp(wanted+d,.56,1.65);dirty=true;$('#plus').disabled=wanted>=1.65;$('#minus').disabled=wanted<=.56}
$('#plus').onclick=()=>changeZoom(.18);$('#minus').onclick=()=>changeZoom(-.18);
world.onwheel=e=>{e.preventDefault();changeZoom(-Math.sign(e.deltaY)*.09)};
function reset(){
 release();cancelTrip();Object.assign(car,{x:0,y:0,angle:pi/2});cam.x=cam.y=0;zoom=wanted=1;puffs=[];lastStop=null;changeZoom(0);fx(350)
}
$('#reset').onclick=reset;
// Automatic rides stay on the street grid, including rides starting between intersections.
let route=[],dest=null,speed=0,nearby=null,keys=[],puffs=[];
function release(){keys=[];if(!route.length)speed=0;dirty=true}
function cancelTrip(){route=[];dest=null;$('#trip').hidden=true;dirty=true}
function intersections(p){
 let out=[],seen=new Set();
 for(let x of [Math.floor(p.x/16)*16,Math.ceil(p.x/16)*16])for(let y of [Math.floor(p.y/16)*16,Math.ceil(p.y/16)*16]){
  const k=x+','+y;
  if(!seen.has(k)&&(hasVSeg(x,y-8)||hasVSeg(x,y+8)||hasHSeg(x-8,y)||hasHSeg(x+8,y))){seen.add(k);out.push({x,y})}
 }
 return out
}
function straightOk(a,b){
 if(Math.abs(a.x-b.x)<.001&&on(a.x)){
  const rx=line(a.x),y0=Math.min(a.y,b.y),y1=Math.max(a.y,b.y);
  for(let by=Math.floor((y0+1e-4)/16)*16+8;by<y1-1e-4;by+=16)if(!hasVSeg(rx,by))return false;
  return true
 }
 if(Math.abs(a.y-b.y)<.001&&on(a.y)){
  const ry=line(a.y),x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x);
  for(let bx=Math.floor((x0+1e-4)/16)*16+8;bx<x1-1e-4;bx+=16)if(!hasHSeg(bx,ry))return false;
  return true
 }
 return false
}
function graphPath(a,b){
 const key=p=>p.x+','+p.y,startKey=key(a),goalKey=key(b);
 const distMap=new Map([[startKey,0]]),prev=new Map(),q=[a];
 while(q.length){
  q.sort((u,v)=>distMap.get(key(u))-distMap.get(key(v)));
  const u=q.shift(),uk=key(u),du=distMap.get(uk);
  if(uk===goalKey){
   const res=[];for(let cur=b;cur;cur=prev.get(key(cur)))res.unshift(cur);
   return res
  }
  const nbrs=[];
  if(hasVSeg(u.x,u.y+8))nbrs.push({x:u.x,y:u.y+16});
  if(hasVSeg(u.x,u.y-8))nbrs.push({x:u.x,y:u.y-16});
  if(hasHSeg(u.x+8,u.y))nbrs.push({x:u.x+16,y:u.y});
  if(hasHSeg(u.x-8,u.y))nbrs.push({x:u.x-16,y:u.y});
  for(const v of nbrs){
   const vk=key(v),nd=du+16;
   if(nd<(distMap.get(vk)??Infinity)){distMap.set(vk,nd);prev.set(vk,u);q.push(v)}
  }
 }
 return null
}
function navigate(p,point){
 if(!ready&&p){show(p);return}
 release();cancelTrip();
 let best=Infinity;
 for(const goal of point?[point]:[{x:p.x,y:p.y-8},{x:p.x+8,y:p.y}]){
  const paths=[];
  if(straightOk(car,goal))paths.push([goal]);
  for(let a of intersections(car))if(straightOk(car,a))for(let b of intersections(goal))if(straightOk(b,goal)){
   const mid=graphPath(a,b);
   if(mid)paths.push([...mid,goal])
  }
  for(const path of paths){
   let length=0,prev=car;
   for(let item of path){length+=dist(prev,item);prev=item}
   if(length<best){best=length;route=path}
  }
 }
 dest=p;speed=clamp(best/1.75,10,37);
 if(p){$('#trip').textContent='Driving to '+p.name+'…';$('#trip').hidden=false}
 fx(310);dirty=true;
 if(reduced)travel(100)
}
function advance(x,y,dt){
 const dx=x-car.x,dy=y-car.y;
 if(Math.hypot(dx,dy)<.00001)return;
 let t=Math.atan2(dx,dy),diff=t-car.angle;
 car.angle+=Math.atan2(sin(diff),cos(diff))*Math.min(1,dt*18);
 if(!reduced&&puffs.length<9&&(!puffs.length||puffs.at(-1).age>.065))puffs.push({x:car.x-sin(t)*1.38,y:car.y-cos(t)*1.38,age:0});
 car.x=x;car.y=y;dirty=true
}
function travel(dt){
 let budget=dt*speed;
 while(route.length){
  const q=route[0],d=dist(car,q);
  if(d<=budget+.00001){advance(q.x,q.y,dt);budget-=d;route.shift()}
  else{advance(car.x+(q.x-car.x)*budget/d,car.y+(q.y-car.y)*budget/d,dt);break}
 }
 if(!route.length){
  let target=dest;cancelTrip();speed=0;
  if(target){lastStop=target;show(target)}
 }
}
const bindings={w:'up',arrowup:'up',a:'left',arrowleft:'left',s:'down',arrowdown:'down',d:'right',arrowright:'right'};
function press(k){
 if(!k||keys.includes(k))return;
 if(route.length)cancelTrip();
 keys.push(k);speed=6;dirty=true;move(.032)
}
function lift(k){dirty=true;keys=keys.filter(t=>t!==k);if(!keys.length&&!route.length)speed=0}
function stepRoad(lane,from,delta,vertical){
 const sign=Math.sign(delta);
 if(!sign)return from;
 let cur=from,rem=Math.abs(delta);
 while(rem>1e-6){
  const seg=Math.floor((cur+sign*1e-4)/16)*16+8;
  const valid=vertical?hasVSeg(lane,seg):hasHSeg(seg,lane);
  if(!valid)break;
  const edge=seg+sign*8,step=Math.min(rem,Math.abs(edge-cur));
  cur+=sign*step;rem-=step;
  if(step<1e-6)break
 }
 return cur
}
function move(dt){
 speed=Math.min(12,speed+dt*21);
 const k=keys.at(-1),vertical=k==='up'||k==='down',sign=k==='up'||k==='right'?1:-1;
 let a=vertical?'y':'x',b=vertical?'x':'y';
 let from=car[a],lane=line(car[b]),gap=lane-car[b];
 if(Math.abs(gap)>1.2){
  if(keys.length>1){let other=keys.at(-2);let dir=(other==='left'||other==='down')?-1:1;
   if((other==='up'||other==='down')!==vertical){let next=stepRoad(line(from),car[b],dir*dt*speed,!vertical);advance(vertical?next:from,vertical?from:next,dt);return}}
  // Give a perpendicular command between blocks the closest legal turn.
  if(Math.abs(gap)===8)gap=8*sign;
  const next=stepRoad(line(from),car[b],Math.sign(gap)*Math.min(dt*speed,Math.abs(gap)),!vertical);
  advance(vertical?next:from,vertical?from:next,dt);return
 }
 let n=stepRoad(lane,from,sign*dt*speed,vertical);
 advance(vertical?lane:n,vertical?n:lane,dt)
}
window.onkeydown=e=>{
 if(dialog.open||e.metaKey||e.ctrlKey||e.altKey)return;
 const k=bindings[e.key.toLowerCase()];
 if(k){e.preventDefault();press(k)}
 else if(!e.repeat){
  if(e.key==='Escape')cancelTrip();
  if(e.key.toLowerCase()==='m')directory();
  if(e.key.toLowerCase()==='r')reset();
  if(e.key.toLowerCase()==='e'&&nearby)show(nearby);
 }
};
window.onkeyup=e=>lift(bindings[e.key.toLowerCase()]);window.onblur=release;
document.querySelectorAll('[data-key]').forEach(btn=>{
 btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);press(btn.dataset.key)};
 btn.onlostpointercapture=()=>lift(btn.dataset.key);
});
$('#near').onclick=()=>{if(nearby)show(nearby)};
// Orthographic ground and depth-sorted Blender layers use the same camera angles.
function rect(x,y,w,h,r,col){
 g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
}
function oval(x,y,rx,ry,col){g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*pi);g.fill()}
function groundLayer(){
 g.fillStyle='#50d8f2';g.fillRect(0,0,w,h);
 const [ox,oy]=proj(0,0);g.save();g.translate(ox,oy);
 g.transform(c*scale,tilt*s*scale,s*scale,-tilt*c*scale,0,0);
 for(let i=0;i<680;i++){
  let x=sin(i*162.88)*88,y=sin(i*83.34)*86;
  if(!tiles.some(t=>Math.abs(x-t.x)<12&&Math.abs(y-t.y)<12))rect(x,y,1.7+sin(i),.16,.07,'#b7f6ff9e')
 }
 for(const [ix,iy,rx,ry,grass] of islets){
  oval(ix+.1,iy-.7,rx+.9,ry+.8,'#20b0d8');
  oval(ix,iy-.3,rx+.35,ry+.35,'#bca785');
  oval(ix,iy,rx,ry,'#ffe8b0');
  if(grass)oval(ix+.15,iy+.1,rx*.52,ry*.48,'#8ad37e')
 }
 for(const [tx,ty,dx,dy,rx,ry] of beachLobes)oval(tx+dx,ty+dy-.6,rx+.8,ry+.7,'#20b0d8');
 for(const p of tiles)rect(p.x-11.8,p.y-12.5,24.3,24.3,4,'#20b0d8');
 for(const [tx,ty,dx,dy,rx,ry] of beachLobes)oval(tx+dx,ty+dy-.3,rx+.25,ry+.25,'#bca785');
 for(const p of tiles)rect(p.x-11.4,p.y-11.8,23.2,23.2,3.85,'#bca785');
 for(const [tx,ty,dx,dy,rx,ry] of beachLobes)oval(tx+dx,ty+dy,rx,ry,'#ffe8b0');
 for(const p of tiles)rect(p.x-11.48,p.y-11.48,22.96,22.96,3.8,'#ffe8b0');
 for(const p of tiles)rect(p.x-10.89,p.y-10.89,21.78,21.78,3.46,'#66778e');
 g.strokeStyle='#fffce7';g.lineWidth=.073;
 for(const p of tiles){
  const l=hasTile(p.x-16,p.y),r=hasTile(p.x+16,p.y),d=hasTile(p.x,p.y-16),u=hasTile(p.x,p.y+16);
  g.beginPath();
  if(!u){g.moveTo(l?p.x-8:p.x-7.3,p.y+10.45);g.lineTo(r?p.x+8:p.x+7.3,p.y+10.45)}
  if(!d){g.moveTo(l?p.x-8:p.x-7.3,p.y-10.45);g.lineTo(r?p.x+8:p.x+7.3,p.y-10.45)}
  if(!l){g.moveTo(p.x-10.45,d?p.y-8:p.y-7.3);g.lineTo(p.x-10.45,u?p.y+8:p.y+7.3)}
  if(!r){g.moveTo(p.x+10.45,d?p.y-8:p.y-7.3);g.lineTo(p.x+10.45,u?p.y+8:p.y+7.3)}
  g.stroke()
 }
 for(const p of tiles){
  let x=p.x-5.4,y=p.y-5.4;
  g.strokeStyle='#dce3e9';g.lineWidth=.068;g.beginPath();g.roundRect(x-.27,y-.27,11.34,11.34,1.34);g.stroke();
  for(let i=7;i>0;i--)rect(x+.21-i*.05,y-.21-i*.05,10.8+i*.1,10.8+i*.1,1.17+i*.05,'#12203b17');
  rect(x+.21,y-.16,10.8,10.8,1.17,'#2637524d')
 }
 for(const s0 of vSegs){
  for(let j=-1;j<=1;j++)rect(s0.x-.065,s0.y+j*2.53-.665,.13,1.33,.028,'#fff8d9');
  for(let k of [-1,1]){
   let iy=s0.y+k*8;
   if(!hasHSeg(s0.x-8,iy)&&!hasHSeg(s0.x+8,iy))continue;
   for(let q=-4;q<=4;q++)rect(s0.x+q*.491-.144,s0.y+k*4.39-.515,.288,1.03,.032,'#f6f8ef');
  }
 }
 for(const s0 of hSegs){
  for(let j=-1;j<=1;j++)rect(s0.x+j*2.53-.665,s0.y-.065,1.33,.13,.028,'#fff8d9');
  for(let k of [-1,1]){
   let ix=s0.x+k*8;
   if(!hasVSeg(ix,s0.y-8)&&!hasVSeg(ix,s0.y+8))continue;
   for(let q=-4;q<=4;q++)rect(s0.x+k*4.39-.515,s0.y+q*.491-.144,1.03,.288,.032,'#f6f8ef');
  }
 }
 for(let p of tiles){
  let x=p.x+5.47,y=p.y-5.55;
  oval(x,y,.29,.29,'#475873');oval(x,y,.249,.249,'#8491a1');
  for(let j=-1;j<=1;j++)rect(x-.158,y+j*.1-.023,.316,.046,.01,'#4f6175')
 }
 const [cx,cy]=[car.x,car.y];
 g.translate(cx,cy);g.rotate(-car.angle);
 for(let i=8;i>0;i--)oval(.13,-.11,1.02+i*.047,1.67+i*.048,'#0f1a3432');
 g.restore()
}
function drawCar(){
 const [x,y]=proj(car.x,car.y,.91),fr=(Math.round(-car.angle*16/pi)%32+32)%32;
 const t=scale*4.65;
 g.drawImage(images.cars,fr%8*212,Math.floor(fr/8)*212,212,212,x-t/2,y-t/2,t,t);
 for(let p of puffs){
  let [xx,yy]=proj(p.x,p.y,.36+p.age*1.9);
  g.globalAlpha=Math.max(0,.62-p.age*1.5);oval(xx,yy,scale*(.09+p.age*.5),scale*(.09+p.age*.5),'#fffbed');g.globalAlpha=1
 }
 if(!route.length&&!keys.length){
  g.save();g.translate(x,y-scale*1.61);g.beginPath();g.moveTo(-10,-5);g.lineTo(0,2);g.lineTo(10,-5);g.lineWidth=10;g.lineJoin='round';g.lineCap='round';g.strokeStyle='#59411d77';g.stroke();g.translate(0,-2);g.strokeStyle='#fff';g.lineWidth=9;g.stroke();g.lineWidth=5;g.strokeStyle='#ffb516';g.stroke();g.restore()
 }
}
function minimap(){
 const m=radar;m.save();m.fillStyle='#6ad6f3';m.fillRect(0,0,360,360);
 m.translate(180,180);m.rotate(angle);m.scale(3.35,-3.35);
 for(const [ix,iy,rx,ry] of islets){
  m.beginPath();m.ellipse(ix,iy,rx,ry,0,0,2*pi);m.fillStyle='#ffe8b0';m.fill()
 }
 for(const [tx,ty,dx,dy,rx,ry] of beachLobes){
  m.beginPath();m.ellipse(tx+dx,ty+dy,rx,ry,0,0,2*pi);m.fillStyle='#ffe8b0';m.fill()
 }
 for(const p of tiles){
  m.beginPath();m.roundRect(p.x-11.3,p.y-11.3,22.6,22.6,3.8);m.fillStyle='#ffe8b0';m.fill()
 }
 for(const p of tiles){
  m.beginPath();m.roundRect(p.x-10.4,p.y-10.4,20.8,20.8,3.2);m.fillStyle='#fff4d4';m.fill()
 }
 for(const p of tiles){
  m.beginPath();m.roundRect(p.x-5.7,p.y-5.7,11.4,11.4,1.7);m.fillStyle='#8ad37e';m.fill();
  if(p.name){
   m.beginPath();m.arc(p.x,p.y,2.35,0,pi*2);m.fillStyle=p.color;m.fill();m.lineWidth=.75;m.strokeStyle='white';m.stroke()
  }
 }
 m.translate(car.x,car.y);m.rotate(-car.angle);m.beginPath();m.moveTo(0,6.4);m.lineTo(4.6,-4.4);m.lineTo(0,-2.6);m.lineTo(-4.6,-4.4);m.closePath();
 m.lineJoin='round';m.strokeStyle='#26385d';m.lineWidth=2.8;m.stroke();m.strokeStyle='#fff';m.lineWidth=1.6;m.stroke();m.fillStyle='#fa3639';m.fill();m.restore()
}
let visibleTiles=[],lastStop=null;
const layer=document.createElement('canvas'),lg=layer.getContext('2d');
function block(p,x,y,size){
 const [a,b]=proj(car.x,car.y,1);
 const image=images[p.id],u=x-size/2,v=y-size/2;
 if(depth(p)<depth(car)||Math.abs(x-a)>size*.39||b+scale*1.38<y-size*.396||b>y+size*.38){g.drawImage(image,u,v,size,size);return}
 const radius=scale*2.88,N=Math.min(960,Math.ceil(size*dpr)),ratio=N/size;
 if(layer.width!==N)layer.width=layer.height=N;
 const left=u,top=v;
 lg.setTransform(ratio,0,0,ratio,-u*ratio,-v*ratio);
 lg.clearRect(left-1,top-1,size+2,size+2);
 lg.drawImage(image,u,v,size,size);
 const mask=lg.createRadialGradient(a,b,1.3*scale,a,b,radius);
 mask.addColorStop(0,'#000d');mask.addColorStop(1,'#0000');
 lg.globalCompositeOperation='destination-out';lg.fillStyle=mask;lg.fillRect(left,top,size,size);
 lg.globalCompositeOperation='source-over';
 g.drawImage(layer,left,top,size,size)
}
function depth(p){return s*p.x-c*p.y}
function draw(){
 scale=Math.min(w/(w<650?26.9:37.7),h/23.65)*zoom;
 if(w<650&&h>w)scale=Math.min(w/23.8,h/30.5)*zoom;
 groundLayer();
 let sorted=tiles.concat(car).sort((a,b)=>depth(a)-depth(b));visibleTiles=[];
 for(const p of sorted){
  if(p===car){drawCar();continue}
  const [x,y]=proj(p.x,p.y,2.5),size=18*scale;
  if(x+size/2<0||x-size/2>w||y+size/2<0||y-size/2>h)continue;
  block(p,x,y,size);
  visibleTiles.push(p)
 }
 minimap();
 const placed=[],compact=w<=850||h<=570;
 let close=null;
 for(const p of [...places].sort((a,b)=>dist(car,a)-dist(car,b))){
  let [x,y]=proj(p.x,p.y,0),width=p.width||(compact?94:126);
  y-=p.top*scale+11;
  if(w<=670&&x>0&&x<w)x=clamp(x,width/2+9,w-width/2-9);
  const [carX,carY]=proj(car.x,car.y,1.25);
  if(Math.abs(x-carX)<width/2+scale*1.76&&Math.abs(x-carX)>scale*1.45&&y>carY-scale*1.58&&y<carY+scale*1.56+55){
   x=carX+Math.sign(x-carX)*(width/2+scale*1.91+10)
  }
  const overCar=Math.abs(x-carX)<width/2+scale*1.72&&y>carY-scale*1.66&&y<carY+scale*1.56+55;
  const inView=y>(compact?47:60)&&y<h-26&&x>width/2+6&&x<w-width/2-6;
  const topbar=y<(compact?122:166)&&(x<width/2+(compact?205:285)||x>w-width/2-(compact?295:437));
  const corner=y>h-(compact?154:212)&&(x<width/2+(compact?138:211)||x>w-width/2-(compact?168:95));
  const bottom=y>h-84&&Math.abs(x-w/2)<width/2+210;
  const hits=placed.some(q=>Math.abs(q.x-x)<(q.width+width)/2+9&&Math.abs(q.y-y)<62);
  p.pin.hidden=!inView||topbar||corner||overCar||bottom||hits;
  if(!p.pin.hidden){
   p.pin.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)';placed.push({x,y,width})
  }
  if((!close||lastStop===p)&&dist(car,p)<8.7)close=p
 }
 nearby=close;
 $('#near').hidden=!nearby||!!route.length||!!keys.length;
 if(!$('#near').hidden)$('#near').textContent='Visit '+nearby.name;
}
function measurePins(){
 for(const p of places){p.pin.hidden=false;p.width=p.pin.offsetWidth;p.pin.hidden=true}dirty=true
}
document.fonts.ready.then(measurePins);
const tester=document.createElement('canvas').getContext('2d',{willReadFrequently:true});tester.canvas.width=tester.canvas.height=1;
function hit(x,y){
 for(let i=visibleTiles.length-1;i>=0;i--){
  let p=visibleTiles[i],im=images[p.id],[a,b]=proj(p.x,p.y,2.5),u=.5+(x-a)/(18*scale),v=.5+(y-b)/(18*scale);
  if(u<0||u>=1||v<0||v>=1)continue;
  tester.clearRect(0,0,1,1);tester.drawImage(im,u*im.width,v*im.height,1,1,0,0,1,1);
  if(location.protocol==='file:'&&!window.TOWN_ASSETS){
   if(Math.abs(u-.5)+Math.abs(v-.55)<.36)return p;
   continue
  }
  if(tester.getImageData(0,0,1,1).data[3]>110)return p
 }
}
world.onpointermove=e=>{if(ready&&e.pointerType==='mouse')world.style.cursor=hit(e.clientX,e.clientY)?.name?'pointer':'default'};
world.onclick=e=>{
 let p=hit(e.clientX,e.clientY);if(p?.name){navigate(p);return}
 let q=ground(e.clientX,e.clientY),best=Infinity,target=null;
 for(const s0 of vSegs){
  const pt={x:s0.x,y:clamp(q.y,s0.y-8,s0.y+8)},d=dist(q,pt);
  if(d<best){best=d;target=pt}
 }
 for(const s0 of hSegs){
  const pt={x:clamp(q.x,s0.x-8,s0.x+8),y:s0.y},d=dist(q,pt);
  if(d<best){best=d;target=pt}
 }
 if(target&&best<=6)navigate(null,target)
};
let last=0;
function tick(time){
 let dt=Math.min(.056,(time-last)/1000);last=time;
 if(!dialog.open){
  if(keys.length)move(dt);
  else if(route.length)travel(dt)
 }
 if(puffs.length){puffs.forEach(p=>p.age+=dt);puffs=puffs.filter(p=>p.age<.4);dirty=true}
 if(dist(cam,car)>.001){
  let ease=reduced?1:1-Math.exp(-13*dt);
  cam.x+=(car.x-cam.x)*ease;cam.y+=(car.y-cam.y)*ease;dirty=true
 }
 if(Math.abs(zoom-wanted)>.001){zoom+=(wanted-zoom)*(reduced?1:Math.min(1,dt*12));dirty=true}
 if(dirty){dirty=false;draw()}
 requestAnimationFrame(tick)
}
async function init(){
 try{
  await Promise.all([...new Set(tiles.map(t=>t.id).concat('cars'))].map(async key=>{
   const img=new Image();img.src=artURL(key);images[key]=img;await img.decode()
  }));
  ready=true;measurePins();draw();$('#loading').hidden=true;requestAnimationFrame(tick)
 }catch(err){
  $('#loading').hidden=true;directory();console.error(err)
 }
}
init()
