'use strict';
const $ = (s,root=document)=>root.querySelector(s);
const $$ = (s,root=document)=>[...root.querySelectorAll(s)];
const svg = name=>'<svg class="icon" aria-hidden="true"><use href="#'+name+'"/></svg>';
let lang='id', mode='3d', active=null, currentView=null, zoom=1;
const t=pair=>pair[lang==='en'?1:0];
const cap=p=>(lang==='en'?p.power:p.power.replace('.',','))+' kWp';
const labels={
 '3d':['Visual 3D','3D view'],plan:['Tata letak PV','PV layout'],side:['Tampak samping','Side view'],
 inverter:['Inverter','Inverter'],sld:['Diagram satu garis','Single-line diagram']
};
const projects=[
 {id:'roof',power:'21.35',name:['PLTS Atap Spandek','Metal Roof PV System'],first:'plan',
 blurb:['Desain awal 35 modul pada dua sisi atap, dengan sistem dudukan L-feet.','Preliminary design for 35 modules across two roof slopes using L-foot mounts.'],
 summary:['Saya menyusun desain awal untuk atap spandek berukuran 30 × 16 m. Rancangan ini menempatkan 35 modul JA Solar 610 Wp pada dua sisi atap, dengan kapasitas maksimum 21,35 kWp.','I prepared a preliminary layout for a 30 × 16 m metal roof. The design places 35 JA Solar 610 Wp modules across two slopes for a maximum array capacity of 21.35 kWp.'],
 views:{
 '3d':['Ilustrasi 3D susunan modul di kedua sisi bubungan. Bentuk bangunan dan fasad hanya untuk konteks.','3D illustration of the array on both sides of the ridge. The building and façade are shown for context.'],
 plan:['Denah menunjukkan posisi modul terhadap bubungan, jarak antarbidang modul, serta batas tepi atap.','The plan shows module placement relative to the ridge, spacing between module groups and roof edge clearances.'],
 sld:['Saya membagi 35 modul menjadi dua string berisi 18 dan 17 modul. Diagram menelusuri sambungan dari kotak distribusi DC ke inverter, panel AC, dan beban.','I split the 35 modules into strings of 18 and 17. The diagram traces the circuit from DC distribution through the inverter and AC distribution board to the load.'],
 inverter:['Tampak depan memperlihatkan jalur kabel antara inverter, kotak penggabung DC dan AC, panel distribusi utama, serta panel yang sudah ada.','This elevation shows the cable raceway linking the inverter, DC and AC combiners, main distribution board and existing panel.']
 }},
 {id:'hybrid',power:'7.56',name:['PLTS Hybrid dengan Baterai','Hybrid PV & Battery Storage'],first:'inverter',
 blurb:['Penataan inverter 6 kW, baterai 10 kWh, dan perangkat proteksi untuk dua string modul.','Equipment layout for a 6 kW inverter, 10 kWh battery and protection devices serving two PV strings.'],
 summary:['Saya menggambar dua string, masing-masing berisi enam modul Trina Solar 630 Wp. Gambar kerja menghubungkan denah modul dengan posisi inverter 6 kW, baterai 10 kWh, dan perangkat proteksi.','I drafted two strings of six Trina Solar 630 Wp modules each. The drawings link the array layout to a 6 kW inverter, 10 kWh battery and protection devices.'],
 views:{
 '3d':['Ilustrasi 3D area inverter. Penempatan baterai, pengaman, dan jalur kabel mengacu pada tampak depan peralatan.','3D illustration of the inverter area, with battery, protection and raceway positions based on the equipment elevation.'],
 inverter:['Saya menempatkan pengaman DC dan AC di samping inverter. Jalur kabel horizontal memisahkan area inverter dari baterai dan pemutus sirkuitnya.','I placed DC and AC protection beside the inverter. The horizontal raceway separates the inverter area from the battery and its circuit breaker.'],
 plan:['Dua kelompok modul berorientasi lanskap mengapit jalur kabel DC. Potongan samping menunjukkan pertemuan kedua bidang dan detail penjepit.','Two groups of landscape modules flank the DC cable raceway. The section shows where the two planes meet and details the clamps.'],
 sld:['Diagram memperlihatkan dua masukan DC, sambungan baterai, dan jalur AC terpisah menuju jaringan serta beban.','The diagram shows two DC inputs, the battery connection and separate AC paths to the grid and the load.']
 }},
 {id:'rack',power:'5.04',name:['Struktur Dudukan PLTS','Tilted PV Mounting System'],first:'side',
 blurb:['Detail dudukan untuk delapan modul dengan kemiringan 9°–14° dan jalur kabel DC.','Mounting details for eight modules at a 9°–14° tilt, including DC cable routing.'],
 summary:['Saya menyusun delapan modul Trina Solar 630 Wp dalam dua baris. Tampak samping memperjelas posisi tumpuan dan penjepit yang sulit dibaca dari denah saja.','I arranged eight Trina Solar 630 Wp modules in two rows. The side elevation clarifies the support and clamp positions that are difficult to read from the plan alone.'],
 views:{
 '3d':['Ilustrasi 3D dua baris modul dengan dudukan miring. Permukaan atap dan sekelilingnya merupakan ilustrasi.','3D illustration of two rows of modules on tilted supports. The roof surface and surroundings are illustrative.'],
 side:['Potongan ini menunjukkan sudut 9°–14°, jarak antartumpuan 1.191 mm, dan detail sambungan rel ke dudukan.','The section shows a 9°–14° tilt, 1,191 mm support spacing and a detail of the rail-to-support connection.'],
 plan:['Setiap baris memuat empat modul dalam orientasi potret. Denah juga menunjukkan jarak antarmodul dan lintasan kabel DC.','Each row contains four portrait modules. The plan also shows the gaps between modules and the DC cable route.'],
 inverter:['Tampak depan menunjukkan posisi inverter, pemutus baterai, kotak AC, kotak sekring, dan baterai di bawah jalur kabel.','The elevation locates the inverter, battery breaker, AC box, fuse box and the battery below the raceway.'],
 sld:['Diagram satu garis menghubungkan delapan modul dengan inverter 10 kW dan baterai litium 16 kWh.','The single-line diagram connects the eight modules to a 10 kW inverter and a 16 kWh lithium battery.']
 }}
];
const residential = {
  id:'dual', power:'5.53', first:'plan',
  name:['PLTS Hybrid & Off-Grid','Hybrid & Off-Grid PV'],
  stage:['Gambar untuk ditinjau','Drawings for review'],
  blurb:[
    'Saya membagi 11 modul di sekeliling void kaca untuk dua inverter yang melayani beban cadangan di lantai berbeda.',
    'I laid out 11 modules around a skylight for two inverters, each serving backup loads on a different floor.'
  ],
  summary:[
    'Tujuh modul terhubung ke inverter hybrid untuk beban cadangan lantai 2. Empat modul lainnya melayani sistem off-grid di lantai 3. Kedua inverter berdaya 3,6 kW.',
    'Seven modules feed the hybrid inverter for backup loads on level 2. The other four serve the off-grid system on level 3. Both inverters are rated at 3.6 kW.'
  ],
  views:{
    plan:[
      'Hijau menandai tujuh modul hybrid. Merah menandai empat modul off-grid, termasuk O04 di bawah void kaca. Arah utara ke kanan.',
      'Green marks the seven hybrid modules. Red marks the four off-grid modules, including O04 below the skylight on the plan. North points right.'
    ],
    inverter:[
      'Tampak depan menunjukkan inverter off-grid di kiri dan hybrid di kanan. Jalur kabel horizontal berada di atas baterai dan panel proteksi.',
      'The elevation shows the off-grid inverter on the left and the hybrid inverter on the right. The horizontal cable raceway runs above the batteries and protection panels.'
    ],
    sld:[
      'Setiap sistem memiliki baterai 5 kWh dengan kabel 25 mm². Fuse DC off-Grid menggunakan dua kutub.',
      'Each system has a 5 kWh battery with 25 mm² cables. The off-grid circuit has a two-pole DC fuse.'
    ]
  }
};
function renderDrawings(){
  const p=residential;
  const entry=$('#residential');
  const views=Object.keys(p.views).map(key=>{
    const label=t(labels[key]);
    return '<button class="sheet" data-sheet="'+key+'" aria-haspopup="dialog" aria-label="'+label+' · '+t(p.name)+'">'+
      '<img loading="lazy" src="'+path(p,key)+'" alt="">'+
      '<span>'+label+svg('zoom')+'</span></button>';
  }).join('');
  entry.innerHTML='<div class="sheet-intro"><div class="sheet-kicker">'+cap(p)+' · '+t(['Gambar teknik','Technical drawings'])+'</div>'+
    '<h3 id="dual-title">'+t(p.name)+'</h3><p>'+t(p.blurb)+'</p>'+
    '<button class="text-link" data-sheet="plan" aria-haspopup="dialog" aria-label="'+t(['Lihat detail','View details'])+' · '+t(p.name)+'">'+t(['Lihat detail','View details'])+svg('plus')+'</button></div>'+
    '<div class="sheets">'+views+'</div>';
  $$('[data-sheet]',entry).forEach(btn=>btn.onclick=()=>openProject(p,btn.dataset.sheet));
}
function path(p,k){return (k==='3d'?p.id:p.id+'-'+k)+'.webp'}
const dialog=$('#detail'),pan=$('.pan'),drawing=$('#drawing');
function renderCards(){
  const grid=$('#cards');
  grid.classList.toggle('cad',mode==='cad');
  grid.innerHTML=projects.map((p,i)=>{
    const k=mode==='cad'?p.first:'3d';
    return '<article class="project"><div class="cover"><img src="'+path(p,k)+'" alt="'+t(labels[k])+' · '+t(p.name)+'" width="1260" height="840"><span class="capacity">'+cap(p)+'</span></div><h3>'+t(p.name)+'</h3><p>'+t(p.blurb)+'</p><button class="view-link" aria-haspopup="dialog" aria-label="'+t(['Lihat detail','View details'])+' · '+t(p.name)+'" data-index="'+i+'">'+t(['Lihat detail','View details'])+svg('plus')+'</button></article>'
  }).join('');
  $$('.view-link',grid).forEach(b=>b.addEventListener('click',()=>{
    const p=projects[+b.dataset.index];
    openProject(p,mode==='3d'?'3d':p.first);
  }));
}
$$('[data-mode]').forEach(btn=>btn.addEventListener('click',()=>{
  mode=btn.dataset.mode;
  $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b===btn));
  renderCards();
}));
function setZoom(v,x=.5,y=.5,center=false){
  const left=(pan.scrollLeft+pan.clientWidth*x)/Math.max(1,drawing.clientWidth);
  const top=(pan.scrollTop+pan.clientHeight*y)/Math.max(1,drawing.clientHeight);
  zoom=Math.min(5,Math.max(1,v));
  drawing.style.width=zoom*100+'%';
  drawing.style.height=zoom*100+'%';
  pan.scrollLeft=left*drawing.clientWidth-pan.clientWidth*(center ? .5 : x);
  pan.scrollTop=top*drawing.clientHeight-pan.clientHeight*(center ? .5 : y);
  pan.classList.toggle('zoomed',zoom>1);
  $('[data-zoom="in"]').disabled=zoom===5;
  $('[data-zoom="out"]').disabled=zoom===1;
  $('[data-zoom="reset"]').disabled=zoom===1;
}
function showView(k){
  currentView=k;
  $$('.views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===k));
  pan.classList.toggle('cad',k!=='3d');
  drawing.src=path(active,k);
  drawing.alt=t(labels[k])+' · '+t(active.name);
  $('.caption').textContent=t(active.views[k]);
  setZoom(1);
}
function openProject(p,k){
  closeTip();active=p;
  $('.detail-kicker').textContent=cap(p)+'  ·  '+(p.stage?t(p.stage):p.id==='roof'?t(['Desain awal','Preliminary design']):t(['Gambar kerja','Technical drawings']));
  $('#detail-name').textContent=t(p.name);
  $('.summary').textContent=t(p.summary);
  $('.views').innerHTML=Object.keys(p.views).map(v=>'<button data-view="'+v+'">'+(v==='3d'?svg('cube'):'')+t(labels[v])+'</button>').join('');
  $$('.views button').forEach(b=>b.onclick=()=>showView(b.dataset.view));
  if(!dialog.open)dialog.showModal();
  showView(k);
  $('.detail-scroll').scrollTop=0;
}
$('.close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.addEventListener('close',()=>{active=null;drawing.removeAttribute('src')});
$$('[data-zoom]').forEach(b=>b.onclick=()=>{
  setZoom(b.dataset.zoom==='reset'?1:zoom+(b.dataset.zoom==='in'?1:-1));
  if(b.disabled) $('.views [aria-pressed="true"]').focus({preventScroll:true});
});
let drag=null;
pan.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'||zoom===1)return;
  drag={x:e.clientX,y:e.clientY,l:pan.scrollLeft,t:pan.scrollTop};
  pan.setPointerCapture(e.pointerId);pan.classList.add('dragging');
});
pan.addEventListener('pointermove',e=>{
  if(drag){pan.scrollLeft=drag.l+drag.x-e.clientX;pan.scrollTop=drag.t+drag.y-e.clientY}
});
pan.addEventListener('lostpointercapture',()=>{drag=null;pan.classList.remove('dragging')});
drawing.onclick=e=>{
  if(zoom===1){const r=pan.getBoundingClientRect();setZoom(2,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,true)}
};
dialog.onkeydown=e=>{
  if(e.key==='+'||e.key==='=')setZoom(zoom+1);
  if(e.key==='-')setZoom(zoom-1);
  if(e.key==='0')setZoom(1);
  if(['ArrowRight','ArrowLeft'].includes(e.key)&&zoom===1){
    e.preventDefault();const a=Object.keys(active.views);
    showView(a[(a.indexOf(currentView)+(e.key==='ArrowRight'?1:-1)+a.length)%a.length]);
    if(e.target.closest('.views'))$('.views button[aria-pressed="true"]').focus();
  }
};
const tip=$('#popover');
let selectedSpot;
function closeTip(){
  tip.hidden=true;selectedSpot=null;
  $$('.spot').forEach(x=>x.setAttribute('aria-expanded','false'));
}
function placeTip(){
  if(!selectedSpot)return;
  const half=tip.offsetWidth/2+10;
  tip.style.left=Math.max(half,Math.min(selectedSpot.offsetLeft,$('.stage').offsetWidth-half))+'px';
  tip.style.top=selectedSpot.offsetTop-32+'px';
}
$$('.spot').forEach(b=>b.addEventListener('click',()=>{
  if(b===selectedSpot){closeTip();return}
  closeTip();selectedSpot=b;b.setAttribute('aria-expanded','true');
  const isPanel=b.dataset.part==='module';
  const info=isPanel?['Denah menunjukkan posisi 35 modul pada dua sisi atap.','See how 35 modules are arranged on two roof slopes.']:['Tampak samping menunjukkan sudut panel dan posisi tumpuan.','See the module tilt and support locations in the side view.'];
  tip.innerHTML='<strong>'+b.getAttribute('aria-label')+'</strong><p>'+t(info)+'</p><button>'+t(['Lihat gambar teknik','View drawing'])+'</button>';
  $('button',tip).onclick=()=>{b.focus({preventScroll:true});openProject(projects[isPanel?0:2],isPanel?'plan':'side')};
  tip.hidden=false;placeTip();
  b.after(tip);
}));
window.addEventListener('resize',placeTip);
const menu=$('.menu'),nav=$('nav');
function toggleMenu(v){
  nav.classList.toggle('open',v);menu.setAttribute('aria-expanded',v);
  $('use',menu).setAttribute('href',v?'#close':'#hamb');
}
menu.onclick=()=>toggleMenu(!nav.classList.contains('open'));
document.addEventListener('click',e=>{
  if(!e.target.closest('.spot,#popover'))closeTip();
  if(!e.target.closest('.menu'))toggleMenu(false)
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(selectedSpot){selectedSpot.focus({preventScroll:true});closeTip()}
    if(nav.classList.contains('open')){toggleMenu(false);menu.focus()}
  }
});
function navUpdate(){
  let id='home';
  $$('main>section').forEach(s=>{if(s.getBoundingClientRect().top<innerHeight*.3)id=s.id});
  if(window.scrollY+innerHeight>=document.documentElement.scrollHeight-2)id='contact';
  $$('nav a').forEach(a=>{
    const selected=a.hash==='#'+id;
    a.classList.toggle('current',selected);
    if(selected)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
  })
}
window.addEventListener('scroll',navUpdate,{passive:true});
window.addEventListener('resize',navUpdate);
const items=$$('[data-en],[data-label],[data-alt]').map(el=>{
  const key=el.hasAttribute('data-label')?'aria-label':el.hasAttribute('data-alt')?'alt':null;
  return {el,key,id:key?el.getAttribute(key):el.textContent,en:el.dataset.en||el.dataset.label||el.dataset.alt}
});
function language(l){
  closeTip();lang=l==='en'?'en':'id';document.documentElement.lang=lang;
  items.forEach(i=>{if(i.key)i.el.setAttribute(i.key,i[lang]);else i.el.textContent=i[lang]});
  $$('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===lang));
  $$('[data-cv]').forEach(a=>a.href='CV-Husen-'+lang.toUpperCase()+'.pdf');
  const book=$('[data-book]');if(book)book.href=t(['Portofolio-Husen-ID.pdf','Portfolio-Husen-EN.pdf']);
  renderCards();renderDrawings();navUpdate();
}
$$('[data-lang]').forEach(b=>b.addEventListener('click',()=>{
  language(b.dataset.lang);
  try{const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url.href)}catch{}
}));
language(new URLSearchParams(location.search).get('lang'));
let noticeTimer;
$('.copy').onclick=async()=>{
  const email=$('.email').textContent.trim();
  const show=ok=>{
    $('#notice').textContent=t(ok?['Email disalin','Email copied']:['Pilih dan salin email di atas','Select and copy the address above']);
    $('.copy use').setAttribute('href',ok?'#check':'#copy');
    clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{$('#notice').textContent='';$('.copy use').setAttribute('href','#copy')},2500)
  };
  try{await navigator.clipboard.writeText(email);show(true)}catch{
    const range=document.createRange();range.selectNodeContents($('.email'));
    const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
    let ok=false;try{ok=document.execCommand('copy')}catch{}
    if(ok)selection.removeAllRanges();show(ok)
  }
};
