/* Camera path for the eight-module PV model.
   Scroll timing and bitmap cache adapted from Gym Flythrough by MotionSites.
   The sequence uses length-prefixed WebP frames so browsers need no video seek,
   codec plugin or third-party network request. */
(() => {
  const hero = document.querySelector('#home'), walk = hero.querySelector('.walk');
  const lens = hero.querySelector('.lens'), poster = lens.querySelector('img');
  const canvas = lens.querySelector('canvas'), ctx = canvas.getContext('2d');
  const pin = hero.querySelector('.callout'), tag = pin.querySelector('.tag');
  const play = hero.querySelector('.play'), cue = hero.querySelector('.scroll-cue');
  const steps = [...hero.querySelectorAll('[data-stop]')], bar = hero.querySelector('.film-progress i');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stills = ['pv-start.webp','pv-mount.webp','pv-layout.webp'];
  const views = ['3d','side','plan'];
  const coordinates = [[[0,0.6165,0.5880],[3,0.6167,0.5855],[6,0.6170,0.5820],[9,0.6166,0.5768],[12,0.6150,0.5692],[15,0.6117,0.5584],[18,0.6057,0.5431],[21,0.5964,0.5231],[24,0.5841,0.4996],[27,0.5700,0.4745],[30,0.5558,0.4492],[33,0.5400,0.4195],[36,0.5227,0.3852],[39,0.5052,0.3479],[42,0.4899,0.3090]],[[33,0.6426,0.7162],[36,0.6287,0.6983],[39,0.6112,0.6773],[42,0.5903,0.6530],[45,0.5671,0.6259],[48,0.5455,0.5989],[51,0.5318,0.5783],[54,0.5320,0.5667],[57,0.5485,0.5674],[60,0.5640,0.5771],[63,0.5603,0.5886],[66,0.5414,0.5967],[69,0.5203,0.6220],[72,0.5018,0.6533],[75,0.4868,0.6874],[78,0.4749,0.7215],[81,0.4657,0.7542],[84,0.4585,0.7849],[87,0.4530,0.8134]],[[107,0.7840,0.3136],[110,0.7454,0.3334],[113,0.7132,0.3550],[116,0.6880,0.3753],[119,0.6698,0.3915],[122,0.6578,0.4015],[125,0.6488,0.4055],[128,0.6422,0.4045],[131,0.6375,0.4000],[134,0.6341,0.3938],[137,0.6317,0.3885],[140,0.6304,0.3814],[143,0.6295,0.3672],[146,0.6275,0.3495],[149,0.6245,0.3347],[152,0.6222,0.3271]]];
  const clamp = (n,a=0,b=1) => Math.max(a,Math.min(n,b));
  const lin = (x,a,b) => clamp((x-a)/(b-a));
  const mix = (a,b,k) => a+(b-a)*k;
  const ease = x => x*x*(3-2*x);
  const track = [[0,15],[.18,38],[.30,50],[.405,58],[.50,66],[.67,97],[.85,134],[.955,151],[1,152]];
  const stops = [0,.405,1];
  const lowMemory = matchMedia('(max-width: 820px)').matches || navigator.deviceMemory <= 4;
  const limit = lowMemory ? 14 : 24;
  if (lowMemory) {canvas.width=864;canvas.height=576}
  const bitmaps = new Map(), pending = new Set(), frames = [];
  let frame = 0, previousKey = '', direction = 1, chapter = -1;
  let active = false, broken = false, inView = false, playing = false;
  let target=0, p=0, y0=0, span=0, raf=0, last=0, ride=null, intro=null;
  let startLoading=false, pathLoading=false, detailLoading=false, still=0;
  let left=0, top=0, width=0, height=0, cut=0;
  const read = (id,en) => document.documentElement.lang==='en' ? en : id;
  function copy() {
    const title = playing ? read('Jeda tur 3D','Pause 3D tour') :
      p>.995 ? read('Ulangi tur 3D','Replay 3D tour') : read('Putar tur 3D','Play 3D tour');
    play.title=title;play.setAttribute('aria-label',title);play.classList.toggle('playing',playing);
    const names = [read('630 Wp per modul','630 Wp per module'),read('Dudukan 9°–14°','Mounting · 9°–14°'),read('PV layout · 5,04 kWp','PV layout · 5.04 kWp')];
    const name=names[Math.max(0,chapter)];
    tag.textContent=name;
    pin.setAttribute('aria-label',read('Lihat detail','View details')+' · '+name);
    const end=p>.97;
    cue.querySelector('span').textContent=end?read('Lihat empat proyek','Explore four projects'):read('Gulir untuk menjelajah','Scroll to explore');
  }
  document.addEventListener('portfolio-language',copy);
  function label(x) {
    const index=x<38 ? 0 : x<98 ? 1 : 2;
    if (index!==chapter) {
      chapter=index;copy();
      steps.forEach((b,i)=>b.setAttribute('aria-pressed',i===index?'true':'false'));
    }
    const opacity = [1-lin(x,29,38),lin(x,38,48)*(1-lin(x,70,84)),lin(x,111,131)][index];
    const points=coordinates[index];
    const k=clamp(Math.floor((x-points[0][0])/3),0,points.length-2);
    const a=points[k],b=points[k+1],f=lin(x,a[0],b[0]);
    const dx=left+mix(a[1],b[1],f)*width, dy=top+mix(a[2],b[2],f)*height;
    pin.classList.toggle('below',dy-cut<78);
    pin.style.left=dx.toFixed(1)+'px';pin.style.top=dy.toFixed(1)+'px';
    pin.style.setProperty('--available',Math.max(8,dy-cut-65)+'px');
    pin.style.opacity=opacity;
    pin.style.visibility=opacity<.05?'hidden':'visible';
    pin.style.pointerEvents=opacity<.4?'none':'auto';
  }
  function sample(t){
    for(let i=1;i<track.length;i++){
      const [a,x]=track[i-1], [b,y]=track[i];
      if(t<=b)return mix(x,y,lin(t,a,b));
    }
    return 152;
  }
  function wake(){
    if(!raf && inView && active)raf=requestAnimationFrame(tick);
  }
  function want(i){
    if(!frames[i] || bitmaps.has(i) || pending.has(i) || pending.size>=4)return;
    pending.add(i);
    const options=lowMemory?{resizeWidth:864,resizeHeight:576,resizeQuality:'low'}:{};
    createImageBitmap(frames[i],options).then(b=>{
      pending.delete(i);
      if(!inView||!active){b.close();return}
      bitmaps.set(i,b);
      if(bitmaps.size>limit){
        let far=-1,fd=-1;
        for(const k of bitmaps.keys()){
          const dist=Math.abs(frame-k);
          if(dist>fd){fd=dist;far=k}
        }
        bitmaps.get(far).close();bitmaps.delete(far);
      }
      wake();
    }).catch(()=>{pending.delete(i);frames[i]=null;});
  }
  const seek=(i,sign)=>{while(i>0 && i<=152 && !frames[i])i+=sign;return i};
  function draw(x){
    direction=x===frame?direction:x>frame?1:-1;frame=x;
    let i=seek(Math.floor(x),-1),j=seek(Math.ceil(x),1);
    if(j>152)j=i;
    want(i);want(j);
    for(let k=1;k<=(Math.abs(p-target)>.04?0:4);k++)want(seek((direction>0?j:i)+direction*k,direction));
    if(Math.abs(p-target)<.03)want(seek((direction>0?i:j)-direction,-direction));
    const a=i===0?poster:bitmaps.get(i), b=bitmaps.get(j);
    if(!(a||b)){
      // A fast swipe may overtake a decode. Show the nearest completed frame.
      let id=-1,d=Infinity;
      for(const n of bitmaps.keys()){
        const gap=Math.abs(x-n);
        if(gap<d){id=n;d=gap}
      }
      if(id!==-1&&previousKey!=='held'+id){
        ctx.globalAlpha=1;ctx.drawImage(bitmaps.get(id),0,0,canvas.width,canvas.height);
        previousKey='held'+id;label(id);
      }
      return;
    }
    if(i===0 && !poster.naturalWidth)return;
    const f=i===j?0:lin(frame,i,j);
    const key=[i,j,!!a,!!b,f.toFixed(2)].join('/');
    if(key===previousKey)return;
    previousKey=key;
    if(i===0&&x<.01){ctx.clearRect(0,0,canvas.width,canvas.height);label(0);return}
    ctx.globalAlpha=1;ctx.drawImage(a||b,0,0,canvas.width,canvas.height);
    if(b&&a&&f>.01){ctx.globalAlpha=f;ctx.drawImage(b,0,0,canvas.width,canvas.height)}
    label(a?(b?x:i):j);
  }
  async function pack(file){
    const res=await fetch(file);
    if(!res.ok)throw new Error('Animation data unavailable');
    const data=await res.arrayBuffer(), v=new DataView(data);
    for(let offset=0;offset<data.byteLength;){
      const n=v.getUint16(offset,true),len=v.getUint32(offset+2,true);
      offset+=6;
      if(n>152||n===0||len<12||offset+len>data.byteLength)throw new Error('Invalid sequence');
      frames[n]=new Blob([new Uint8Array(data,offset,len)],{type:'image/webp'});
      offset+=len;
    }
    previousKey='';wake();
  }
  function loadPath(){
    if(!pathLoading && active && inView){
      pathLoading=true;
      pack('pv-path.bin').then(()=>{if(target>0||ride)loadDetail()}).catch(fallback);
    }
  }
  function loadDetail(){
    if(detailLoading||!active||!frames[152]||!inView)return;
    detailLoading=true;
    pack('pv-motion.bin').catch(()=>{detailLoading=false;});
  }
  function loadIntro(){
    if(startLoading||!active||!inView)return;
    startLoading=true;
    pack('pv-intro.bin').then(()=>{
      if(active && !ride && inView && target===0 && frame===0)intro=performance.now();
      loadPath();wake();
    }).catch(fallback);
  }
  function stop(){
    ride=null;playing=false;copy();
  }
  function visit(value,auto=false){
    if(!active){
      still=stops.indexOf(value);still=Math.max(0,still);
      poster.src=stills[still];p=value;label([0,58,152][still]);copy();return;
    }
    if(playing&&auto){stop();return}
    intro=null;
    if(auto&&p>.99){p=target=0;scrollTo({top:y0,behavior:'instant'});cue.classList.remove('end')}
    ride={start:performance.now(),from:p,to:value,duration:auto?Math.max(650,9100*(1-p)):clamp(1800*Math.abs(value-p),490,1650)};
    playing=auto;copy();loadPath();loadDetail();wake();
  }
  function tick(now){
    raf=0;
    if(!inView||!active)return;
    const dt=clamp((now-last)/1000,0,.115);last=now;
    if(ride){
      const elapsed=clamp((now-ride.start)/ride.duration);
      if(!frames[152]){
        ride.start=now;
      }else{
        const q=playing?elapsed:ease(elapsed);
        p=target=mix(ride.from,ride.to,q);
        scrollTo({top:y0+p*span,behavior:'instant'});
        if(elapsed>=1)stop();
      }
    }else{
      p+=(target-p)*(1-Math.exp(-dt*9));
      if(Math.abs(target-p)<.00025)p=target;
    }
    let x=sample(p);
    if(intro!==null){
      const f=clamp((now-intro)/1700);
      x=15*ease(f);
      if(f===1)intro=null;
    }
    if(!frames[152])x=Math.min(15,x);
    if(!frames[1]&&x<=15)x=0;
    draw(x);
    bar.style.transform='scaleX('+(0.04+.96*p)+')';
    if((p>.97)!==cue.classList.contains('end')){cue.classList.toggle('end',p>.97);copy()}
    if(ride||intro!==null||p!==target)wake();
  }
  function move(){
    if(!active||ride)return;
    const raw=(scrollY-y0)/span;
    target=clamp(raw);
    if(target>.001)intro=null;
    if(raw>.002 && raw<1.02 && inView){loadPath();loadDetail()}
    wake();
  }
  function geometry(){
    const extra=Math.max(0,walk.offsetHeight+document.querySelector('header').offsetHeight-innerHeight);
    walk.style.setProperty('--lift',extra+'px');
    y0=hero.getBoundingClientRect().top+scrollY-document.querySelector('header').offsetHeight+extra;
    span=Math.max(1,hero.offsetHeight-walk.offsetHeight);
    cut=Math.max(0,extra-lens.parentElement.offsetTop);
    const w=lens.clientWidth,h=lens.clientHeight;
    width=Math.max(w,h*1.5);height=width/1.5;
    left=(w-width)/2+lens.offsetLeft;top=(h-height)/2+lens.offsetTop;
    label(active?frame:[0,58,152][still]);move();
  }
  function configure(){
    const wasActive=active;
    active=!!(ctx && 'createImageBitmap' in window && !reduced.matches && !navigator.connection?.saveData && !broken);
    const after=hero.getBoundingClientRect().bottom<innerHeight*.25;
    const orig=hero.offsetHeight;
    hero.classList.toggle('motion',active);
    if(wasActive!==active && after)scrollBy({top:hero.offsetHeight-orig,behavior:'instant'});
    stop();intro=null;canvas.hidden=!active;
    if(!active){still=Math.max(0,chapter);poster.src=stills[still]}
    else poster.src=stills[0];
    geometry();
    if(active&&inView){loadIntro();wake()}
  }
  function fallback(){broken=true;configure()}
  steps.forEach((button,i)=>button.onclick=()=>visit(stops[i]));
  cue.onclick=()=>{if(p>.97)document.querySelector('#projects').scrollIntoView();else visit(p<.32?.405:1)};
  play.onclick=()=>visit(1,true);
  pin.onclick=()=>{stop();openProject(projects.find(project=>project.id==='rack'),views[chapter])};
  for(const ev of ['wheel','touchstart','pointerdown','keydown']){
    window.addEventListener(ev,e=>{
      if(!ride||(['pointerdown','touchstart','keydown'].includes(e.type)&&e.target.closest?.('.play')&&e.key!=='Escape'))return;
      if(ev==='keydown'&&!['Escape','ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))return;
      stop();move();
    },{passive:true});
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  window.addEventListener('scroll',move,{passive:true});
  window.addEventListener('resize',geometry);
  reduced.addEventListener('change',configure);
  poster.addEventListener('load',wake);
  configure();
  const resize=new ResizeObserver(geometry);resize.observe(walk);resize.observe(lens);
  new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting;
    if(inView){move();loadIntro();wake()}
    else{
      stop();intro=null;previousKey='';
      bitmaps.forEach(b=>b.close());bitmaps.clear();
    }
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
