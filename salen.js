/* Salen på storskærmen: anonyme svar før og efter debatten, sidemandssnak og prøvesal.
   Hver telefon er én lysprik. Svarene ligger kun på denne computer (localStorage) og ikke i databasen.
   Spørgsmål, svarmuligheder og beviset for hvert svar står i data.js under poll:{q,options,proof}. */
window.createSal=({D,byId,esc,monitor,client,describe})=>{
  const $=s=>document.querySelector(s);
  const KEY='vo-sal-'+(D.pollId||D.month),HOURS=14,COLORS=['#5fe6b6','#f3c96f','#86aeff','#ff9076','#d59bff'];
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const name=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('');
  const options=id=>byId[id]?.poll?.options||[];
  const question=id=>byId[id]?.poll?.q||byId[id]?.debate||'';
  const proof=(id,i)=>{const p=byId[id]?.poll?.proof?.[i];return p?`<p class="salProof">${esc(p.t)}<cite>${esc(p.by)}</cite></p>`:'';};
  let room='',joined=new Set(),book={},hall={id:'',phase:0,open:false,shown:false},talk=null,trial=false,online=false;

  /* ── gem på computeren, så en genindlæsning ikke koster svarene ── */
  function save(){
    if(monitor)return;
    const plain=Object.fromEntries(Object.entries(book).map(([id,rounds])=>[id,rounds.map(m=>[...m])]));
    try{localStorage.setItem(KEY,JSON.stringify({room,at:Date.now(),joined:[...joined],book:plain,hall}));}catch{}
  }
  (function(){
    if(monitor)return;
    let old=null;try{old=JSON.parse(localStorage.getItem(KEY));}catch{}
    if(old&&/^[a-z0-9]{10}$/.test(old.room)&&Date.now()-old.at<HOURS*36e5){
      room=old.room;joined=new Set((old.joined||[]).filter(d=>!d.startsWith('0')));
      for(const [id,rounds] of Object.entries(old.book||{}))if(byId[id])book[id]=[0,1].map(i=>new Map((rounds[i]||[]).filter(([d])=>!d.startsWith('0'))));
      if(old.hall&&byId[old.hall.id])hall={...hall,...old.hall};
    }else room=name(10);
    save();
  })();
  const rounds=id=>book[id]||(book[id]=[new Map(),new Map()]);
  const count=(id,phase)=>{const n=options(id).map(()=>0);for(const c of rounds(id)[phase].values())if(c in n)n[c]++;return n;};
  function moved(id){
    const [a,b]=rounds(id);let both=0,changed=0;
    for(const [d,c] of b)if(a.has(d)){both++;if(a.get(d)!==c)changed++;}
    return {both,changed};
  }

  /* ── forbindelsen til telefonerne ── */
  let up=null,sent='',seq=0,last=0,owed=false;
  function message(){
    const m=describe(),{id,phase,open,shown}=hall,here=m.view==='story'&&m.id===id;
    return {v:m.view,id:m.id||'',o:m.overlay||'',
      sal:id&&here?{id,p:phase,open,shown,n:rounds(id)[phase].size,res:shown?count(id,phase):null}:null,
      snak:talk?{left:Math.max(0,talk.end-Date.now()),len:talk.len}:null};
  }
  function tell(){
    if(monitor||!up||!online||!joined.size)return;
    const m=message(),key=JSON.stringify({...m,snak:m.snak&&talk.end,sal:m.sal&&{...m.sal,n:0}}),now=Date.now();
    const changed=key!==sent;
    // Én besked til salen tæller som én pr. telefon, og gratisplanen tåler 100 i sekundet. Derfor venter en stor sal lidt længere på nyankomne.
    if(!(changed&&now-last>350)&&!(owed&&now-last>Math.max(3000,joined.size*40))&&now-last<25000)return;
    sent=key;last=now;owed=false;
    meetingLink.post('ned-'+room,{...m,k:++seq,at:now}).catch(()=>{});
  }
  function receive(m){
    if(!m||typeof m.d!=='string'||!/^[a-z0-9]{16}$/.test(m.d)||m.d.startsWith('0'))return;
    if(m.t==='hej'){owed=true;join(m.d);}
    else if(m.t==='svar'&&m.id===hall.id&&m.p===hall.phase&&record(m.d,m.c))join(m.d);
  }
  function join(d){if(!joined.has(d)&&joined.size<900){joined.add(d);save();refresh();}}
  function record(d,c){
    if(!hall.open||!Number.isInteger(c)||c<0||c>=options(hall.id).length)return false;
    const now=rounds(hall.id)[hall.phase];
    if(now.size>=900&&!now.has(d))return false;
    if(now.get(d)!==c){now.set(d,c);save();refresh();}
    return true;
  }
  function connect(){
    if(monitor||up||innerWidth<=700)return;          // kun storskærmen er vært
    const sb=meetingLink.near?null:client();
    if(!meetingLink.near&&!sb)return;
    try{up=meetingLink.open('op-'+room,sb,receive,ok=>{online=ok;owed=true;refresh();},meetingLink.near);}catch{}
  }
  if(!monitor){setTimeout(connect,900);setInterval(tell,200);}

  /* ── trinene: åbn, vis, spørg igen, vis hvem der flyttede sig ── */
  function start(id){
    if(!options(id).length)return false;
    if(hall.id!==id||!rounds(id)[0].size)hall={id,phase:0,open:true,shown:false};
    else hall={...hall,open:true,shown:false};
    after();return true;
  }
  function reveal(){if(!hall.id)return;hall={...hall,open:false,shown:true};after();}
  function again(){if(!hall.id)return;hall={...hall,phase:1,open:true,shown:false};after();}
  function reset(id=hall.id){if(!id)return;delete book[id];hall={id:'',phase:0,open:false,shown:false};after();}
  function after(){save();refresh(true);if(trial)rehearseAnswers();}
  function next(id){
    if(!id)return;
    if(hall.id!==id)return start(id);
    if(hall.open)return reveal();
    if(hall.shown&&!hall.phase)return again();
    if(!hall.shown)return start(id);
  }
  const step=id=>!options(id).length?'':hall.id!==id||(!hall.open&&!hall.shown)?'Åbn for svar':hall.open?(hall.phase?'Vis, hvor mange der flyttede sig':'Vis svarene'):hall.phase?'':'Spørg igen efter debatten';

  /* ── prøvesal: 36 opdigtede telefoner, så forløbet kan øves ── */
  let actors=[];
  function rehearse(on){
    if(monitor||trial===!!on)return;
    trial=!!on;actors.forEach(clearTimeout);actors=[];
    if(trial){for(let i=0;i<36;i++)joined.add('0'+String(i).padStart(15,'0'));rehearseAnswers();}
    else{
      joined=new Set([...joined].filter(d=>!d.startsWith('0')));
      for(const r of Object.values(book))for(const m of r)for(const d of [...m.keys()])if(d.startsWith('0'))m.delete(d);
      if(hall.id&&!rounds(hall.id).some(m=>m.size))hall={id:'',phase:0,open:false,shown:false};
      save();
    }
    refresh(true);
  }
  function rehearseAnswers(){
    actors.forEach(clearTimeout);actors=[];
    if(!trial||!hall.open)return;
    const {id,phase}=hall,n=options(id).length,lean=[.42,.27,.19,.12];
    for(let i=0;i<36;i++)actors.push(setTimeout(()=>{
      if(!trial||hall.id!==id||hall.phase!==phase||!hall.open)return;
      const d='0'+String(i).padStart(15,'0'),before=rounds(id)[0].get(d);
      let c;const r=Math.random();
      if(phase&&before!==undefined&&r<.70)c=before;
      else if(phase)c=Math.random()<.55?1%n:Math.floor(Math.random()*n);
      else{let t=0;c=n-1;for(let k=0;k<n;k++){t+=lean[k]||.1;if(r<t){c=k;break;}}}
      record(d,c);
    },500+Math.random()*6500));
  }

  /* ── visningen Salen ── */
  let view=null,mirror=null;
  function mount(root,s){
    const o=options(s.id);
    root.innerHTML=`<div class="salTop"><div class="eyebrow">Salen　 /　 ${esc(cat(s))}</div><h2>${esc(question(s.id))}</h2></div>
      <div class="salMain"><div class="salField"><canvas></canvas><div class="salNote">Hver telefon bliver til én prik</div>
        <div class="salOptions" style="--n:${o.length}">${o.map((t,i)=>`<div class="salOpt" style="--c:${COLORS[i]}"><b>${esc(t)}</b><span><em>0 %</em><small></small></span>${proof(s.id,i)}</div>`).join('')}</div></div>
        <aside class="salJoin"><div class="qrBox" data-qr></div><b>Scan og svar</b><span>Anonymt. Du kan skifte svar, så længe der er åbent.</span></aside></div>
      <div class="salFoot"><div class="salCount"><b>0</b><span></span></div><p class="salLine"></p><button class="salNext"></button></div>`;
    window.voQr?.(root);
    root.querySelector('.salNext').onclick=()=>next(s.id);
    view={root,s,swarm:swarm(root.querySelector('canvas'),o.length)};
    paint(true);
  }
  const cat=s=>window.voNames?.[s.cat]||'';
  function numbers(id){
    if(monitor&&mirror)return mirror;
    const on=hall.id===id;
    return {on,phase:on?hall.phase:0,open:on&&hall.open,shown:on&&hall.shown,joined:joined.size,trial,online:online||trial,
      first:count(id,0),now:count(id,on?hall.phase:0),n:rounds(id)[on?hall.phase:0].size,moved:moved(id),step:step(id)};
  }
  function paint(jump){
    if(!view||!view.root.isConnected){view?.swarm.stop();view=null;return;}
    const {root,s}=view,x=numbers(s.id),q=c=>root.querySelector(c),total=x.now.reduce((a,b)=>a+b,0);
    root.classList.toggle('open',x.open);root.classList.toggle('shown',x.shown);root.classList.toggle('second',x.phase===1);root.classList.toggle('idle',!x.open&&!x.shown);
    q('.salCount b').textContent=x.on||total?x.n:x.joined;
    q('.salCount span').textContent=x.on||total?(x.joined>x.n?'af '+x.joined+' ':'')+'har svaret':x.joined===1?'telefon er med':'telefoner er med';
    const best=Math.max(...x.now),tops=x.now.flatMap((n,i)=>n===best?[i]:[]),names=tops.map(i=>'»'+options(s.id)[i]+'«');
    const verdict=tops.length===1?'Flest peger på '+names[0]:tops.length===2?'Det står lige mellem '+names.join(' og '):'Salen er delt';
    q('.salLine').textContent=x.open?(x.phase?'Har debatten flyttet dig? Svar igen på telefonen.':'Svarene er skjult, til de vises for alle.')
      :x.shown?(x.phase&&x.moved.both?(x.moved.changed?x.moved.changed+' af '+x.moved.both+' har skiftet mening':'Ingen har skiftet mening'):total?verdict+(!x.phase&&byId[s.id].poll.proof?'. Nu står beviset under hvert svar.':''):'Ingen svar endnu')
      :x.online?'':'Venter på forbindelse til telefonerne …';
    const b=q('.salNext');b.textContent=x.step;b.hidden=!x.step||monitor;
    let badge=q('.salTrial');
    if(x.trial&&!badge)root.insertAdjacentHTML('beforeend','<span class="salTrial">Prøvesal · opdigtede svar</span>');else if(!x.trial)badge?.remove();
    root.querySelectorAll('.salOpt').forEach((n,i)=>{
      n.querySelector('em').textContent=total?Math.round(x.now[i]/total*100)+' %':'0 %';
      const d=x.now[i]-x.first[i];
      n.querySelector('small').textContent=x.phase&&x.shown&&d?(d>0?'+':'−')+Math.abs(d):x.now[i]===1?'1 svar':x.now[i]+' svar';
      n.classList.toggle('lead',x.shown&&total>0&&tops.includes(i));
    });
    view.swarm.update(x,s.id,jump);
  }

  /* Prikkerne. Skjulte svar samles i midten uden farve, så ingen kan se fordelingen. */
  function swarm(canvas,n){
    const ctx=canvas.getContext('2d');let dots=[],raf=0,then=0,W=0,H=0,dpr=1,state=null,trails=[];
    const glow=COLORS.concat('#d9fff1').map(c=>{const g=document.createElement('canvas');g.width=g.height=64;const x=g.getContext('2d'),r=x.createRadialGradient(32,32,2,32,32,32);
      r.addColorStop(0,'#fff');r.addColorStop(.22,c);r.addColorStop(.34,c+'cc');r.addColorStop(.5,c+'33');r.addColorStop(1,c+'00');x.fillStyle=r;x.fillRect(0,0,64,64);return g;});
    function measure(){
      const r=canvas.getBoundingClientRect(),k=canvas.offsetWidth/Math.max(1,r.width)||1;
      W=canvas.offsetWidth;H=canvas.offsetHeight;dpr=monitor?1:Math.min(2,devicePixelRatio||1);
      canvas.width=Math.max(1,W*dpr);canvas.height=Math.max(1,H*dpr);return k;
    }
    // Et nyt mål tømmer lærredet, så prikkerne tegnes igen i samme billede. Ellers blinker de væk, mens feltet skifter bredde.
    const watcher=new ResizeObserver(()=>{measure();aim();cancelAnimationFrame(raf);tick(performance.now());});watcher.observe(canvas);
    const spread=(i,r)=>{const a=i*2.399963,q=Math.sqrt(i+.35)*r*1.92;return [Math.cos(a)*q,Math.sin(a)*q];};
    function list(x,id){
      if(monitor){let k=0;return x.now.flatMap((c,i)=>Array.from({length:c},()=>({d:'m'+k++,c:i,b:i})));}
      const [a,b]=rounds(id);
      if(!x.phase)return [...a].map(([d,c])=>({d,c,b:c}));
      const all=new Map([...a].map(([d,c])=>[d,{d,c:null,b:c}]));
      for(const [d,c] of b)all.set(d,{d,c,b:a.has(d)?a.get(d):c});
      return [...all.values()];
    }
    function update(x,id,jump){
      if(!W)measure();
      const now=list(x,id),known=new Map(dots.map(p=>[p.d,p]));
      dots=now.map(o=>{const p=known.get(o.d)||{d:o.d,x:W*(.35+Math.random()*.3),y:H*1.08,vx:0,vy:0,born:1};return Object.assign(p,{c:o.c,b:o.b});});
      if(x.shown&&!state?.shown)for(const p of dots)p.wait=Math.random()*.5;   // afsløringen: prikkerne letter en efter en
      state=x;aim();
      if(jump||calm.matches||monitor)dots.forEach(p=>{p.x=p.tx;p.y=p.ty;p.vx=p.vy=0;});
      wake();
    }
    function aim(){
      if(!state||!W)return;
      const biggest=Math.max(1,...state.now,state.phase?Math.max(...state.first):0),lane=W/n;
      const r=Math.max(3.4,Math.min(H*.052,Math.min(lane*.44,H*.43)/(Math.sqrt(biggest)*1.92+1)));
      const pool=Math.max(3.4,Math.min(H*.05,H*.42/(Math.sqrt(Math.max(1,dots.length))*1.92+1)));
      const fill=Array(n+1).fill(0),old=Array(n).fill(0);trails=[];
      const at=(i,k)=>{const [dx,dy]=spread(k,r);return [lane*(i+.5)+dx,H*.52+dy];};
      for(const p of dots){
        const [sx,sy]=at(p.b,old[p.b]++);p.sx=sx;p.sy=sy;
        if(state.shown&&p.c!==null){const [x,y]=at(p.c,fill[p.c]++);p.tx=x;p.ty=y;p.r=r;p.k=p.c;p.a=1;if(state.phase&&p.c!==p.b)trails.push(p);}
        else if(state.phase&&p.c===null){p.tx=sx;p.ty=sy;p.r=r*.8;p.k=p.b;p.a=state.shown?.22:.34;}
        else{const [dx,dy]=spread(fill[n]++,pool);p.tx=W*.5+dx;p.ty=H*.46+dy;p.r=pool;p.k=COLORS.length;p.a=.95;}
      }
    }
    function wake(){if(!raf)raf=requestAnimationFrame(tick);}
    function tick(now){
      raf=0;if(!canvas.isConnected){watcher.disconnect();return;}
      const dt=Math.min(.033,(now-(then||now-16))/1000);then=now;
      const pull=state?.shown?14:26,drag=state?.shown?6.4:8.4;
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
      let busy=false;
      if(trails.length&&state.shown){
        ctx.lineCap='round';
        for(const p of trails){
          const mx=(p.sx+p.x)/2,my=Math.min(p.sy,p.y)-H*.22;
          const g=ctx.createLinearGradient(p.sx,p.sy,p.x,p.y);g.addColorStop(0,COLORS[p.b]+'10');g.addColorStop(1,COLORS[p.c]+'b0');
          ctx.strokeStyle=g;ctx.lineWidth=Math.max(1.4,p.r*.22);ctx.beginPath();ctx.moveTo(p.sx,p.sy);ctx.quadraticCurveTo(mx,my,p.x,p.y);ctx.stroke();
        }
      }
      for(const p of dots){
        if(!(calm.matches||monitor)){
          if(p.wait>0)p.wait-=dt;
          else{p.vx+=((p.tx-p.x)*pull-p.vx*drag)*dt;p.vy+=((p.ty-p.y)*pull-p.vy*drag)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}
          if(p.wait>0||Math.abs(p.vx)+Math.abs(p.vy)>1.2||Math.abs(p.tx-p.x)+Math.abs(p.ty-p.y)>.6)busy=true;
        }else{p.x=p.tx;p.y=p.ty;}
        p.show=(p.show??0)+(p.a-(p.show??0))*Math.min(1,dt*7+(calm.matches||monitor?1:0));if(Math.abs(p.a-p.show)>.01)busy=true;
        const s=p.r*4.4;ctx.globalAlpha=p.show;ctx.drawImage(glow[p.k],p.x-s/2,p.y-s/2,s,s);
      }
      ctx.globalAlpha=1;
      if(busy)wake();else then=0;
    }
    return {update,stop(){watcher.disconnect();cancelAnimationFrame(raf);}};
  }

  /* ── sidemandssnak: et spørgsmål og en nedtælling ── */
  const panel=document.createElement('section');panel.id='snak';panel.hidden=true;panel.setAttribute('aria-live','polite');
  panel.innerHTML=`<div class="snakText"><div class="kick">Vend jer mod sidemanden</div><h1></h1>
      <ol><li>Hvad hælder du til?</li><li>Hvad bygger du det på?</li><li>Hvad kunne få dig til at skifte mening?</li></ol></div>
    <div class="snakClock"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="90"/><circle class="run" cx="100" cy="100" r="90" pathLength="1"/></svg><b></b><span></span></div>
    <div class="snakEnd"><div class="qrBox" data-qr></div><p><b>Hvem vil dele, hvad I kom frem til?</b>Ræk hånden op, eller send det anonymt fra telefonen.</p></div>
    <button class="snakClose" aria-label="Afslut sidemandssnak">×</button>`;
  document.body.append(panel);
  panel.querySelector('.snakClose').onclick=()=>chat(0);
  let beat=0;
  function chat(minutes,text){
    clearInterval(beat);
    if(!minutes){talk=null;panel.hidden=true;refresh();return;}
    talk={len:minutes*60000,end:Date.now()+minutes*60000,q:String(text||'Hvad har gjort størst indtryk på jer indtil nu?').slice(0,300)};
    openChat();beat=setInterval(clock,200);clock();refresh();
  }
  function openChat(){
    const h=panel.querySelector('h1');h.textContent=talk.q;h.classList.toggle('long',talk.q.length>90);
    panel.hidden=false;window.voQr?.(panel);
  }
  function more(minutes){if(!talk)return;const now=Date.now();talk.end=Math.max(now,talk.end)+minutes*60000;talk.len=Math.max(talk.len,talk.end-now);clock();refresh();}
  function clock(){
    if(!talk)return;
    const left=Math.max(0,talk.end-Date.now()),s=Math.ceil(left/1000);
    panel.classList.toggle('over',!left);panel.classList.toggle('soon',left>0&&left<=15000);
    panel.querySelector('.snakClock b').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
    panel.querySelector('.snakClock span').textContent=left?'tilbage':'Tiden er gået';
    panel.querySelector('.run').style.strokeDashoffset=1-left/talk.len;
  }

  /* ── aftenens svar i tekst og tal ── */
  function report(){
    const rows=[];let shifts=0,asked=0;
    for(const [id,[a,b]] of Object.entries(book)){
      const real=m=>[...m].filter(([d])=>trial||!d.startsWith('0'));
      if(!real(a).length&&!real(b).length)continue;
      asked++;const m=moved(id);shifts+=m.changed;
      const line=(label,p)=>label+': '+options(id).map((o,i)=>o+' '+count(id,p)[i]).join(' · ');
      rows.push(byId[id].title,question(id),line('Før',0),...(b.size?[line('Efter',1),m.changed+' af '+m.both+' skiftede mening']:[]),'');
    }
    return {asked,shifts,joined:joined.size,text:rows.length?['Salens svar · '+D.month,joined.size+' telefoner var med','',...rows].join('\n').trim():''};
  }
  function refresh(jump){
    const n=$('#joinN');if(n&&!monitor)n.textContent=joined.size?joined.size+' er med':'Vær med';
    paint(jump===true&&calm.matches);
  }

  const self={
    options,question,mount,start,reveal,again,next,reset,rehearse,chat,more,report,step,connect,
    get room(){return room;},get talk(){return talk;},get trial(){return trial;},get panel(){return panel;},get joined(){return joined.size;},
    link(){
      const site=(window.VO_CONFIG||{}).siteUrl||new URL('.',location.href).href;
      return meetingLink.near?new URL('salen.html?lokal&sal=lokal#'+room,self.base||location.href).href:site+'salen.html#'+room;
    },
    base:'',
    /* Til telefonens miniature og talerens private tal */
    describe(id){
      const x=numbers(id),r=report();
      return {...x,room,options:options(id),report:r.text?{asked:r.asked,shifts:r.shifts,joined:r.joined}:null,talk:talk?{end:talk.end,len:talk.len,q:talk.q}:null};
    },
    reflect(m,at){                                // kun i miniaturen; at = storskærmens ur
      mirror=m;if(m?.room&&m.room!==room){room=m.room;window.voQr?.(document);}
      paint(true);
      if(m?.talk){
        talk={...m.talk,end:Date.now()+m.talk.end-at};
        if(panel.hidden||panel.querySelector('h1').textContent!==talk.q)openChat();
        clock();if(!beat)beat=setInterval(clock,500);
      }else if(talk){talk=null;clearInterval(beat);beat=0;panel.hidden=true;}
    }
  };
  return self;
};
