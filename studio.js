window.createStudio=({D,esc,img,QRASK,monitor})=>{
  const $=s=>document.querySelector(s);
  const modes=['Overblik','Foto','Geografi','Tidslinje','Nøgletal','Aktører','Perspektiv','Kilder'];
  const roles={
    'palaestina-2027':['FN · søger finansiering','Familier i Gaza og på Vestbredden · har brug for hjælp'],
    'libanon-unifil':['UNIFIL · FN-styrken i Sydlibanon','Libanon og Israel · parterne langs den blå linje'],
    'iran-rettigheder':['FN-undersøgere · dokumenterer overgreb','Iranske myndigheder · kritiseres for undertrykkelse'],
    'sudan-flugt':['Civile i Blå Nil · på flugt','Sudans hær og RSF · krigens parter'],
    'ukraine-boern':['Skolebørn · modtager undervisning under jorden','Lærere og skoler · organiserer sikker undervisning'],
    'kenya-ebola':['Kenyas sundhedsmyndigheder · overvåger smitte','WHO · informerer om udbruddet'],
    'letland':['Danmark · bidrager med soldater','Letland · værtsland for NATO-styrker'],
    'offentlig-saldo':['Danmarks Statistik · opgør saldoen','Offentlig forvaltning og service · indtægter og udgifter'],
    'boliglisten':['Ministeriet · opstiller listen ud fra lovens kriterier','Beboerne · lever i de områder, der bliver vurderet'],
    'skoleloeft':['Ministeriet · udvælger skoler ud fra faglige resultater','Skoleledelserne · skal tilpasse indsatsen til elevernes behov'],
    'akutteam':['Kommunerne og regionen · fordeler ansvaret','Patienter · modtager akut hjælp i hjemmet'],
    'hilleroed-sms':['Hillerød Kommune · informerer berørte borgere','Underleverandøren · håndterer sms’er for flere leverandører'],
    'usa-iran':['USA · Trump udtaler sig om nye angreb','Iran og Israel · centrale parter i konflikten'],
    'usa-fond':['Trumps biblioteksfond · ønsker at købe bygningen','Offentligheden · har interesse i bygningens fremtid'],
    'usa-banker':['Federal Reserve · fastsætter kapitalkrav','Storbankerne · skal kunne absorbere tab'],
    'kina-chip':['USA · foreslår restriktioner','Kinesiske AI-virksomheder · har brug for chips'],
    'kina-mineraler':['Kina · håndhæver eksportregler','Eksportører · skal følge reglerne for gallium'],
    'kina-parkinson':['Kinesiske udviklere · afprøver en behandling','USA · har givet tilladelse til forsøg']
  };
  const land=Array.from(document.querySelectorAll('#mapwrap path.c'),p=>'<path data-land="'+p.dataset.iso+'" d="'+p.getAttribute('d')+'"/>').join('');
  const world='40 28 920 392';
  const base='<svg class="earth" viewBox="'+world+'" aria-hidden="true">'+land+'</svg>';
  const intro=$('#intro');
  intro.removeAttribute('data-gohome');
  intro.querySelector('.start').setAttribute('data-gohome','');
  intro.querySelector('.start').textContent='Start møde  →';
  intro.querySelector('div').className='welcome';
  intro.insertAdjacentHTML('afterbegin','<div class="drift">'+base+'</div>');
  // Keep the coastline in the visible SVG while the overview is hidden.
  const backdrop=intro.querySelector('.drift svg');
  const coast=$('#coasts').cloneNode(true);
  coast.id='welcomeCoasts';
  const relief=$('#mapwrap image').cloneNode();
  relief.setAttribute('clip-path','url(#welcomeCoasts)');
  relief.addEventListener('load',()=>backdrop.classList.add('terrain'));
  backdrop.prepend(coast,relief);
  intro.insertAdjacentHTML('beforeend',`<aside class="lobby"><div id="dates"></div><strong id="until"></strong>
    <div class="agenda">01　Verdensoverblik<br>02　Afstemning og debat<br>03　Spørgsmål fra salen</div>
    <div class="invite"><div>${QRASK}</div><span>Stil dit spørgsmål<small>Scan med kameraet</small></span></div></aside>
    <div id="headline"></div>`);
  let end=0,mode=0,story=null,spot='',near=false;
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
    if(!story||!Number.isInteger(n)||!modes[n])return;
    mode=n;
    spot=n===2&&typeof place==='string'&&Object.hasOwn(voPlaces,place)?place:'';
    const s=story,p=s.photo;
    $('#story .op').hidden=!!n;
    $('#story .edition')?.remove();
    document.querySelectorAll('[data-lens]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
    if(!n)return;
    const heading='<h2>'+esc(s.title)+'</h2>';
    const item=(a,b)=>'<div class="entry"><b>'+esc(a)+'</b><p>'+esc(b)+'</p></div>';
    let body='';
    if(n===1)body=`<img src="${img(s.img)}" alt="${esc(p.title)}"><div class="caption">Fotokilde · ${esc(p.title)} · ${esc(p.author)}</div>`;
    const geo=spot?{actors:[spot]}:s;
    if(n===2)body='<div class="planet">'+base+'</div><div class="mapSwitch"><button>'+ (near?'Vis globus':'Zoom ind')+'</button></div><div class="caption">'+geo.actors.map(a=>esc(voPlaces[a][0])).join(' · ')+'　 /　'+esc(s.title)+'</div><small class="atlasCredit">Terræn · Natural Earth</small>';
    const dates={'sudan-flugt':'April 2023','kenya-ebola':'6. oktober','boliglisten':'30. november','akutteam':'2018','usa-iran':'22. december'};
    if(n===3)body=heading+'<div class="sequence">'+item(dates[s.id]||'Baggrund',s.background[0])+item(s.date+' 2026',s.what)+item('Til drøftelse',s.follow)+'</div>';
    if(n===4)body='<strong>'+esc(s.stat.v)+'</strong><h2>'+esc(s.stat.l)+'</h2><p>'+esc(s.what)+'</p>';
    if(n===5)body=heading+(roles[s.id]||s.actors.map(a=>voPlaces[a][0])).map(t=>item(...t.split(' · ').concat(''))).join('');
    if(n===6)body='<div class="eyebrow">Islamisk refleksion</div><h2>'+esc(s.islam.solution)+'</h2><small>'+esc(s.islam.ref)+'</small>';
    if(n===7){
      const qr=qrcode(0,'M');qr.addData(s.url);qr.make();
      body=`<div class="evidence"><div>${heading}${item(s.source,s.date+' 2026')}<a href="${esc(s.url)}" target="_blank" rel="noopener">Åbn nyhedskilden ↗</a>${s.extra?`<p><a href="${esc(s.extra[1])}" target="_blank" rel="noopener">${esc(s.extra[0])} ↗</a></p>`:''}<p><a href="fotos.html#${s.id}" target="_blank" rel="noopener">Foto · ${esc(p.author)} ↗</a></p><p><a class="method" href="metode.html" target="_blank" rel="noopener">Om perspektivet og vores kildelæsning ↗</a></p></div><div>${qr.createSvgTag(5,20)}Scan for at læse kilden</div></div>`;
    }
    $('#story').insertAdjacentHTML('beforeend',`<article class="edition lens${n}"><div class="eyebrow">${modes[n]}　 /　 ${esc(s.source)} · ${esc(s.date)}</div>${body}</article>`);
    if(n===2){
      const root=$('.planet');
      $('.mapSwitch button').onclick=()=>select(2,spot,!near);
      map(geo);
      window.drawGlobe?.(root,s,spot,near,monitor).catch(()=>{});
    }
  }
  return {
    attach(s){
      story=s;
      $('#story').insertAdjacentHTML('afterbegin','<nav class="lenses">'+modes.map((m,i)=>'<button data-lens="'+i+'">'+m+'</button>').join('')+'</nav>');
      $('.lenses').onclick=e=>select(Number(e.target.dataset.lens));select(0);
    },
    select,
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
