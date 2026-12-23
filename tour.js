/* 5.04 kWp — parallel projection with inclined panel planes. All dimensions in m.
   Prepaint cell grids and fasteners once; no per-frame image or network requests. */
(() => {
  const hero=document.querySelector('#home'),walk=hero.querySelector('.walk');
  const lens=walk.querySelector('.lens'),canvas=lens.querySelector('canvas');
  const ctx=canvas.getContext('2d'),mat=hero.querySelector('.callout'),tag=mat.querySelector('.tag');
  const play=hero.querySelector('.play'),steps=[...hero.querySelectorAll('[data-stop]')];
  const cue=hero.querySelector('.scroll-cue'),bar=hero.querySelector('.film-progress i');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mix=(a,b,t)=>a+(b-a)*t,clamp=(t,l=0,h=1)=>Math.min(h,Math.max(l,t));
  const smooth=t=>t*t*(3-2*t),radians=Math.PI/180;
  const stations=[0,.405,1],views=['3d','side','plan'];
  const read=(a,b)=>document.documentElement.lang==='en'?b:a;
  let W,H,ratio,x0,y0,X,Y,A,B,C,scale,top,span,cut;
  let p=0,chapter=-1,active=false,playing=false,ride=null,raf=0,end=false;
  function texture(w,h,paint){
    const layer=document.createElement('canvas');layer.width=w;layer.height=h;
    paint(layer.getContext('2d'),w,h);
    return layer;
  }
  function ramp(c,x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g
  }
  const full=texture(1792,924,(c,w,h)=>{
    for(let m=0;m<4;m++){
      c.save();c.translate(m*448,0);
      c.fillStyle='#303030';c.fillRect(0,0,444,h);
      c.fillStyle=ramp(c,0,0,442,200,'#ffffff','#d0d0d0','#f8f8f8','#8c8c8c');c.fillRect(1,1,441,h-2);
      c.fillStyle='#2d2d2d';c.fillRect(5,6,433,h-11);
      c.fillStyle=ramp(c,15,0,300,h,'#4c4c4c','#0b0b0b','#000000','#202020');c.fillRect(8,9,426,906);
      for(let j=0;j<22;j++)for(let k=0;k<6;k++){
        const x=8+k*71,y=9+j*41+(j>=11?4:0);
        c.fillStyle='rgba(0,0,0,'+(.06+.055*((j*19+k*13)%5))+')';
        c.fillRect(x,y,71,41);
        c.fillStyle='#ffffff91';c.fillRect(x,y,1.9,41);c.fillRect(x,y,71,1.4);
        c.fillStyle='#dfdfdf35';for(let n=1;n<6;n++)c.fillRect(x+n*11.83,y,1,41);
        c.fillStyle='#ffffff';c.fillRect(x-.5,y,3,2.5);
      }
      c.fillStyle='#dfdfdf';c.fillRect(8,460,426,2);
      c.restore()
    }
    c.fillStyle=ramp(c,0,0,w,h,'#ffffff30','#dedede0f','#76767606','#e8e8e822');c.fillRect(0,0,w,h);
    for(const [left,size] of [[850,315],[1190,46],[1390,80]]){
      c.fillStyle='#ffffff20';c.beginPath();c.moveTo(left,0);c.lineTo(left+size,0);c.lineTo(left+size-810,h);c.lineTo(left-810,h);c.fill()
    }
    c.fillStyle='#f5f5f5';c.fillRect(0,0,w,3);
  });
  // Mip levels avoid shimmer on the cell grid at shallow camera angles.
  const mip=(image,w,h)=>texture(w,h,c=>c.drawImage(image,0,0,w,h));
  const half=mip(full,896,462),small=mip(half,448,231),oblique=mip(half,896,231);
  // Hand-painted steel channel profiles, seen from the end and from the front.
  function leg(tall,side){
    return texture(180,tall?307:150,(c,w,h)=>{
      const rect=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b)};
      const bolt=(x,y,r)=>{
        c.fillStyle='#262626';c.beginPath();c.arc(x,y,r+1,0,Math.PI*2);c.fill();
        c.fillStyle='#f5f5f5';c.beginPath();
        for(let i=0;i<6;i++)c.lineTo(x+Math.cos(i*1.047)*r*.73,y+Math.sin(i*1.047)*r*.73);
        c.fill();rect(x-2,y-3,5,5,'#484848')
      };
      const metal=side?'#f4f4f4':'#9a9a9a',shade=side?'#858585':'#4f4f4f';
      rect(1,h-88,178,88,'#3f3f3f');rect(3,h-87,174,84,side?'#bdbdbd':'#767676');
      rect(4,h-87,171,4,'#f0f0f0');rect(4,h-9,172,6,'#32323280');
      for(let i=0;i<160;i++)rect(4+(i*13.6)%169,h-12-(i*3.86)%70,1+i%2,1+i%3,'#2c2c2c30');
      rect(28,h-100,124,12,'#212121');rect(29,h-99,122,5,metal);
      rect(65,1,50,h-100,'#222222');rect(68,3,44,h-104,shade);
      rect(72,4,34,h-105,metal);rect(75,4,4,h-105,'#fbfbfb');
      rect(83,4,19,h-106,shade);rect(87,5,14,h-108,'#525252');
      rect(60,0,60,Math.min(49,h-108),'#353535');rect(63,1,54,Math.min(45,h-112),shade);
      rect(63,1,9,Math.min(45,h-112),metal);rect(99,1,16,Math.min(45,h-112),metal);
      bolt(88,22,11);rect(36,h-107,14,8,'#323232');rect(130,h-107,14,8,'#323232');
    });
  }
  const legs=[[leg(false,false),leg(false,true)],[leg(true,false),leg(true,true)]];
  // Side columns and steel faces are painted in depth order from the far edge.
  const px=(x,y)=>x0+x*X+y*Y,py=(x,y,z)=>y0+x*A+y*B-z*C;
  function plane(x,y,z,dx,dy,dz,ex,ey,ez,fill){
    const xx=px(x,y),yy=py(x,y,z),a=dx*X+dy*Y,b=dx*A+dy*B-dz*C,c=ex*X+ey*Y,d=ex*A+ey*B-ez*C;
    ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx+a,yy+b);ctx.lineTo(xx+a+c,yy+b+d);ctx.lineTo(xx+c,yy+d);ctx.closePath();ctx.fillStyle=fill;ctx.fill()
  }
  function face(x,y,z,w,d,h,front,right,lid){
    if(front)plane(x,y,z,w,0,0,0,0,h,front);
    if(right)plane(x+w,y,z,0,d,0,0,0,h,right);
    if(lid)plane(x,y,z+h,w,0,0,0,d,0,lid)
  }
  function deck(){
    const a=3.72,b=4.45;
    const ground=ramp(ctx,0,H*.34,W*.7,H,'#858585','#c2c2c2','#8b8b8b','#484848');
    face(-a,-b,-3.6,2*a,2*b,3.6,'#1a1a1a','#2f2f2f',ground);
    for(let i=-3;i<=3;i++){
      plane(i,-b,0,0,2*b,0,.009,0,0,'#67676744');
      plane(-a,i,0,2*a,0,0,0,.012,0,'#54545430')
    }
    for(let i=-3.6;i<3.7;i+=.4)plane(i,-b,-.37,.34,0,0,0,0,-1.4,'#060606');
    for(let i=-4.3;i<4.33;i+=.4)plane(a,i,-.37,0,.35,0,0,0,-1.4,'#0f0f0f');
    face(-a,-b,-.29,2*a,2*b,.28,'#070707','#3f3f3f',null);
    face(-a,-b,-.19,2*a,2*b,.18,'#444444','#7f7f7f',null);
    face(-a,b-.11,0,2*a,.11,.13,'#595959','#484848','#ffffff');
    face(-a,-b,0,.11,2*b,.13,null,'#808080','#ededed');
    face(-a,-b,0,2*a,.11,.12,'#434343','#484848','#e8e8e8');
    face(a-.11,-b,0,.11,2*b,.12,'#323232','#5f5f5f','#f8f8f8');
  }
  function rack(y){
    for(const i of [1,0]){
      const v=y+(i?.5955:-.5955),h=i?.56:.31;
      for(let k=-2;k<=2;k++){
        const x=k*1.154,l=legs[i];
        if(px(x,v)<-scale*.35||px(x,v)>W+scale*.35)continue;
        plane(x-.15,v-.15,.158,.3,0,0,0,.30,0,'#bababa');
        plane(x-.09,v-.071,.161,.18,0,0,0,.142,0,'#424242');
        // Pre-baked L-section silhouettes include a 158 mm concrete plinth.
        const hh=l[0].height,base=hh-88;
        // Wrap each pair around its own corners, without flattening the post onto the block.
        ctx.save();
        ctx.setTransform(X/600,A/600,0,.158*C/88,px(x-.15,v-.15),py(x-.15,v-.15,.158));
        ctx.drawImage(l[0],0,base,180,88,0,0,180,88);
        ctx.setTransform(Y/600,B/600,0,.158*C/88,px(x+.15,v-.15),py(x+.15,v-.15,.158));
        ctx.drawImage(l[1],0,base,180,88,0,0,180,88);
        ctx.setTransform(X/600,A/600,0,(h-.158)*C/base,px(x-.15,v-.04),py(x-.15,v-.04,h));
        ctx.drawImage(l[0],0,0,180,base,0,0,180,base);
        ctx.setTransform(Y/600,B/600,0,(h-.158)*C/base,px(x+.04,v-.15),py(x+.04,v-.15,h));
        ctx.drawImage(l[1],0,0,180,base,0,0,180,base);
        ctx.restore()
      }
      face(-2.414,v-.041,h-.003,4.828,.082,.069,'#424242','#2d2d2d','#d0d0d0');
      face(-2.414,v-.042,h+.052,4.828,.085,.016,'#a9a9a9','#e5e5e5','#efefef');
      face(-2.414,v-.042,h-.005,4.828,.085,.009,'#828282','#fafafa',null);
      plane(2.414,v-.025,h+.01,0,.05,0,0,0,.038,'#222222')
    }
    const start=y-1.165, base=.305;
    face(-2.30,start,base-.049,4.60,0,.05,'#363636',null,null);
    plane(-2.30,start,base-.042,4.60,0,0,0,0,.033,'#949494');
    plane(-2.30,start,base-.013,4.60,0,0,0,0,.011,'#ececec');
    plane(2.30,start,base-.051,0,2.33,.495,0,0,.051,'#343434');
    plane(2.30,start,base-.045,0,2.33,.495,0,0,.042,'#b9b9b9');
    plane(2.30,start,base-.035,0,2.33,.495,0,0,.006,'#616161');
    const row=scale<114?small:C>scale*.9?oblique:scale<236?half:full;
    const xx=px(-2.30,y+1.165),yy=py(-2.30,y+1.165,.80);
    ctx.save();ctx.setTransform(4.60*X/row.width,4.60*A/row.width,-2.33*Y/row.height,(-2.33*B+.495*C)/row.height,xx,yy);
    ctx.drawImage(row,0,0);ctx.restore();
    for(let k=-2;k<=2;k++){
      for(const i of [1,0]){
        const v=y+(i?.5955:-.5955),h=i?.681:.428;
        const x=k*1.154;
        face(x-.038,v-.036,h,.076,.072,.018,'#222222','#454545','#dadada');
        plane(x-.012,v-.01,h+.019,.024,0,0,0,.022,0,'#3f3f3f')
      }
    }
  }
  function scene(q,entrance=0){
    const dive=smooth(clamp(q/stations[1])),rise=smooth(clamp((q-stations[1])/(1-stations[1])));
    const detail=dive*(1-rise),angle=(26-5*entrance+40*dive-47*rise+4*Math.sin(Math.PI*2*q))*radians;
    const pitch=(17+2.5*entrance-13.5*dive+58*rise)*radians;
    const c=Math.cos(angle),s=Math.sin(angle),u=Math.sin(pitch),v=Math.cos(pitch);
    const stacked=lensStacked,mid=stacked?.50:.603;
    const size=Math.min(W*(stacked?.136:.109),H*.150)*(1-.09*entrance);
    const close=Math.min(W*(stacked?.50:.35),H*.44);
    const overview=Math.min(W*(stacked?.131:.103),H*.096);
    scale=close*Math.pow(size/close,1-dive)*Math.pow(overview/close,rise);
    X=c*scale;Y=s*scale;A=s*u*scale;B=-c*u*scale;C=v*scale;
    const focusX=2.308*detail,focusY=-1.23*detail;
    x0=W*mid-X*focusX-Y*focusY;
    y0=H*((stacked?.65:.658)-.06*dive-.134*rise)+C*(.32*detail+.4*rise)-A*focusX-B*focusY;
    ctx.clearRect(0,0,W,H);
    deck();
    for(const y of [1.7,-1.7]){
      plane(-2.32,y-1.43,0,4.65,0,0,.13,1.94,0,'#080808a8');
      plane(-2.29,y-1.31,0,4.58,0,0,.08,1.89,0,'#00000054');
      for(const i of [1,-1])for(let k=-2;k<=2;k++){
        plane(k*1.154-.15,y+i*.5955-.16,0,.31,0,0,.11,-.28,0,'#00000080')
      }
    }
    rack(1.7);rack(-1.7);
    const index=q<.235?0:q<.67?1:2;
    const point=index===0?[.6,1.45,.50]:index===1?[2.31,-1.1045,.36]:[.58,1.7,.55];
    let x=px(...point)/ratio,y=py(...point)/ratio;
    x=clamp(x,87,W/ratio-87);
    mat.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';
    mat.classList.toggle('below',y-cut<(stacked?64:97));
    const opacity=clamp(Math.min(Math.abs(q-.235),Math.abs(q-.67))*16);
    mat.style.opacity=opacity;
    mat.style.visibility=opacity<.04?'hidden':'visible';
    mat.style.pointerEvents=opacity<.4?'none':'auto';
    bar.style.transform='scaleX('+(.04+.96*q)+')';
    if(index!==chapter || end!==(q>.995)){
      chapter=index;end=q>.995;copy();
      steps.forEach((b,i)=>b.setAttribute('aria-pressed',i===index?'true':'false'));
    }
  }
  function copy(){
    const title=playing?read('Jeda tur 3D','Pause 3D tour'):end?read('Ulangi tur 3D','Replay 3D tour'):read('Putar tur 3D','Play 3D tour');
    play.title=title;play.setAttribute('aria-label',title);play.classList.toggle('playing',playing);
    tag.textContent=[read('630 Wp per modul','630 Wp per module'),read('Dudukan 9°–14°','Mounting · 9°–14°'),read('PV layout · 5,04 kWp','PV layout · 5.04 kWp')][Math.max(chapter,0)];
    mat.setAttribute('aria-label',read('Lihat detail','View details')+' · '+tag.textContent);
    cue.querySelector('span').textContent=end?read('Lihat empat proyek','Explore four projects'):read('Gulir untuk menjelajah','Scroll to explore');
  }
  let intro=0;
  let lensStacked=false, goal=0, pendingGeometry=false,inside=true;
  const wake=()=>{if(!raf&&active&&inside)raf=requestAnimationFrame(tick)};
  function stop(){intro=0;ride=null;playing=false;copy()}
  function tick(now){
    raf=0;
    if(!active||!inside)return;

    if(intro){
      const time=clamp((now-intro)/1350);
      scene(p,(1-time)**3);
      if(time<1)wake();else intro=0;
      return;
    }
    if(ride){
      const t=clamp((now-ride.start)/ride.duration);
      p=goal=mix(ride.from,ride.to,playing?t:smooth(t));
      scrollTo({top:top+p*span,behavior:'instant'});
      if(t>=1)stop();
    }else{
      p=goal;
    }
    scene(p);
    if(ride||p!==goal)wake()
  }
  function move(){
    if(!active||ride)return;
    const next=clamp((scrollY-top)/span);
    if(next===goal)return;
    intro=0;
    goal=next;
    if(!inside)return;
    // The native scroll event is already frame-coalesced. Paint its current
    // camera pose directly, with no trailing loop or forced page movement.
    if(!raf){p=goal;scene(p)}
  }
  function visit(value,auto=false){
    intro=0;
    if(!active){p=goal=value;scene(p);return}
    if(playing&&auto){stop();return}
    if(auto&&end){p=goal=0;scrollTo({top,behavior:'instant'})}
    ride={start:performance.now(),from:p,to:value,duration:auto?Math.max(500,8100*(1-p)):clamp(1350*Math.abs(value-p),360,1250)};
    playing=auto;copy();wake()
  }
  function geometry(){
    pendingGeometry=false;
    const head=document.querySelector('header').offsetHeight;
    const extra=Math.max(0,walk.offsetHeight+head-innerHeight);
    top=hero.getBoundingClientRect().top+scrollY-head+extra;
    span=Math.max(1,hero.offsetHeight-walk.offsetHeight);
    cut=Math.max(0,extra-lens.parentElement.offsetTop);
    const w=lens.clientWidth,h=lens.clientHeight;
    lensStacked=lens.parentElement.offsetLeft===0;
    ratio=Math.min(devicePixelRatio,2,Math.sqrt(990000/(w*h)));
    W=Math.round(w*ratio);H=Math.round(h*ratio);
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
    walk.style.setProperty('--lift',extra+'px');
    if(active&&!ride)p=goal=clamp((scrollY-top)/span);
    scene(p,intro?Math.pow(1-clamp((performance.now()-intro)/1350),3):0);
  }
  function configure(){
    const orig=hero.offsetHeight,after=hero.getBoundingClientRect().bottom<innerHeight*.25;
    active=!reduced.matches&&!navigator.connection?.saveData;
    hero.classList.toggle('motion',active);
    if(after)scrollBy({top:hero.offsetHeight-orig,behavior:'instant'});
    stop();geometry()
  }
  function resize(){if(!pendingGeometry){pendingGeometry=true;requestAnimationFrame(geometry)}}
  steps.forEach((button,i)=>button.onclick=()=>visit(stations[i]));
  cue.onclick=()=>{if(end)document.querySelector('#projects').scrollIntoView();else visit(p<.32?stations[1]:1)};
  play.onclick=()=>visit(1,true);
  mat.onclick=()=>{stop();openProject(projects.find(project=>project.id==='rack'),views[chapter])};
  for(const ev of ['wheel','touchstart','pointerdown','keydown']){
    window.addEventListener(ev,e=>{
      if(!ride||(e.type!=='wheel'&&e.target.closest?.('.play')&&e.key!=='Escape'))return;
      if(ev==='keydown'&&!['Escape','ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))return;
      stop();move();
    },{passive:true});
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  document.addEventListener('portfolio-language',copy);
  window.addEventListener('scroll',move,{passive:true});
  window.addEventListener('resize',resize);
  reduced.addEventListener('change',configure);
  configure();
  if(active&&scrollY<1&&!location.hash&&!document.hidden){
    intro=performance.now();scene(0,1);wake()
  }
  const observer=new ResizeObserver(resize);observer.observe(walk);observer.observe(lens);
  new IntersectionObserver(([entry])=>{
    inside=entry.isIntersecting;
    if(inside){move();if(goal!==p){p=goal;scene(p)}}
    else stop();
  }).observe(hero);
})();
/*
MIT License

Copyright (c) 2026 MotionSites

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
