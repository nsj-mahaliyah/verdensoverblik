/* Rejsen: kloden bag velkomsten, flyveturene mellem sagerne, "Månedens rejse" og visningen Geografi.
   Alt bygger på felterne i data.js. En sag kan have
     geo:{pins:[[lon,lat,'Navn']],kommuner:['Hillerød'],vid:6}   (vid = udsnittets størrelse i grader)
   Uden geo bruges landene i actors. */
window.createRejse=({D,cats,byId,inCat,esc,monitor})=>{
  const $=s=>document.querySelector(s);
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),RAD=Math.PI/180;
  const CENTER={mellemosten:[46,29],usa:[-97,39],kina:[104,35],danmark:[10.7,56],lokalt:[12.3,55.92],globalt:[24,16]};
  /* Flyveturen mellem siderne er slået fra, så skærmen svarer med det samme. Den kan slås til på talerens telefon. */
  const FLY='vo-flyv';let engine=null,tried=false,ready=false,off=true;
  try{off=localStorage.getItem(FLY)!=='1';}catch{}
  const small=()=>monitor||innerWidth<850;
  function klode(){
    if(!tried&&window.createKlode&&window.GlobeGeo){
      tried=true;
      engine=createKlode({small:small(),mini:monitor,still:monitor||calm.matches});
      engine?.ready.then(()=>{ready=true;}).catch(()=>{});
    }
    return engine&&!engine.dead?engine:null;
  }
  const tint=cat=>[1,3,5].map(i=>Math.min(1,.24+.86*parseInt(cats[cat].c.slice(i,i+2),16)/255));

  /* ── hvor ligger sagen? ── */
  let invert;
  function place(id){
    const G=window.GlobeGeo,p=voPlaces[id];
    invert=invert||G.geoNaturalEarth1().scale(185.01300522314244).translate([500,272.52070856552155]);
    return [...invert.invert([p[1],p[2]]),p[0]];
  }
  function geo(s,spot){
    if(spot)return {ids:/^\d{3}$/.test(spot)?[spot]:[],pins:[place(spot)],arcs:[]};
    const g=s.geo||{},kom=g.kommuner||[];
    const lands=s.actors.filter(a=>/^\d{3}$/.test(a)&&voPlaces[a]);
    const pins=g.pins||lands.map(place);
    return {ids:kom.length?kom.map(k=>'k:'+k):lands,pins,kom,
      arcs:g.pins||kom.length?[]:pins.slice(1).map(p=>[pins[0].slice(0,2),p.slice(0,2)])};
  }
  function look(s,spot,names){
    const g=geo(s,spot),e=klode(),f={ids:g.ids,pins:g.pins,arcs:g.arcs,tint:tint(s.cat),names:[]};
    if(names&&g.kom?.length&&e)f.names=e.kommuner(g.pins[0][0],g.pins[0][1],.75).filter(n=>!g.kom.includes(n[2]));
    return f;
  }
  const WIDE={'840':.36,'156':.36,'643':.5,'364':.16,'804':.13,'729':.15,'404':.09,'208':.05,'428':.04,'356':.25,'682':.17,'586':.14,'004':.11,'792':.12};
  function frame(s,spot,near){
    const G=window.GlobeGeo,e=klode(),g=geo(s,spot),h=e.h;
    let c=g.pins.length>1?G.geoCentroid({type:'MultiPoint',coordinates:g.pins.map(p=>p.slice(0,2))}):g.pins[0];
    if(g.pins.length>2){                          // midt mellem de to, der ligger længst fra hinanden
      let far=0;
      for(const a of g.pins)for(const b of g.pins){const d=G.geoDistance(a,b);if(d>far){far=d;c=far>.6?G.geoInterpolate(a.slice(0,2),b.slice(0,2))(.5):c;}}
    }
    const spread=Math.max(...g.pins.map(p=>G.geoDistance(c,p)));
    const wide=g.kom?.length?.0055:s.geo?.vid&&!spot?s.geo.vid*RAD:Math.max(.02,...g.ids.map(i=>WIDE[i]||.07));
    const whole=e.radius(.84);
    if(!near)return {lon:c[0],lat:clamp(c[1],-60,62),s:whole,pitch:0,x:.5,y:.5,t:1,sea:1,day:0};
    const zoom=clamp(h*(g.kom?.length?.40:.33)/Math.max(spread*1.15+wide*.62,.004),whole*1.12,h*(g.kom?.length?66:13));
    const pitch=clamp((zoom/h-.9)*22,0,34);
    return {lon:c[0],lat:c[1],s:zoom,pitch,x:.5,y:.5+pitch*.0016,t:1,sea:1,day:0};
  }
  /* Udsnit til flyveturen: lavere over jorden, så horisonten kan ses. */
  function cruise(s){
    const v=frame(s,'',true);
    if(v.s<engine.h*1.05)return {...v,x:.58,y:.47};
    return {...v,s:v.s*(v.s>engine.h*20?.62:.80),pitch:v.s>engine.h*20?44:46,x:.60,y:.56};
  }
  function region(cat){
    const [lon,lat]=CENTER[cat],e=klode(),list=inCat(cat);
    const near={danmark:7,lokalt:44,mellemosten:1.9,usa:1.15,kina:1.25,globalt:.62}[cat];
    const kom=[...new Set(list.flatMap(s=>(s.geo?.kommuner||[]).map(k=>'k:'+k)))];
    return {view:{lon,lat,s:e.h*near,pitch:{danmark:30,lokalt:38,mellemosten:30}[cat]||12,x:.5,y:.52,t:1,sea:1,day:0},
      look:{ids:cat==='lokalt'?kom:cat==='danmark'?['208']:[...new Set(list.flatMap(s=>s.actors))].filter(a=>/^\d{3}$/.test(a)),pins:[],arcs:[],names:[],tint:tint(cat)}};
  }

  /* Månedens kort gemmes i baggrunden af sw.js, så kloden også er skarp uden internet. */
  function wanted(){
    const n=navigator.connection;
    if(small()||n?.saveData||/2g|3g/.test(n?.effectiveType||''))return [];
    const e=klode();if(!e||e.h<50||e.slow)return [];
    return e.wanted(D.stories.flatMap(s=>[cruise(s),frame(s),frame(s,'',true)]));
  }
  function store(){
    const list=wanted();
    if(list.length)navigator.serviceWorker?.ready.then(r=>r.active?.postMessage({gem:list})).catch(()=>{});
    return list.length;
  }

  /* ── himlen: laget, hvor flyveturene vises ── */
  const sky=document.createElement('div');sky.id='sky';sky.setAttribute('aria-hidden','true');
  sky.innerHTML='<div class="skyMap"></div><div class="skyShade"></div><div class="skyCard"></div><div class="skyFoot"></div>';
  document.body.append(sky);
  const map=sky.querySelector('.skyMap'),card=sky.querySelector('.skyCard'),foot=sky.querySelector('.skyFoot');
  let trip=0,busy=false,pending=null,dest=null,stops=[],at=-1,filmT=0;
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  function tag(cat,extra=''){const c=cats[cat];return `<span class="skyTag" style="--c:${c.c}">${c.ic.startsWith('<')?c.ic:''}${esc(c.name)}${extra?'<i>'+esc(extra)+'</i>':''}</span>`;}
  function deal(html){card.classList.remove('on');card.innerHTML=html;void card.offsetWidth;card.classList.add('on');}
  function close(){sky.className='';card.classList.remove('on');card.innerHTML=foot.innerHTML='';busy=false;pending=dest=null;}
  function abort(){trip++;clearTimeout(filmT);at=-1;if(busy){engine?.stop();close();}}      // stopper også Månedens rejse
  /* Spring resten af flyveturen over, og vis siden med det samme. */
  function finish(){if(!busy||at>=0)return;const show=pending;abort();show?.();}
  function able(){return !off&&!monitor&&!calm.matches&&innerWidth>700&&!document.hidden&&ready&&klode()&&!engine.slow;}

  /* Hvor udsnittet 40 28 920 392 af kortet ligger på skærmen. Den nye forside viser hele kortet, 1000 enheder bredt. */
  function worldMap(){
    const r=$('#home.bred .steder')?.getBoundingClientRect();if(!r?.width)return $('#mapwrap svg').getBoundingClientRect();
    const k=r.width/1000;return {left:r.left+40*k,top:r.top+28*k,width:920*k,height:392*k};
  }
  /* Flyv til en sag eller et område, og vis siden, når vi er fremme. */
  async function travel(from,to,then){
    const target=to.view==='story'?byId[to.id]:to.view==='cat'?to.id:null;
    const wanted=target&&(to.view==='story'?from.id!==to.id:from.view==='home'||from.view==='cat'&&from.id!==to.id);
    if(busy||!wanted||!able()){abort();then();return;}
    const mine=++trip;busy=true;pending=then;dest=to;
    const e=engine,flat=from.view==='home';
    if(flat){
      const r=worldMap();
      e.mount(map);e.resize();e.flat(r,map.getBoundingClientRect());
      e.focus({ids:[],pins:[],arcs:[]});
      e.set({lon:0,lat:0,s:e.radius(.72),pitch:0,x:.5,y:.5,t:0,sea:1,day:0});
    }else{
      const inside=e.box&&e.box!==map&&from.view==='story'?{...e.view,s:e.view.s/e.h}:null;
      e.mount(map);e.resize();
      const at=from.view==='story'?cruise(byId[from.id]):from.view==='cat'?region(from.id).view:null;
      if(from.view==='story'){e.focus(look(byId[from.id]));e.set(inside?{...inside,s:inside.s*e.h}:at);}
      else if(at)e.set(at);
      else e.set({lon:12,lat:20,s:e.radius(.8),pitch:0,x:.5,y:.5,t:1,sea:1,day:0});
    }
    sky.className='on'+(flat?' flat':'');
    if(flat)$('#mapwrap').classList.add('gone');
    const goal=to.view==='story'?cruise(target):region(target).view,next=to.view==='story'?look(target):region(target).look;
    const s=to.view==='story'?target:null,c=cats[s?s.cat:target];
    const turn=e.fly(goal,{ms:flat?1750:1550,look:next});
    setTimeout(()=>{if(mine===trip)deal(s?tag(s.cat,s.date)+'<strong>'+esc(s.title)+'</strong>':'<strong>'+esc(c.name)+'</strong><em>'+inCat(target).length+' sager</em>');},flat?620:420);
    await turn;
    if(mine!==trip)return;
    pending=dest=null;then();
    await wait(260);
    if(mine!==trip)return;
    sky.classList.add('leave');
    await wait(420);
    if(mine===trip)close();
  }

  /* ── velkomst: kloden følger overskrifterne ── */
  let lobbyOn=false;
  function lobby(on){
    const box=$('.drift');lobbyOn=on&&!monitor;
    if(!lobbyOn&&engine&&engine.box===box){engine.stop();engine.drift(0);}
    if(!lobbyOn||!box||innerWidth<=900||!klode())return;
    engine.ready.then(()=>{
      if(!lobbyOn||busy)return;
      engine.mount(box,2.1e6);engine.resize();box.classList.add('live');      // en baggrund bag tekst: højst 1920 × 1080 pixels
      engine.focus({ids:[],pins:[],arcs:[]});
      engine.set({lon:-30,lat:22,...stand(),t:1,sea:1,day:1});engine.drift(1.6);
    }).catch(()=>{});
  }
  const stand=()=>({s:engine.h*1.95,pitch:67,x:.42,y:.894});
  function visit(s){
    if(!lobbyOn||engine?.box!==$('.drift')||calm.matches||engine.slow)return;
    const g=geo(s),G=window.GlobeGeo,c=g.pins.length>1?G.geoCentroid({type:'MultiPoint',coordinates:g.pins.map(p=>p.slice(0,2))}):g.pins[0];
    const f=look(s);if(g.kom?.length){f.ids=['208'];f.pins=g.pins.slice(0,1);}
    engine.fly({lon:c[0],lat:c[1],...stand()},{ms:3400,look:f,hop:.25}).then(done=>{if(done&&lobbyOn)engine.drift(.7);});
  }

  /* ── Månedens rejse ── */
  const LEG=2600,HOLD=5200;
  function filmStep(i){
    clearTimeout(filmT);at=i;
    foot.innerHTML='<b>Månedens rejse</b>'+stops.map((_,k)=>`<i class="${k<i?'done':k===i?'on':''}" style="--ms:${LEG+HOLD}ms"></i>`).join('');
    if(i>=stops.length){
      sky.classList.add('end');
      engine?.fly({lon:30,lat:20,s:engine.radius(.62),pitch:0,x:.29,y:.5,t:1,sea:1,day:1},{ms:2600,look:{ids:[],pins:[],arcs:[]}}).then(d=>{if(d&&at===i)engine.drift(3);});
      deal(`<div class="skyEnd"><small>${esc(D.month)}</small><strong>Hvad vil du tale om først?</strong><div class="qrBox" data-qr></div><em>Scan, svar og spørg anonymt</em></div>`);
      window.voQr?.(card);
      return;
    }
    const s=byId[stops[i]];
    if(engine&&!engine.dead)engine.fly(cruise(s),{ms:LEG,look:look(s)});
    card.classList.remove('on');
    const lay=()=>{deal(`${tag(s.cat,s.date)}<strong>${esc(s.title)}</strong><div class="skyStat"><b>${esc(s.stat.v)}</b><span>${esc(s.stat.l)}</span></div><em>Kilde · ${esc(s.source)}</em>`);};
    if(monitor||calm.matches){lay();if(monitor)return;}
    else setTimeout(()=>{if(at===i)lay();},LEG*.55);
    filmT=setTimeout(()=>{if(at===i)filmStep(i+1);},LEG+HOLD);
  }
  function film(ids){
    const e=klode();if(!e||at>=0||!ids.length)return false;
    abort();busy=true;stops=ids.slice(0,8);
    e.mount(map);e.resize();e.focus({ids:[],pins:[],arcs:[]});
    e.set({lon:-40,lat:14,s:e.radius(.5),pitch:0,x:.5,y:.5,t:1,sea:1,day:1});
    sky.className='on film';
    filmStep(0);
    return true;
  }
  function filmStop(){
    if(at<0)return false;
    clearTimeout(filmT);at=-1;engine?.stop();sky.classList.add('leave');
    const mine=++trip;setTimeout(()=>{if(trip!==mine)return;close();if(lobbyOn)lobby(true);},400);
    return true;
  }
  function filmSkip(){if(at>=0&&at<stops.length)filmStep(at+1);else filmStop();}
  sky.addEventListener('click',e=>{e.stopPropagation();if(at>=0)filmSkip();else finish();});

  /* ── Geografi ── */
  let live=null,goal=null,chase=0;
  function geography(root,s,spot,near){
    const e=klode();
    if(!e)return false;
    const from=e.box===map&&!monitor?{...e.view}:null;
    root.replaceChildren();e.mount(root);e.resize();
    if(from&&busy)close();
    const f=look(s,spot,true),v=frame(s,spot,near);
    if(e.canvas.isConnected&&live===s.id&&!monitor)e.fly(v,{ms:1100,look:f});
    else{
      e.focus(f);
      if(from)e.set({...from,s:from.s*root.clientHeight/Math.max(1,innerHeight)});else e.set({...v,s:e.radius(.6),lon:v.lon-46,lat:v.lat*.6,pitch:0,day:0});
      e.fly(v,{ms:monitor?0:1200});
    }
    live=s.id;e.animate(true);
    return true;
  }
  function leave(){live=null;engine?.animate(false);}
  /* Træk for at dreje, hjul for at zoome, klik på et land for at se navnet. */
  function handle(node,changed){
    let last=null,moved=0;const points=new Map();let pinch=0;
    node.addEventListener('pointerdown',e=>{if(e.target.closest('button,a'))return;node.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);last=[e.clientX,e.clientY];moved=0;pinch=0;});
    node.addEventListener('pointermove',e=>{
      if(!points.has(e.pointerId)||!engine)return;
      points.set(e.pointerId,[e.clientX,e.clientY]);
      const v=engine.view;
      if(points.size===2){
        const [a,b]=[...points.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);
        if(pinch)turn({s:v.s*d/pinch});pinch=d;moved=99;last=null;changed?.();return;
      }
      if(!last){last=[e.clientX,e.clientY];return;}
      const dx=e.clientX-last[0],dy=e.clientY-last[1];last=[e.clientX,e.clientY];moved+=Math.abs(dx)+Math.abs(dy);
      if(moved<5)return;
      nudge(dx,dy,1);changed?.();
    });
    const up=e=>{
      if(!points.delete(e.pointerId))return;
      last=null;pinch=0;
      if(moved<5&&engine&&e.type==='pointerup'){
        const r=node.getBoundingClientRect(),p=engine.under((e.clientX-r.left)*engine.w/r.width,(e.clientY-r.top)*engine.h/r.height);
        if(p)name(...p);
      }
    };
    node.addEventListener('pointerup',up);node.addEventListener('pointercancel',up);
    node.addEventListener('wheel',e=>{e.preventDefault();if(engine){turn({s:engine.view.s*Math.exp(-e.deltaY*.0014)});changed?.();}},{passive:false});
  }
  function nudge(dx,dy,scale){
    if(!engine||!live)return;
    const v=engine.view,k=1/(v.s*RAD);goal=null;
    turn({lon:v.lon-dx*k/Math.max(.25,Math.cos(v.lat*RAD)),lat:v.lat+dy*k,s:v.s*scale});
  }
  function turn(v){
    const h=engine.h,s=clamp(v.s??engine.view.s,engine.radius(.5),h*80);
    engine.set({...v,s,lat:clamp(v.lat??engine.view.lat,-80,84)});
  }
  function name(lon,lat){
    const id=engine.country(lon,lat),title=voPlaces[id]?.[0];
    if(!title)return;
    const [x,y]=place(id);
    engine.fly({},{ms:420,look:{ids:[id],pins:[[Math.abs(x-lon)>25?lon:x,Math.abs(y-lat)>18?lat:y,title]],arcs:[],names:[]}});
  }
  /* Fjernstyring fra telefonen: samme udsnit, uanset skærmens størrelse. */
  const pose=()=>engine&&live?{lon:+engine.view.lon.toFixed(3),lat:+engine.view.lat.toFixed(3),z:+(engine.view.s/engine.h).toFixed(4),p:+engine.view.pitch.toFixed(1)}:null;
  function follow(p){
    if(!engine||!live||![p.lon,p.lat,p.z,p.p].every(Number.isFinite))return;
    goal={lon:p.lon,lat:clamp(p.lat,-80,84),s:clamp(p.z,.4,80)*engine.h,pitch:clamp(p.p,0,60)};
    if(monitor||calm.matches){engine.set(goal);return;}
    if(!chase)chase=requestAnimationFrame(step);
  }
  function step(){
    chase=0;if(!goal||!live)return;
    const v=engine.view,k=.2;let d=goal.lon-v.lon;d-=360*Math.round(d/360);
    const next={lon:v.lon+d*k,lat:v.lat+(goal.lat-v.lat)*k,s:v.s*Math.pow(goal.s/v.s,k),pitch:v.pitch+(goal.pitch-v.pitch)*k};
    engine.set(next);
    if(Math.abs(d)*v.s*RAD+Math.abs(goal.lat-v.lat)*v.s*RAD+Math.abs(goal.s/v.s-1)*200>.6)chase=requestAnimationFrame(step);else goal=null;
  }
  /* Miniaturen på telefonen viser det samme stop uden bevægelse. */
  function filmAt(i,list){
    if(!monitor||i===at)return;
    if(i<0){at=-1;close();return;}
    stops=list||[];
    if(at<0){busy=true;sky.className='on film';const e=klode();if(e){e.mount(map);e.resize();}}
    sky.classList.toggle('end',i>=stops.length);
    filmStep(i);
  }
  return {
    klode,wanted,store,travel,finish,lobby,visit,film,filmStop,filmSkip,filmAt,geography,leave,handle,nudge,follow,pose,
    get at(){return at;},get stops(){return stops;},
    get able(){return able();},get flying(){return busy&&at<0;},get dest(){return busy&&at<0?dest:null;},
    get calm(){return off||!!engine?.slow;},set calm(v){off=!!v;try{localStorage.setItem(FLY,off?'0':'1');}catch{}if(!off)engine?.fresh();}
  };
};
