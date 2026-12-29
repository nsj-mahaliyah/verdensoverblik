/* Forsiden med én sag ad gangen. Overskriften hænger i en tråd fra sit sted på verdenskortet, og sagerne står som en rad i bunden:
   månedens seks hovedsager eller aftenens rute, når mødelederen har valgt en på telefonen.
   Den åbner først. Tasten V, talerens telefon eller ?forside=gammel skifter til den gamle. Intet bevæger sig, før nogen trykker.
   Kortets enheder er de samme som i src/map.json og places.js. Udsnittet styres i forside.css. */
window.createForside=({cats,byId,mainOf,route,seen,esc,monitor})=>{
  const home=document.querySelector('#home'),root=document.querySelector('#bred'),KEY='vo-forside',WIDTH=6;
  const mains=cats.map(c=>mainOf(c.id)),cat=Object.fromEntries(cats.map(c=>[c.id,c]));
  const project=window.GlobeGeo?.geoNaturalEarth1().scale(185.01300522314244).translate([500,272.52070856552155]);
  /* Sagens sted først og derefter de andre parter. Feltet `sted` i data.js vælger et andet land end det første i actors. */
  const places=s=>s.geo?.pins&&project?[project(s.geo.pins[0].slice(0,2))]:[...new Set([s.sted||s.actors[0],...s.actors])].filter(a=>voPlaces[a]).map(a=>voPlaces[a].slice(1,3));
  /* På en telefon og i et højt, smalt vindue er det altid den gamle forside. Målene er de samme som i forside.css. */
  const wide=matchMedia('(min-width:901px) and (min-aspect-ratio:5/4)');
  let wish=true,on=false,pick='',drawn='';
  if(!monitor)try{wish=(new URLSearchParams(location.search).get('forside')||localStorage.getItem(KEY))!=='gammel';}catch{}
  on=wish&&wide.matches;
  wide.addEventListener('change',()=>paint());

  const list=()=>{const r=route().map(id=>byId[id]);return r.length?r:mains;};
  const lit=()=>byId[pick]||list().find(s=>!seen.has(s.id))||null;
  /* Er ruten længere end raden, følger raden med den sag, der lyser. */
  function row(){const l=list(),i=Math.max(0,l.indexOf(lit())),from=Math.max(0,Math.min(l.length-WIDTH,i-2));return l.slice(from,from+WIDTH).map((s,k)=>[s,from+k+1]);}

  function build(){
    root.innerHTML=`<img class="jord" alt="" decoding="async" src="assets/${innerWidth*devicePixelRatio<1500?'verden-lille':'verden'}.webp"><div class="skygge"></div>
      <svg class="steder" viewBox="0 0 1000 480" aria-hidden="true"><g class="lande"></g><g class="alle"></g></svg><i class="traad"></i><button class="ophaeng"></button><nav class="rad" aria-label="Sagerne"></nav>`;
    root.querySelector('.ophaeng').onclick=e=>{e.stopPropagation();location.hash=lit()?.id||'afslutning';};
    root.querySelector('.rad').addEventListener('mouseover',e=>{const b=e.target.closest('button');if(b)light(b.dataset.sag);});
  }
  function draw(rows,planned){
    const taken=[];
    root.querySelector('.alle').innerHTML=rows.map(([s,n])=>{
      const [x,y]=places(s)[0],side=['danmark','globalt'].includes(s.cat)?-1:1,free=!taken.some(t=>t[2]===side&&Math.hypot(t[0]-x,t[1]-y)<9);taken.push([x,y,side]);
      return `<g class="sted" data-sag="${s.id}" style="--c:${cat[s.cat].c}"><circle cx="${x}" cy="${y}" r="2.1"/>${free?`<text x="${x+side*6}" y="${y+3.4}" text-anchor="${side>0?'start':'end'}">${n}</text>`:''}</g>`;}).join('');
    root.querySelector('.rad').innerHTML=rows.map(([s,n])=>`<button ${planned?'data-open="'+s.id:'data-go="'+s.cat}" data-sag="${s.id}" style="--c:${cat[s.cat].c}"><b><i>${n}</i>${esc(cat[s.cat].name)}</b><span>${esc(s.kort||s.title)}</span></button>`).join('');
  }
  function light(id){if(pick!==id){pick=id;paint();}}
  function paint(){
    on=wish&&wide.matches;home.classList.toggle('bred',on);root.hidden=!on;if(!on)return;
    if(!root.firstChild)build();
    const rows=row(),planned=route().length>0,key=planned+rows.map(r=>r[0].id+r[1]).join();
    if(key!==drawn){drawn=key;draw(rows,planned);}
    const s=lit(),box=root.querySelector('.ophaeng'),[from,...to]=s?places(s):[[518,200]];
    root.classList.toggle('slut',!s);
    root.style.setProperty('--x',from[0].toFixed(1));root.style.setProperty('--y',from[1].toFixed(1));root.style.setProperty('--c',s?cat[s.cat].c:'#eac67e');
    box.innerHTML=s?`<h2>${esc(s.title)}</h2><p>${esc(s.poll?.q||s.debate)}</p>`:'<h2>Alle hovedsager er vist</h2><p>Stem om, hvad I vil tale videre om, eller gå til afrundingen.</p>';
    box.title=s?'Åbn sagen (Enter)':'Gå til afrundingen (Enter)';
    // landene, sagen handler om, og en bue til hver af de andre parter
    root.querySelector('.lande').innerHTML=s?s.actors.map(a=>{const d=document.querySelector(`#mapwrap .c[data-iso="${a}"]`)?.getAttribute('d');return d?`<path d="${d}"/>`:'';}).join('')
      +to.map(([x,y])=>`<path class="bue" d="M${from[0]} ${from[1]}Q${(from[0]+x)/2} ${Math.min(from[1],y)-Math.abs(x-from[0])*.17} ${x} ${y}"/><circle cx="${x}" cy="${y}" r="2.1"/>`).join(''):'';
    for(const n of root.querySelectorAll('[data-sag]')){n.classList.toggle('lys',s?.id===n.dataset.sag);n.classList.toggle('set',seen.has(n.dataset.sag));}
    root.querySelector('.alle').append(...root.querySelectorAll('.sted.lys'));                // det lysende sted ligger øverst
  }
  return {
    paint,light,
    open(){pick='';paint();},                                        // forsiden vises igen: den næste sag, ingen har set, lyser
    /* Pil frem går først overblikket igennem. Når mødet er i gang, åbner den sagen, der lyser. Svarer med det sted, der skal åbnes. */
    step(dir){
      const l=list(),i=l.indexOf(lit());
      if(dir<0){if(i<=0)return 'start';light(l[i-1].id);return '';}
      if(i<0)return 'afslutning';
      if(l.some(s=>seen.has(s.id)))return l[i].id;
      if(i===l.length-1)return l[0].id;
      light(l[i+1].id);return '';
    },
    key(n){return on&&route().length?row()[n-1]?.[0].id:'';},         // 1-6 følger raden, når der er en rute
    get next(){return on?lit()?.id||'afslutning':'';},
    get lit(){return on?lit()?.id||'slut':'';},
    reflect(id){wish=!!id;pick=id==='slut'?'':id;paint();},           // miniaturen på telefonen
    get on(){return on;},
    set on(v){wish=!!v;try{localStorage.setItem(KEY,wish?'ny':'gammel');}catch{}paint();}
  };
};
