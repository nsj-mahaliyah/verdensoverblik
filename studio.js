window.createStudio=({D,esc,img,monitor,rejse,sal})=>{
  const $=s=>document.querySelector(s);
  const modes=voModes,EFFECTS=voLens('Konsekvenser'),VERSE=voLens('Perspektiv'),SOLVE=voLens('Løsning'),SOURCES=voLens('Kilder'),HALL=voLens('Salen');
  const look=['','lens1','lens2','lens3','lens4','lens5','effects','lens6','solve','lens7','lens8'];   // klassenavne i stilarkene
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const land=Array.from(document.querySelectorAll('#mapwrap path.c'),p=>'<path data-land="'+p.dataset.iso+'" d="'+p.getAttribute('d')+'"/>').join('');
  const world='40 28 920 392';
  const base='<svg class="earth" viewBox="'+world+'" aria-hidden="true">'+land+'</svg>';
  const intro=$('#intro');
  intro.removeAttribute('data-gohome');
  intro.querySelector('.start').setAttribute('data-gohome','');
  intro.querySelector('.start').textContent='Start møde  →';
  intro.querySelector('.start').outerHTML='<div class="startRow">'+intro.querySelector('.start').outerHTML+'<button class="filmBtn" data-film title="Månedens rejse (R)"><svg viewBox="0 0 24 24"><path d="M5 3l16 9-16 9z"/></svg>Månedens rejse</button></div>';
  intro.querySelector('div').className='welcome';
  intro.insertAdjacentHTML('afterbegin','<div class="drift"><img src="assets/verden-lille.webp" alt=""></div>');
  intro.insertAdjacentHTML('beforeend',`<aside class="lobby"><div id="dates"></div><strong id="until"></strong>
    <div class="agenda">01　Verdensoverblik<br>02　Afstemning og debat<br>03　Spørgsmål fra salen</div>
    <div class="invite"><div data-qr></div><span>Vær med på telefonen<small>Scan én gang. Svar og spørg anonymt.</small></span></div></aside>
    <div id="headline"></div>`);
  let end=0,mode=0,story=null,spot='',near=false,solved=false;
  const date=new Intl.DateTimeFormat('da-DK',{day:'numeric',month:'long',year:'numeric'});
  const hijri=new Intl.DateTimeFormat('da-DK-u-ca-islamic-civil',{day:'numeric',month:'long',year:'numeric'});
  function clock(){
    const now=new Date();
    $('#dates').textContent=date.format(now)+' · '+hijri.format(now);
    const n=Math.max(0,Math.ceil((end-now)/1000));
    $('#until').textContent=!end?'Velkommen':n?'Vi starter om '+Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):'Vi starter nu';
    const i=Math.floor(+now/9000)%D.stories.length;
    if($('#headline').dataset.i!==String(i)){
      $('#headline').dataset.i=i;
      $('#headline').innerHTML='<b>I aften</b><span>'+esc(D.stories[i].title)+'</span>';
      rejse.visit(D.stories[i]);
    }
  }
  setInterval(()=>{if(intro.classList.contains('on'))clock();},1000); clock();
  function map(s){
    const points=s.actors.map(a=>voPlaces[a]).filter(Boolean);
    const xs=points.map(p=>p[1]),ys=points.map(p=>p[2]);
    const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
    const w=Math.max(95,Math.max(...xs)-Math.min(...xs)+85,2*(Math.max(...ys)-Math.min(...ys))+80);
    const svg=$('.edition svg');
    svg.querySelectorAll('path').forEach(p=>p.classList.toggle('hot',s.actors.includes(p.dataset.land)));
    const [,x,y]=points[0],r=w/150;
    points.forEach(([name,a,b],i)=>{
      if(i)svg.insertAdjacentHTML('beforeend',`<path class="arc" d="M${x},${y} Q${(x+a)/2},${Math.min(y,b)-w*.09} ${a},${b}"/>`);
      svg.insertAdjacentHTML('beforeend',`<circle class="beacon" cx="${a}" cy="${b}" r="${r*2.7}"/><circle fill="#fff3b6" cx="${a}" cy="${b}" r="${r}"/>`);
    });
    const target=[cx-w/2,cy-w*.235,w,w*.47],start=performance.now();
    function fly(t){
      if(!svg.isConnected)return;
      const k=monitor||matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,Math.max(0,(t-start)/1250));
      svg.setAttribute('viewBox',[40,28,920,392].map((v,i)=>v+(target[i]-v)*k*k*(3-2*k)).join(' '));
      if(k<1)requestAnimationFrame(fly);
    }
    requestAnimationFrame(fly);
  }
  function select(n,place='',zoom=false){
    near=n===2&&!!zoom;
    if(!story||!Number.isInteger(n)||!voHas(story,n))return;
    if(n!==2)rejse.leave();
    mode=n;solved=false;
    spot=n===2&&typeof place==='string'&&Object.hasOwn(voPlaces,place)?place:'';
    const s=story,p=s.photo;
    $('#story .op').hidden=!!n;
    $('#story .edition')?.remove();
    document.querySelectorAll('[data-lens]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
    if(!n)return;
    const still=monitor||calm.matches,color=getComputedStyle(document.documentElement).getPropertyValue('--c').trim()||'#87edc8';
    const heading='<h2>'+esc(s.title)+'</h2>';
    const item=(a,b)=>'<div class="entry"><b>'+esc(a)+'</b><p>'+esc(b)+'</p></div>';
    let body='';
    if(n===1)body=`<img decoding="async" src="${img(s.img)}" alt="${esc(p.title)}"><div class="caption">Fotokilde · ${esc(p.title)} · ${esc(p.author)}</div>`;
    const geo=spot?{actors:[spot]}:s;
    if(n===2)body='<div class="planet">'+base+'</div><div class="mapSwitch"><button>'+ (near?'Vis globus':'Zoom ind')+'</button></div><span class="hintGeo">Træk for at dreje · klik på et land</span><div class="caption">'+geo.actors.map(a=>esc(voPlaces[a][0])).join(' · ')+'　 /　'+esc(s.title)+'</div><small class="atlasCredit">Satellitfoto 2004–2016 · NASA · EOxCloudless (Copernicus Sentinel)'+(s.geo?.kommuner||s.actors.includes('208')?' · Kommuner · Geodatastyrelsen':'')+'</small>';
    if(n===3)body=heading+'<div class="sequence">'+item(s.since||'Baggrund',s.background[0])+item(s.date+' 2026',s.what)+item('Til drøftelse',s.follow)+'</div>';
    if(n===4){
      const v=s.stat.viz;
      body='<div class="talRow'+(v?'':' solo')+'"><div class="talText"><strong class="'+(s.stat.v.length>8?'long':'')+'"></strong><h2>'+esc(s.stat.l)+'</h2><p>'+esc(s.what)+'</p></div>'+(v?'<figure class="tal"></figure>':'')+'</div>';
    }
    if(n===5){
      const sides=(s.roles||s.actors.map(a=>voPlaces[a][0])).map(t=>t.split(' · '));
      body=heading+'<div class="duo">'+sides.slice(0,2).map(([a,b=''])=>'<div class="side"><b>'+esc(a)+'</b><p>'+esc(b)+'</p></div>').join('<i>og</i>')+'</div><p class="weigh">'+esc(s.debate)+'</p>';
    }
    if(n===EFFECTS)body=heading+'<ol class="waves">'+s.effects.map(e=>'<li><b>'+esc(e.k)+'</b><p>'+esc(e.t)+'</p>'+(e.src?'<small>'+esc(e.src[0])+'</small>':'')+'</li>').join('')+'</ol>';
    if(n===SOLVE){
      const i=s.islam,q=i.quote;
      body='<div class="split"><section class="prob"><b>Problemet</b><p>'+esc(i.problem)+'</p></section><section class="sol"><b>Løsningen</b><p>'+esc(i.solution)+'</p></section><button class="solveBtn" type="button"><span>Hvad er løsningen?</span><em>Vis løsningen</em></button></div>'+
        '<div class="foot"><p class="think">Tal med sidemanden først. Så viser vi ét bud, og I må gerne være uenige.</p><blockquote class="word"><p class="ar" lang="ar">'+esc(q.ar)+'</p><div><p class="da">»'+esc(q.da)+'«</p><small>'+esc(q.by)+(q.note?' · '+esc(q.note):'')+'</small></div></blockquote></div>';
    }
    if(n===VERSE){
      const v=window.voAyah?.(s.islam.ref);
      body='<h2>'+esc(s.islam.question||s.debate)+'</h2>'+(v?'<div class="verse'+(still?'':' wait')+'" style="--ar:min('+(v.ar.length<95?'4.1vw,7.4vh':v.ar.length<190?'3.4vw,6.2vh':v.ar.length<300?'2.85vw,5.2vh':'2.4vw,4.4vh')+')"><p class="ar" lang="ar">'+v.ar+'</p><p class="da">'+esc(v.da)+'</p><small>'+esc(v.sura)+' '+esc(v.ref)+(v.part?' · uddrag':'')+'</small></div>':'<small>'+esc(s.islam.ref)+'</small>');
    }
    if(n===SOURCES){
      const more=[...(s.extra?[s.extra]:[]),...(s.effects||[]).flatMap(e=>e.src?[e.src]:[])].filter((x,i,a)=>a.findIndex(y=>y[1]===x[1])===i);
      const qr=qrcode(0,'M');qr.addData(s.url);qr.make();
      body=`<div class="evidence"><div>${heading}${item(s.source,s.date+' 2026')}<a href="${esc(s.url)}" target="_blank" rel="noopener">Åbn nyhedskilden ↗</a>${more.map(x=>`<p><a href="${esc(x[1])}" target="_blank" rel="noopener">Også ${esc(x[0])} ↗</a></p>`).join('')}<p><a href="fotos.html#${s.id}" target="_blank" rel="noopener">Foto · ${esc(p.author)} ↗</a></p><p><a class="method" href="metode.html" target="_blank" rel="noopener">Om perspektivet og vores kildelæsning ↗</a></p></div><div>${qr.createSvgTag(5,20)}Scan for at læse kilden</div></div>`;
    }
    if(n===HALL){
      $('#story').insertAdjacentHTML('beforeend','<article class="edition lens8"></article>');
      sal.mount($('#story .edition'),s);
      return;
    }
    $('#story').insertAdjacentHTML('beforeend',`<article class="edition ${look[n]}" style="--c2:color-mix(in srgb,${color} 72%,#fff)"><div class="eyebrow">${modes[n]}　 /　 ${n===SOLVE?'Vores vurdering':n===VERSE?'Til refleksion':esc(s.source)+' · '+esc(s.date)}</div>${body}</article>`);
    if(n===2){
      const root=$('.planet');
      $('.mapSwitch button').onclick=()=>select(2,spot,!near);
      if(rejse.geography(root,s,spot,near))rejse.handle($('.edition'));
      else{map(geo);window.drawGlobe?.(root,s,spot,near,monitor).catch(()=>{});}
    }
    if(n===4){
      const box=$('.edition .tal'),paint=document.createElement('canvas').getContext('2d');
      voTal.count($('.edition strong'),s.stat.v,still);
      paint.fillStyle=color;
      const mix=[1,3,5].map(i=>Math.round(parseInt(paint.fillStyle.slice(i,i+2),16)*.72+255*.28));
      if(box)voTal.draw(box,s.stat.viz,{still,color:`rgb(${mix})`});
    }
    if(n===SOLVE){
      const box=$('.edition');
      for(let k=1;k>.6&&box.scrollHeight>box.clientHeight+1;k-=.04)box.style.setProperty('--k',k.toFixed(2));   // skriften tilpasses rammen
      $('.solveBtn').onclick=()=>reveal();
    }
    if(n===VERSE){                                // versets skriftstørrelse tilpasses rammen
      const box=$('.edition'),ar=$('.edition .ar');
      for(let k=1;ar&&k>.5&&box.scrollHeight>box.clientHeight+1;k-=.05)ar.style.fontSize='calc(var(--ar)*'+k.toFixed(2)+')';
    }
    if(n===VERSE&&!still){const v=$('.edition .verse');setTimeout(()=>v?.classList.remove('wait'),180);}
  }
  function reveal(){
    if(mode!==SOLVE||solved)return;
    solved=true;$('.edition.solve')?.classList.add('solved');
  }
  return {
    attach(s){
      story=s;
      $('#story').insertAdjacentHTML('afterbegin','<nav class="lenses">'+modes.map((m,i)=>'<button data-lens="'+i+'"'+(voHas(s,i)?'':' hidden')+'>'+m+'</button>').join('')+'</nav>');
      $('.lenses').onclick=e=>{const b=e.target.closest('[data-lens]');if(b)select(Number(b.dataset.lens));};select(0);
    },
    select,
    reveal,
    get solved(){return solved;},
    get near(){return near;},
    get spot(){return spot;},
    get mode(){return mode;},
    get end(){return end;},
    timer(t){if(Number.isFinite(t)){end=t;clock();}},
    mark(ids){
      document.querySelectorAll('.tile').forEach((b,i)=>{
        const stories=D.stories.filter(s=>s.cat===b.dataset.go);
        const count=stories.filter(s=>ids.includes(s.id)).length;
        b.classList.toggle('seen',count>0);
        const badge=b.querySelector('.t-ic');
        badge.textContent=count?(count===stories.length?'✓':count+'/'+stories.length):String(i+1).padStart(2,'0');
        badge.title=count+' af '+stories.length+' sager vist';
      });
    }
  };
};
