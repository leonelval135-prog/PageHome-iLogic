'use strict';
const $=s=>document.querySelector(s),cv=$('#c'),g=cv.getContext('2d'),W=240,WORLD=1700;let H=180,GY=118,FY=GY+16,hold=false,cut=null;
g.imageSmoothingEnabled=false;
function fit(){const r=$('#stage').getBoundingClientRect();H=clamp(Math.round(W*r.height/Math.max(r.width,1)),240,700);cv.width=W;cv.height=H;GY=H-62;FY=GY+16;g.imageSmoothingEnabled=false}
const music=$('#music');
let mode='title',t=0,cam=0,sp=0,score=0,fade=0,fadeDir=0,fadeCb=null;
const key={l:0,r:0},bel={x:30,dir:1,wk:0,mv:0},leo={x:300,dir:-1,wk:0,mv:0,follow:false};
const done={};let fw=[],sparks=[],conf=[],floaters=[],smoke=[],lit=true,canBlow=false;
const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sr=i=>{const s=Math.sin(i*127.1)*43758.5453;return s-Math.floor(s)};
const mix=(a,b,k)=>a.map((v,i)=>Math.round(v+(b[i]-v)*k));
const rgb=a=>`rgb(${a[0]},${a[1]},${a[2]})`;
const pts=[];for(let i=0;i<12;i++)pts.push({x:130+i*118,y:GY-30-(i%3)*9,got:0});

/* ---------- Textos ---------- */
const L={
meet:[['Leonel','¡Hola! Tú debes ser la princesa Belén.'],['Belén','Sí... ¿y tú quién eres?'],['Leonel','Me llamo Leonel. Y... eres muy bonita.'],['Belén','Jeje... gracias. Me haces sonrojar.'],['Leonel','Hoy es un día especial. ¿Me dejas acompañarte hasta tu castillo?'],['Belén','¡Claro que sí! Vamos.']],
bridge:[['Leonel','Cuidado con el río, Belén.'],['Belén','Qué bonito se ve el agua desde aquí.'],['Leonel','¿Me das la mano? No quiero que te caigas.'],['Belén','Claro... tómala.']],
bridge2:[['Leonel','Pensar que ya hace más de 2 años que te conozco... y aún no me lo creo.'],['Belén','Yo tampoco, Leonel.']],
flores:[['Belén','¡Cuántas flores! Huelen riquísimo.'],['Leonel','Pero ninguna es tan linda como tú.'],['Belén','Ay, Leonel...'],['Leonel','Es en serio. Eres una niña con el mejor corazón que he conocido.'],['Leonel','Mira, ya se ve tu castillo a lo lejos.']],
castle:[['Leonel','Llegamos, Belén. Mira hacia el cielo...'],['Belén','¡Fuegos artificiales! ¿Son para mí?'],['Leonel','Para ti, princesa. ¡Feliz cumpleaños!'],['Belén','¡Gracias! Son hermosos...'],['Leonel','Pasemos al castillo, tengo algo más para ti.']],
table:[['Belén','¿Un pastel? ¡Qué lindo detalle!'],['Leonel','Cumples 17 años hoy. No podía olvidarlo.'],['Belén','Jeje, qué tierno.'],['Leonel','Pide un deseo y sopla las velas.']],
give:[['Belén','¡Lo hice! Pedí mi deseo.'],['Leonel','Ahora toma. Esto es para ti. Léela con calma.']]};

const LETTER=`Feliz cumpleaños mi niña, vaya que no olvidé tu cumpleaños jeje, espero que disfrutes de tu día, cumples 17 años y aún no puedo creer que te conozco hace más de 2 años, en fin, quiero que sepas que te quiero mucho, y espero puedas perdonarme por todo lo que te he hecho, tenía planeado una sorpresa para ti pero la vida nos dio una vuelta de 360 grados y no fue posible :(, pero igual quería hacerte llegar esto... eres una niña espectacular, sin duda una niña con el mejor corazón que he conocido, te quiero y te amo como no tienes una idea, espero esto no te haya enojado, solo no quería quedarme con las manos vacías ni quedarme con todo lo que te quería decir, en fin... Te deseo un muy feliz cumpleaños en compañía de toda tu familia <3`;

/* ---------- Diálogos ---------- */
let dq=[],dcb=null,dtxt='',dpos=0,dact=false;
const dlg=$('#dlg'),dn=$('#dn'),dt=$('#dt');
function say(lines,cb){dq=lines.slice();dcb=cb;dact=true;dlg.classList.add('on');hint('');next()}
function next(){
  if(!dq.length){dact=false;dlg.classList.remove('on');const c=dcb;dcb=null;c&&c();return}
  const[w,tx]=dq.shift();dn.textContent=w;dn.className=w==='Belén'?'b':'l';dtxt=tx;dpos=0;dlg.classList.remove('rdy');dt.textContent='';
}
const adv=()=>{if(dpos<dtxt.length)dpos=dtxt.length;else next()};
function hint(s){$('#hint').textContent=s}
function fadeTo(cb){fadeDir=1;fadeCb=cb}

/* ---------- Entrada ---------- */
function bind(id,k){const b=$(id);
  const on=e=>{e.preventDefault();key[k]=1;b.classList.add('dn')},off=e=>{e.preventDefault();key[k]=0;b.classList.remove('dn')};
  b.addEventListener('pointerdown',on);['pointerup','pointerleave','pointercancel'].forEach(n=>b.addEventListener(n,off));
}
bind('#bl','l');bind('#br','r');
function act(){
  if(mode==='title'||$('#letter').classList.contains('on'))return;
  if(dact)adv();else if(canBlow)blow();
}
$('#ba').addEventListener('pointerdown',e=>{e.preventDefault();$('#ba').classList.add('dn');act()});
['pointerup','pointerleave'].forEach(n=>$('#ba').addEventListener(n,()=>$('#ba').classList.remove('dn')));
dlg.addEventListener('pointerdown',e=>{e.preventDefault();act()});
addEventListener('keydown',e=>{
  if(e.repeat&&/Space|Enter|KeyE/.test(e.code))return;
  if(/ArrowLeft|KeyA/.test(e.code))key.l=1;
  if(/ArrowRight|KeyD/.test(e.code))key.r=1;
  if(/Space|Enter|KeyE/.test(e.code)){e.preventDefault();act()}
});
addEventListener('keyup',e=>{if(/ArrowLeft|KeyA/.test(e.code))key.l=0;if(/ArrowRight|KeyD/.test(e.code))key.r=0});
document.addEventListener('contextmenu',e=>e.preventDefault());
$('#mu').onclick=()=>{music.muted=!music.muted;$('#mu').textContent=music.muted?'🔇':'🔊'};
$('#go').onclick=()=>{
  music.volume=.7;music.play().catch(()=>{});
  $('#start').classList.add('off');openBook();
  
};
$('#again').onclick=()=>location.reload();

/* ---------- Dibujo: personajes ---------- */
function heart(x,y,c,s=1){const p=['.xx.xx.','xxxxxxx','xxxxxxx','.xxxxx.','..xxx..','...x...'];
  p.forEach((r,j)=>{for(let i=0;i<7;i++)if(r[i]==='x')R(x+i*s,y+j*s,s,s,c)})}
function disc(cx,cy,r,c){for(let j=-r;j<=r;j++){const w=Math.floor(Math.sqrt(r*r-j*j));R(cx-w,cy+j,w*2+1,1,c)}}
function tri(cx,y,hw,h,c){for(let i=0;i<h;i++){const w=Math.round(hw*i/h);R(cx-w,y+i,w*2+1,1,c)}}
function person(x,y,o){
  const b=o.mv?Math.abs(Math.sin(o.wk))*1.6:0,yy=y-b,d=o.dir,ex=d>0?1:0,st=o.mv?Math.sin(o.wk):0,sk='#ffd7b5';
  R(x-5,y-1,10,2,'rgba(0,0,0,.28)');
  if(o.girl){
    R(x-5,yy-20,10,13,'#6b3a1e');R(x-3,yy-18,6,6,sk);R(x-4,yy-20,8,3,'#7d4624');
    R(x-2+ex,yy-15,1,2,'#222');R(x+ex,yy-15,1,2,'#222');R(x-3+ex*2,yy-13,1,1,'#ff9eb5');
    R(x-3,yy-22,6,2,'#ffd23f');R(x-3,yy-23,1,1,'#ffd23f');R(x,yy-23,1,1,'#ffd23f');R(x+2,yy-23,1,1,'#ffd23f');
    R(x-3,yy-12,6,3,'#ff7eb6');R(x-4,yy-9,8,3,'#ff7eb6');R(x-5,yy-6,10,4,'#ff5fa2');R(x-5,yy-3,10,1,'#fff');
    R(x-2+Math.round(st),yy-2,1,2,sk);R(x+1-Math.round(st),yy-2,1,2,sk);
  }else{
    R(x-4,yy-22,8,4,'#3b2a1a');R(x-3,yy-19,6,6,sk);R(x-4,yy-19,1,3,'#3b2a1a');
    R(x-2+ex,yy-16,1,2,'#222');R(x+ex,yy-16,1,2,'#222');
    R(x-4,yy-13,8,7,'#4a90e2');R(x-5,yy-12,1,5,'#4a90e2');R(x+4,yy-12,1,5,'#4a90e2');R(x-4,yy-7,8,1,'#ffd23f');
    R(x-4,yy-6,8,4,'#2d3e6b');R(x-3+Math.round(st*2),yy-2,3,2,'#1d2a4d');R(x+Math.round(-st*2),yy-2,3,2,'#1d2a4d');
  }
}
function actors(){
  person(leo.x-cam,FY,{dir:leo.dir,wk:leo.wk,mv:leo.mv});
  person(bel.x-cam,FY,{girl:1,dir:bel.dir,wk:bel.wk,mv:bel.mv});
  if(hold&&!cut&&bel.x-leo.x>8&&bel.x-leo.x<24)R(leo.x-cam+5,FY-9,bel.x-leo.x-9,2,'#ffd7b5');
}

/* ---------- Dibujo: mundo ---------- */
function sky(p){
  const A=[110,190,240],B=[255,150,110],C=[28,20,70];
  const top=p<.6?mix(A,B,p/.6):mix(B,C,(p-.6)/.4),bot=mix(top,[255,235,205],.5*(1-clamp((p-.5)*2,0,1)));
  const gr=g.createLinearGradient(0,0,0,GY);gr.addColorStop(0,rgb(top));gr.addColorStop(1,rgb(bot));g.fillStyle=gr;g.fillRect(0,0,W,H);
  if(p>.62){g.globalAlpha=clamp((p-.62)*3,0,1);for(let i=0;i<46;i++)if((t/20+i)%5>.4)R(sr(i)*W,sr(i+9)*(GY-60),1,1,'#fff');g.globalAlpha=1}
  if(p<.85){const sy=40+p*(GY-66);disc(235,sy,12,'#fff2a8');disc(235,sy,9,'#ffd23f')}
  if(p>.7){g.globalAlpha=clamp((p-.7)*3,0,1);disc(66,32,9,'#f4f1d0');disc(70,30,8,'#1c1446');g.globalAlpha=1}
  if(p>.75){const k=(t%420)/45;if(k<1){R(W-10-k*210,16+k*90,5,1,'#fff');R(W-6-k*210,15+k*90,2,1,'#ffe27a')}}
}
function hills(){[[.18,'#8fb6d9',44,.018],[.38,'#6aa7b0',30,.026]].forEach(([s,c,h,f],k)=>{
  for(let x=0;x<W;x+=4){const hh=h+Math.sin((x+cam*s)*f)*10+Math.sin((x+cam*s)*f*2.7+k)*4;R(x,GY-hh+10,4,hh,c)}})}
function clouds(){for(let i=0;i<6;i++){const w=W+90,x=(((i*173-cam*.15+t*.06)%w)+w)%w-45,y=16+(i%6)*GY*.12;
  R(x,y,26,6,'rgba(255,255,255,.85)');R(x+5,y-4,16,4,'rgba(255,255,255,.85)');R(x+3,y+6,20,2,'rgba(255,255,255,.5)')}}
function tree(x,y,s){R(x-3,y-14,6,16,'#7a4a24');R(x-10,y-38,20,12,'#2f8f46');R(x-14,y-30,28,14,'#37a552');R(x-8,y-44,16,8,'#2f8f46');R(x-5,y-34,3,3,'#e94a5f');R(x+4,y-26,3,3,'#e94a5f')}
function castle(cx,by,glow){
  const w='#e8d5e8',sh='#c9aecb',rf='#ff5fa2',win=glow?'#ffe27a':'#7aa6d8';
  R(cx-45,by-60,90,60,w);for(let j=0;j<6;j++)R(cx-45,by-56+j*10,90,1,sh);
  for(let i=0;i<9;i++)R(cx-45+i*10,by-65,6,5,w);
  [-58,34].forEach(o=>{R(cx+o,by-95,24,95,'#d9bedb');R(cx+o,by-95,3,95,sh);tri(cx+o+12,by-123,17,28,rf);R(cx+o+10,by-72,5,9,win);R(cx+o+10,by-48,5,9,win)});
  R(cx-12,by-100,24,100,w);R(cx-12,by-100,3,100,sh);tri(cx,by-132,17,32,rf);R(cx-3,by-86,6,12,win);R(cx-3,by-62,6,10,win);
  [[-46,-123],[46,-123],[0,-132]].forEach(([o,y],i)=>{R(cx+o,by+y-12,1,12,'#6b3a1e');const fl=Math.sin(t*.12+i)*2;R(cx+o+1,by+y-12,7+fl,4,'#ffd23f')});
  R(cx-10,by-26,20,26,'#6b3a1e');R(cx-10,by-30,20,4,'#6b3a1e');R(cx-8,by-29,16,3,'#7d4a2a');R(cx+5,by-14,2,2,'#ffd23f');R(cx-30,by-44,8,10,win);R(cx+22,by-44,8,10,win);
}
function world(){
  const p=sp;sky(p);hills();clouds();birds();
  R(0,GY,W,H-GY,'#5ec26a');R(0,GY,W,3,'#7ee08a');
  R(0,GY+10,W,12,'#e2c391');for(let x=0;x<W;x+=9)R(x+((cam*1)|0)%9*0,GY+13+(x%5),2,1,'#cfae78');
  for(let i=0;i<16;i++){const x=70+i*105+sr(i)*40;if(x>720&&x<950||x>1430)continue;const sx=x-cam;if(sx>-20&&sx<W+20)tree(sx,GY+8,1)}
  castle(1560-cam,GY+10,p>.55);
  // río y puente
  const rx=740-cam,rw=190;
  if(rx<W&&rx+rw>0){R(rx,GY+2,rw,H-GY,'#3a8fd6');
    for(let i=0;i<14;i++){const wx=rx+(i*14+t*.4)%rw;R(wx,GY+24+(i%4)*7,6,1,'#9fd6ff')}
    R(rx-3,GY+2,3,H-GY,'#5ec26a');R(rx+rw,GY+2,3,H-GY,'#5ec26a');
    R(rx-6,GY+11,rw+12,8,'#a0693a');for(let x=0;x<rw+12;x+=7)R(rx-6+x,GY+11,1,8,'#7d4f2a');R(rx-6,GY+11,rw+12,1,'#c48a52');
    for(let x=0;x<=rw;x+=24){R(rx+x,GY-1,3,12,'#7d4f2a')}R(rx,GY,rw,2,'#c48a52')}
  // flores
  for(let i=0;i<190;i++){const wx=i*9+sr(i)*7,dense=wx>1100&&wx<1450;if(!dense&&sr(i+3)>.45)continue;
    const sx=wx-cam;if(sx<-4||sx>W+4)continue;if(wx>735&&wx<935)continue;
    const y=sr(i*3)>.5?GY+4+sr(i*5)*4:GY+25+sr(i*7)*28,c=['#ff6b9d','#ffd23f','#fff','#c77dff','#ff9a3c'][i%5],sw=Math.round(Math.sin(t*.05+i));
    R(sx,y,1,3,'#2f8f46');R(sx+sw-0.0,y-2,3,2,c);R(sx+sw+1,y-3,1,1,'#ffe27a')}
  // corazones
  pts.forEach((h,i)=>{if(h.got)return;const sx=h.x-cam;if(sx<-8||sx>W+8)return;const y=h.y+Math.sin(t*.07+i)*3;heart(sx-3,y,'#ff3d71');R(sx-2,y+1,1,1,'#fff')});
  // mariposas
  if(p<.6)for(let i=0;i<5;i++){const wx=300+i*330+Math.sin(t*.02+i)*40,sx=wx-cam,y=GY-24+Math.sin(t*.05+i*2)*10,f=Math.sin(t*.4+i)>0?2:1;
    if(sx>-6&&sx<W+6){R(sx-f,y,f,2,['#ff9ec7','#ffe27a','#9ec7ff'][i%3]);R(sx+1,y,f,2,['#ff9ec7','#ffe27a','#9ec7ff'][i%3])}}
}
function night(){const p=sp;if(p>.5){g.fillStyle=`rgba(20,10,70,${clamp((p-.5)*.7,0,.38)})`;g.fillRect(0,0,W,H)}
  if(p>.55){g.globalAlpha=clamp((p-.55)*2,0,1);for(let i=0;i<18;i++){const x=(sr(i)*W+Math.sin(t*.02+i)*20+W)%W,y=GY-10+Math.sin(t*.03+i*3)*28+sr(i+4)*30;
    R(x,y,2,2,'#e9ff7a');if((t+i*7)%40<20)R(x-1,y-1,4,4,'rgba(233,255,122,.25)')}g.globalAlpha=1}}

/* ---------- Dibujo: salón ---------- */
function room(){
  R(0,0,W,H,'#4b2f63');for(let x=0;x<W;x+=16)R(x,0,8,GY-8,'#563873');
  g.save();g.translate(0,(GY-132)*.5);[38,202].forEach(x=>{R(x-16,20,32,48,'#f0c070');R(x-13,23,26,42,'#141c4a');for(let i=0;i<5;i++)R(x-11+i*5,26+(i*7)%20,1,1,'#fff');disc(x+5,34,4,'#f4f1d0');R(x-1,23,2,42,'#f0c070');R(x-13,44,26,2,'#f0c070')});
  g.restore();const cols=['#ff5fa2','#ffd23f','#4a90e2','#5ec26a','#c77dff'];
  for(let x=0;x<W;x+=12){const y=10+Math.round(Math.sin(x*.04)*0+Math.abs((x%96)-48)/6);R(x,y,1,1,'#fff');tri(x+6,y,5,9,cols[(x/12|0)%5])}
  g.font='bold 9px monospace';g.fillStyle='#fff';g.textAlign='center';g.fillText('FELIZ CUMPLE BELEN',W/2,45);g.textAlign='left';
  g.save();g.translate(0,(GY-132)*.5);[88,226].forEach((x,i)=>{R(x-1,70,3,10,'#8a6a3a');const f=Math.sin(t*.3+i)*1.5;g.fillStyle='rgba(255,170,60,.18)';g.fillRect(x-14,56,28,28);R(x-2,64,4,6+f,'#ff9a3c');R(x-1,66,2,4+f,'#ffe27a')});
  g.restore();R(0,GY-8,W,4,'#2e1a3d');
  for(let j=0;j<9;j++)for(let i=0;i<21;i++)R(i*16,GY-4+j*8,16,8,(i+j)%2?'#c9a37a':'#b88d63');
  R(0,GY+10,W,14,'#c0392b');R(0,GY+10,W,1,'#f1c40f');R(0,GY+23,W,1,'#f1c40f');for(let x=0;x<W;x+=14)R(x,GY+16,6,1,'#e86a5a');
  // globos
  [[222,GY-96,'#ff5fa2'],[208,GY-110,'#4a90e2'],[234,GY-84,'#ffd23f'],[194,GY-94,'#c77dff']].forEach(([x,y,c],i)=>{const yy=y+Math.sin(t*.04+i)*3;R(x,yy+10,1,40,'#fffa');disc(x,yy,6,c);R(x-2,yy-3,2,2,'#fff8')});
  // regalos
  R(222,GY+4,16,12,'#4a90e2');R(229,GY+4,2,12,'#ffd23f');R(226,GY-1,8,4,'#ffd23f');R(225,GY-6,10,5,'#5ec26a');R(229,GY-6,2,5,'#fff');
  // mesa y pastel
  R(168,GY-2,48,5,'#fff');R(170,GY+3,44,12,'#f8c8dc');for(let x=170;x<214;x+=4)R(x,GY+13,2,3,'#f8c8dc');
  R(180,GY-10,24,8,'#fbe3ef');R(180,GY-6,24,2,'#ff9ec7');R(185,GY-17,14,7,'#ff9ec7');R(185,GY-14,14,2,'#fbe3ef');R(190,GY-20,4,3,'#e63946');
  [187,191,195].forEach((x,i)=>{R(x,GY-23,2,6,['#6fb4ff','#fff','#ffd23f'][i]);if(lit){const f=Math.sin(t*.4+i)*1;R(x,GY-27+f,2,3,'#ffd23f');R(x,GY-26+f,2,1,'#fff')}});
  if(lit){g.fillStyle='rgba(255,210,100,.12)';g.fillRect(172,GY-36,40,36)}
  R(216,GY-8,3,10,'#fff');R(158,GY-8,6,6,'#ffd23f');
}

/* ---------- Efectos ---------- */
function rocket(){fw.push({x:rnd(40,W-40),y:H,ty:rnd(30,GY*.55),c:`hsl(${rnd(0,360)|0},100%,65%)`,p:[]})}
function boom(x,y,c){const n=40;for(let i=0;i<n;i++){const a=i/n*6.283,s=rnd(.6,1.9);sparks.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:60,c})}}
function fx(){
  fw.forEach(r=>{r.y-=2.4;r.p.push([r.x,r.y]);if(r.p.length>6)r.p.shift();r.p.forEach((q,i)=>R(q[0],q[1],1,1,'rgba(255,230,180,'+i/6+')'));if(r.y<=r.ty){boom(r.x,r.y,r.c);r.d=1}});fw=fw.filter(r=>!r.d);
  sparks.forEach(s=>{s.x+=s.vx;s.y+=s.vy;s.vy+=.025;s.vx*=.99;s.l--;g.globalAlpha=clamp(s.l/40,0,1);R(s.x,s.y,2,2,s.c)});g.globalAlpha=1;sparks=sparks.filter(s=>s.l>0);
  conf.forEach(c=>{c.x+=c.vx+Math.sin(t*.1+c.y)*.2;c.y+=c.vy;c.vy=Math.min(c.vy+.03,1.1);R(c.x,c.y,2,2,c.c)});conf=conf.filter(c=>c.y<H);
  smoke.forEach(s=>{s.y-=.3;s.x+=Math.sin(t*.1+s.y)*.2;s.l--;g.globalAlpha=clamp(s.l/40,0,.6);R(s.x,s.y,3,3,'#ddd')});g.globalAlpha=1;smoke=smoke.filter(s=>s.l>0);
  floaters.forEach(f=>{f.y-=f.v;f.x+=Math.sin(t*.05+f.s)*.4;heart(f.x,f.y,f.c,f.z)});floaters=floaters.filter(f=>f.y>-16);
}
const party=()=>{for(let i=0;i<70;i++)conf.push({x:rnd(0,W),y:rnd(-40,0),vx:rnd(-.3,.3),vy:rnd(.3,1),c:['#ff5fa2','#ffd23f','#6fb4ff','#7dff9a','#c77dff'][i%5]})};

/* ---------- Lógica ---------- */
function blow(){
  canBlow=false;lit=false;hint('');party();
  for(let i=0;i<8;i++)smoke.push({x:186+i%3*4,y:GY-28,l:60+i*5});
  setTimeout(()=>say(L.give,openLetter),900);
}
function openLetter(){
  const el=$('#lt'),box=$('#letter'),btn=$('#lc');el.textContent='';btn.classList.remove('on');box.classList.add('on');
  let i=0;const iv=setInterval(()=>{i+=2;el.textContent=LETTER.slice(0,i);el.scrollTop=el.scrollHeight;if(i>=LETTER.length){clearInterval(iv);btn.classList.add('on')}},30);
  el.onclick=()=>{i=LETTER.length};
  btn.onclick=()=>{box.classList.remove('on');finish()};
}
function finish(){
  mode='end';bel.x=148;leo.x=122;bel.dir=1;leo.dir=1;bel.mv=leo.mv=0;party();
  if(score>=12)$('#endp').textContent='Juntaste los 12 corazones 💖 Te quiero mucho, Belén.';
  $('#end').classList.add('on');
}
function enterRoom(){
  mode='inside';cam=0;bel.x=24;leo.x=4;bel.dir=1;leo.dir=1;fw=[];sparks=[];hint('Camina hacia la mesa ▶');
}
function update(){
  t++;if(mode==='hands')cutUpdate();
  const free=!dact&&!fadeDir&&(mode==='walk'||mode==='inside'),dx=key.r-key.l;
  if(free&&dx){bel.x+=dx*1.3;bel.dir=dx;bel.wk+=.28;bel.mv=1}else bel.mv=0;
  const lim=mode==='inside'?150:!done.m?272:1480;
  if(mode==='walk'||mode==='inside')bel.x=clamp(bel.x,14,lim);
  if(leo.follow||mode==='inside'||mode==='end'||mode==='blow'){
    const tg=mode==='end'?122:bel.x-(hold?16:24);leo.mv=Math.abs(tg-leo.x)>1.2?1:0;
    if(leo.mv){leo.wk+=.28;leo.dir=tg>leo.x?1:-1}else leo.dir=bel.x>leo.x?1:-1;leo.x+=(tg-leo.x)*.09;
  }
  const tgc=mode==='walk'||mode==='castle'||mode==='hands'?clamp(bel.x-W*.4,0,WORLD-W):0;cam+=(tgc-cam)*.1;
  sp+=((mode==='title'?0:mode==='castle'?1:clamp(bel.x/1470,0,1))-sp)*.03;
  if(dact&&dpos<dtxt.length){dpos+=.65;dt.textContent=dtxt.slice(0,dpos|0);if(dpos>=dtxt.length)dlg.classList.add('rdy')}
  if(mode==='walk'&&!dact&&!fadeDir){
    pts.forEach(h=>{if(!h.got&&Math.abs(bel.x-h.x)<12){h.got=1;score++;$('#sc').textContent='❤ '+score+'/12';for(let i=0;i<10;i++)sparks.push({x:h.x-cam,y:h.y,vx:rnd(-1,1),vy:rnd(-1,.5),l:30,c:'#ff7eb6'})}});
    if(!done.m&&bel.x>=262){done.m=1;key.r=key.l=0;say(L.meet,()=>{leo.follow=true})}
    else if(!done.b&&bel.x>=700){done.b=1;say(L.bridge,()=>hands(()=>say(L.bridge2)))}
    else if(!done.f&&bel.x>=1180){done.f=1;say(L.flores)}
    else if(!done.c&&bel.x>=1460){done.c=1;mode='castle';bel.mv=0;for(let i=0;i<3;i++)setTimeout(rocket,i*500);say(L.castle,()=>fadeTo(enterRoom))}
  }
  if(mode==='castle'&&t%38===0)rocket();
  if(mode==='inside'&&!dact&&!done.t&&bel.x>=148){done.t=1;mode='blow';say(L.table,()=>{canBlow=true;hint('Toca A para soplar las velas')})}
  if(mode==='end'){if(t%14===0)floaters.push({x:rnd(10,W-20),y:H+4,v:rnd(.3,.8),c:['#ff5fa2','#ff3d71','#ffb3d1'][t%3],z:rnd(1,2.4)|0||1,s:rnd(0,6)});if(t%160===0)party()}
  if(fadeDir){fade+=fadeDir*.03;if(fade>=1){fade=1;fadeDir=-1;fadeCb&&fadeCb();fadeCb=null}else if(fade<=0){fade=0;fadeDir=0}}
}
function render(){
  g.clearRect(0,0,W,H);
  if(mode==='inside'||mode==='blow'||mode==='end'){room();actors();fx()}
  else{if(cut){g.save();g.translate(W/2,H*.5);g.scale(cut.z,cut.z);g.translate(-(bel.x-8-cam),-(FY-10))}world();actors();if(cut)handsDraw();night();if(cut){g.restore();const k=clamp((cut.z-1)/2.6,0,1)*H*.1;R(0,0,W,k,'#000');R(0,H-k,W,k,'#000')}fx()}
  if(mode==='title'){g.fillStyle='rgba(20,10,60,.25)';g.fillRect(0,0,W,H)}
  if(fade>0){g.fillStyle=`rgba(0,0,0,${fade})`;g.fillRect(0,0,W,H)}
}
/* ---------- Pájaros, zoom de manos y libro ---------- */
function birds(){if(sp>.5)return;for(let i=0;i<4;i++){const w=W+60,x=(((i*140-cam*.3+t*.35)%w)+w)%w-30,y=22+i*GY*.07+Math.sin(t*.05+i)*5,f=Math.sin(t*.3+i)>0?1:-1;R(x-3,y+f,3,1,'#2b2b44');R(x,y,1,1,'#2b2b44');R(x+1,y+f,3,1,'#2b2b44')}}
const ease=x=>x*x*(3-2*x);
function hands(cb){mode='hands';hold=true;key.l=key.r=0;bel.mv=0;bel.dir=1;cut={t:0,z:1,a:0,cb}}
function cutUpdate(){const c=cut,T=++c.t;
  c.z=T<50?1+2.6*ease(T/50):T<190?3.6:3.6-2.6*ease(clamp((T-190)/50,0,1));c.a=clamp((T-70)/40,0,1);
  if(T===115)for(let i=0;i<9;i++)floaters.push({x:W/2+rnd(-24,24),y:H*.5-8,v:rnd(.4,.9),c:'#ff5fa2',z:2,s:rnd(0,6)});
  if(T>=240){const f=c.cb;cut=null;mode='walk';f&&f()}}
function handsDraw(){const a=cut.a,y=FY-9,lx=leo.x-cam+5,bx=bel.x-cam-4,m=(lx+bx)/2,A=Math.round((m-lx)*a),B=Math.round((bx-m)*a);
  R(lx,y,A,2,'#4a90e2');R(bx-B,y,B,2,'#ffd7b5');
  if(a>=1){R(m-1,y-1,3,3,'#ffd7b5');heart(m-3,y-13-Math.sin(t*.1)*1.5,'#ff3d71')}}
const STORY=[['👑','Hace mucho, mucho tiempo, en un reino lleno de flores y luces, vivía una princesa llamada Belén, la de la mirada más dulce y el corazón más grande de todos los reinos.'],
['🌙','Aquel día el reino despertó distinto: en el castillo había una sorpresa esperándola, y por el camino de las flores alguien la aguardaba.'],
['🌹','Su nombre era Leonel, un joven que desde hacía más de 2 años guardaba un cariño enorme por ella, y que jamás olvidaría su cumpleaños.'],
['🏰','Porque hoy, princesa, es tu día. Pasa la página y camina conmigo hacia tu castillo...']];
let bp=-1,btx='',bi=0,biv=null,block=false;
function openBook(){$('#book').classList.add('on')}
function showPage(i){$('#ic').textContent=STORY[i][0];btx=STORY[i][1];bi=0;$('#bt').textContent='';
  $('#nx').textContent=i===STORY.length-1?'Toca para empezar la aventura ▶':'Toca para seguir ▶';
  clearInterval(biv);biv=setInterval(()=>{bi+=2;$('#bt').textContent=btx.slice(0,bi);if(bi>=btx.length)clearInterval(biv)},30)}
$('#book').addEventListener('pointerdown',e=>{
  e.preventDefault();if(block)return;
  if(bp===-1){block=true;$('#cv').classList.add('open');bp=0;showPage(0);setTimeout(()=>{block=false;$('#cv').style.visibility='hidden'},1300);return}
  if(bi<btx.length){bi=btx.length;$('#bt').textContent=btx;clearInterval(biv);return}
  if(bp<STORY.length-1){block=true;bp++;const p=$('#pg');p.classList.remove('turn');void p.offsetWidth;p.classList.add('turn');setTimeout(()=>showPage(bp),350);setTimeout(()=>block=false,700)}
  else{clearInterval(biv);$('#book').classList.remove('on');mode='walk';hint('Mantén ▶ para caminar');setTimeout(()=>{if(!done.m&&!dact)hint('')},5000)}
});
fit();addEventListener('resize',fit);

let last=performance.now(),acc=0;
(function loop(n){acc+=Math.min(n-last,100);last=n;while(acc>=16.667){update();acc-=16.667}render();requestAnimationFrame(loop)})(last);
