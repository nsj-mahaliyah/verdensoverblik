window.setupRemote = function(sb){
  const {token,open,valid}=meetingLink;
  const $=s=>document.querySelector(s);
  const invite=location.hash.slice(5);
  const fresh=location.hash.startsWith('#par=') && valid(invite);
  let id=fresh?token():sessionStorage.getItem('vo-remote');
  if(!valid(id)) return;
  if(fresh){
    history.replaceState(null,'',location.pathname+location.search);
    sessionStorage.setItem('vo-remote',id);
  }
  $('#desk').hidden=false;
  document.body.classList.add('paired');
  $('#pairHint').hidden=true;
  const stories=window.VO.stories;
  const byId=new Map(stories.map(s=>[s.id,s]));
  const areas=Object.fromEntries(Array.from($('#regions').children,b=>[b.dataset.command,b.textContent]));
  const navigation={overblik:'Verdenskort',start:'Åbning',afslutning:'Afrunding'};
  const frame=$('#mirror iframe');
  let current=null, tab='stage', filter='', started=0, revision=0, lastFrame='';
  let staged=null;
  const modes=voModes,SOLVE=voLens('Løsning');
  function choose(id,lens=0,spot='',near=false){
    if(!current||!byId.has(id))return;
    if(!frame.contentWindow?.paintMonitor){
      $('#receipt').textContent='Miniaturen indlæses. Prøv igen om lidt.';
      return;
    }
    clearTimeout(receiptTimer);
    $('#receipt').textContent='';
    staged={id,lens,spot,near,from:current.since};
    if(tab!=='stage')switchTab('stage');
    reflect(current);
    scrollTo(0,0);
  }
  function cancelPreview(){
    staged=null;
    if(current)reflect(current);
  }
  $('#discard').onclick=cancelPreview;
  $('#present').onclick=()=>{
    if(!staged||staged.from!==current.since)return;
    const action={type:'present',...staged};
    send(action);
  };
  modes.forEach((label,lens)=>{
    const b=document.createElement('button');
    b.textContent=label;b.onclick=()=>{
      const selection=staged||current;
      choose(selection.id,lens,lens===2?selection.spot:'',lens===2&&!!selection.near);
    };
    $('#views').append(b);
  });
  $('#near').onclick=()=>choose(staged.id,2,staged.spot,true);
  $('#far').onclick=()=>choose(staged.id,2,staged.spot,false);
  document.querySelectorAll('[data-min]').forEach(b=>b.onclick=()=>send({type:'timer',minutes:Number(b.dataset.min)}));
  for(const [iso,[name]] of Object.entries(voPlaces).sort((a,b)=>a[1][0].localeCompare(b[1][0],'da'))){
    if(iso!=='world')$('#geoSpot').add(new Option(name,iso));
  }
  $('#geoSpot').onchange=e=>choose((staged||current).id,2,e.target.value,!!e.target.value);
  $('#beginMeeting').onclick=()=>send({type:'overblik'});
  function enlarge(on){
    document.body.classList.toggle('enlarged',on);
    const button=$('#expandPreview');
    button.setAttribute('aria-expanded',String(on));
    button.setAttribute('aria-label',on?'Luk forstørrelse':'Forstør forhåndsvisning');
    button.textContent=on?'×':'⤢';
    resize();
  }
  $('#expandPreview').onclick=()=>enlarge(!document.body.classList.contains('enlarged'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')enlarge(false);});
  function resize(){
    const width=$('#mirror').clientWidth;
    if(width)frame.style.transform='scale('+width/1280+')';
  }
  new ResizeObserver(resize).observe($('#mirror'));
  function renderFrame(){
    if(!current||tab!=='stage'||!frame.contentWindow?.paintMonitor)return;
    const model=staged?{...current,...staged,view:'story',question:null,overlay:'',banner:'',poll:null,slide:null,pose:null,film:-1,sal:{...current.sal,talk:null,...(staged.id===current.id?{}:{on:false,options:[],first:[],now:[],n:0,step:''})}}:{...current,pose:Date.now()<holdPose?null:current.pose};
    const key=JSON.stringify({...model,elapsed:0,now:0});
    if(key===lastFrame)return;
    lastFrame=key;
    frame.contentWindow.paintMonitor(model);
  }
  frame.onload=()=>{lastFrame='';resize();renderFrame();};
  frame.src='index.html?monitor';
  function switchTab(name){
    if(name!=='stage'&&staged)cancelPreview();
    if(name!=='stage')enlarge(false);
    tab=name;
    document.body.dataset.tab=name;
    for(const t of ['stage','library','editor'])$('#'+t).hidden=t!==name;
    document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===name)));
    if(name==='editor')$('#editor').open=true;
    if(name==='library')catalog();
    scrollTo(0,0);
    resize();renderFrame();
  }
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
  const seen=new Set();
  /* ── aftenens rute ── */
  function setRute(ids){send({type:'rute',ids});}
  function paintRute(){
    const ids=current?.rute||[],box=$('#rute');
    const key=ids.join()+'/'+(current?.id||'')+'/'+[...seen].join();
    if(box.dataset.key===key)return;
    box.dataset.key=key;
    box.replaceChildren();
    ids.forEach((id,i)=>{
      const row=document.createElement('li');
      row.className=current.id===id&&current.view==='story'?'on':seen.has(id)?'done':'';
      row.innerHTML='<b></b><button data-r="up" aria-label="Flyt op">↑</button><button data-r="ned" aria-label="Flyt ned">↓</button><button data-r="fjern" aria-label="Fjern fra ruten">×</button>';
      row.querySelector('b').textContent=(i+1)+'. '+byId.get(id).title;
      row.querySelector('[data-r=up]').disabled=!i;
      row.querySelector('[data-r=ned]').disabled=i===ids.length-1;
      row.onclick=e=>{
        const what=e.target.closest('[data-r]')?.dataset.r,next=[...ids];
        if(!what)return choose(id);
        next.splice(i,1);
        if(what!=='fjern')next.splice(i+(what==='up'?-1:1),0,id);
        setRute(next);
      };
      box.append(row);
    });
    $('#ruteEmpty').hidden=!!ids.length;
    $('#ruteTools').hidden=!ids.length;
    $('#ruteCount').textContent=ids.length?ids.length+(ids.length===1?' sag':' sager'):'';
  }
  $('#ruteClear').onclick=()=>setRute([]);
  $('#ruteVotes').onclick=()=>{
    const votes=current?.poll?.votes||lastVotes;
    if(!votes||!Object.values(votes).some(Boolean)){$('#receipt').textContent='Vis afstemningen på skærmen først.';clearTimeout(receiptTimer);receiptTimer=setTimeout(()=>$('#receipt').textContent='',2600);return;}
    setRute([...current.rute].sort((a,b)=>(votes[b]||0)-(votes[a]||0)));
  };
  let lastVotes=null;
  function markRows(){
    for(const row of document.querySelectorAll('.pick')){
      const on=current?.view==='story'&&current.id===row.dataset.story&&!current.overlay;
      row.classList.toggle('active',on);
      row.querySelector('small').textContent=areas[byId.get(row.dataset.story).cat]+(on?' · På skærmen':seen.has(row.dataset.story)?' · Vist':'');
    }
    $('#progress').textContent=seen.size+' af '+stories.length+' vist';
    for(const b of document.querySelectorAll('.addRute')){const on=(current?.rute||[]).includes(b.closest('.pick').dataset.story);b.textContent=on?'Fjern fra ruten':'Tilføj til ruten';b.classList.toggle('on',on);}
    paintRute();
  }
  function catalog(){
    const q=$('#find').value.trim().toLocaleLowerCase('da');
    const list=$('#list');
    list.replaceChildren();
    for(const s of stories){
      if(filter && s.cat!==filter)continue;
      if(![s.title,s.what,s.source,areas[s.cat],...s.background].join(' ').toLocaleLowerCase('da').includes(q))continue;
      const row=document.createElement('details');
      row.className='pick';row.dataset.story=s.id;
      row.innerHTML='<summary><img alt=""><span><small></small><strong></strong></span></summary><p></p><div class="pad three"><button>Til kladde</button><button class="addRute"></button><button class="pri">Se privat</button></div>';
      row.querySelector('img').src='img/sm/'+s.img;
      row.querySelector('strong').textContent=s.title;
      row.querySelector('p').textContent=s.what;
      row.querySelector('button').onclick=()=>prepare(s.id);
      row.querySelector('.pri').onclick=()=>choose(s.id);
      row.querySelector('.addRute').onclick=()=>{const ids=current?.rute||[];setRute(ids.includes(s.id)?ids.filter(x=>x!==s.id):[...ids,s.id]);};
      list.append(row);
    }
    if(!list.children.length)list.textContent='Ingen sager fundet. Prøv et andet ord eller område.';
    markRows();
  }
  for(const [key,name] of [['','Alle'],...Object.entries(areas)]){
    const button=document.createElement('button');
    button.textContent=name;button.setAttribute('aria-pressed',String(key===''));
    button.onclick=()=>{
      filter=key;
      for(const b of $('#filters').children)b.setAttribute('aria-pressed',String(b===button));
      catalog();
    };
    $('#filters').append(button);
  }
  $('#find').oninput=catalog;
  function clock(){
    const seconds=Math.max(0,Math.floor((Date.now()-started)/1000));
    if(started && $('#connection').classList.contains('ready'))$('#duration').textContent=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
  }
  setInterval(clock,1000);
  function speaker(m,story){
    const notes=$('#notes');
    const data=$('#points');
    const key=[m.view,m.id,m.overlay==='snak'?'':m.overlay,JSON.stringify(m.poll),JSON.stringify(m.question)].join('/');
    if(notes.dataset.key===key)return;
    const keepOpen=notes.open && notes.dataset.story===m.id;
    notes.dataset.key=key;
    notes.dataset.story=m.id||'';
    notes.open=keepOpen;
    data.replaceChildren();
    function point(label,body){
      if(!body)return;
      const title=document.createElement('h3');
      const text=document.createElement('p');
      title.textContent=label;text.textContent=body;
      data.append(title,text);
    }
    if(m.question){
      point(m.question.topic,m.question.question);
      point('Situation',m.question.situation);
      point('Baggrund',m.question.background);
      point('Kilde',m.question.source);
    }else if((!m.overlay||m.overlay==='snak') && story){
      point('Til debat',story.debate);
      if(story.poll?.proof)point('Svarene og deres bevis',story.poll.options.map((o,i)=>'• '+o+'\n'+story.poll.proof[i].t+' ('+story.poll.proof[i].by+')').join('\n'));
      point('Hvad skete der?',story.what);
      point('Baggrund',story.background.map(x=>'• '+x).join('\n'));
      if(story.effects)point('Konsekvenser',story.effects.map(x=>'• '+x.k+': '+x.t).join('\n'));
      if(story.islam.quote){
        const q=story.islam.quote;
        point('Problemet',story.islam.problem);
        point('Løsningen',story.islam.solution);
        point('Citat',q.da+'\n'+q.by+(q.note?' · '+q.note:''));
      }
      point('Spørgsmål til perspektivet',story.islam.question||story.debate);
      const verse=window.voAyah?.(story.islam.ref);
      point('Vers',verse?verse.sura+' '+verse.ref+'\n'+verse.da:story.islam.ref);
      const a=document.createElement('a');
      a.href=story.url;a.target='_blank';a.rel='noopener noreferrer';
      a.textContent='Læs kilden hos '+story.source;
      data.append(a);
    }else if(!m.overlay && m.poll){
      const ranking=VO.top5.map(x=>byId.get(x.id)).sort((a,b)=>(m.poll.votes[b.id]||0)-(m.poll.votes[a.id]||0));
      for(const s of ranking){
        const b=document.createElement('button');
        b.textContent=(m.poll.votes[s.id]||0)+' · '+s.title;
        b.onclick=()=>choose(s.id);
        data.append(b);
      }
    }
    notes.hidden=!data.children.length;
    notes.querySelector('summary').textContent=m.question?'Læs spørgsmålet':m.poll?'Stemmer · vælg en sag':'Talepunkter · kun på telefonen';
  }
  function reflect(m){
    const changed=current?.since!==m.since;
    if(staged&&staged.from!==m.since){
      staged=null;
      if(!pending){
        $('#receipt').textContent='Storskærmen er skiftet. Forhåndsvisning lukket.';
        clearTimeout(receiptTimer);
        receiptTimer=setTimeout(()=>$('#receipt').textContent='',3500);
      }
    }
    current=m;
    if(m.poll)lastVotes=m.poll.votes;
    if(changed)started=Date.now()-m.elapsed*1000;
    for(const key of m.viewed)seen.add(key);
    const story=byId.get(m.id);
    const overlay=m.overlay||m.banner;
    const detail=m.question?(m.question.situation||m.question.background||m.question.source?'Med baggrund':'Kun spørgsmål'):'';
    const label=({blank:'Skærmen er sort',pause:'Pause',qr:'QR-kode til salen',film:'Månedens rejse',snak:'Sidemandssnak',question:detail})[m.overlay]||
      (m.banner?'Spørgsmål i banner':story?areas[story.cat]+'  ·  Sag '+(m.position+1)+' af '+m.count:window.VO.month);
    $('#context').textContent=label;
    if(changed)$('#nowTitle').textContent=$('#currentTitle').textContent=m.title;
    if(m.poll && !overlay){
      const count=Object.values(m.poll.votes).reduce((a,b)=>a+b,0);
      $('#context').textContent=m.poll.status+' · '+count+(count===1?' stemme':' stemmer');
    }
    $('#showPoll').hidden=!!m.poll&&!overlay;
    $('#pollTools').hidden=!$('#showPoll').hidden && $('#pollTools').dataset.open!=='true';
    $('#spinHint').hidden=!!staged||m.view!=='story'||m.lens!==2||!!m.overlay;
    $('#resume').hidden=!overlay;
    $('#resume').textContent=m.overlay==='blank'?'Tænd skærmen':['qr','pause','film'].includes(m.overlay)?'Fortsæt præsentationen':m.overlay==='snak'?'Afslut sidemandssnak':'Tilbage til '+m.base;
    const choice=staged||m;
    const draft=staged&&byId.get(staged.id);
    if(!staged&&document.body.classList.contains('enlarged'))enlarge(false);
    document.body.classList.toggle('review',!!staged);
    $('#monitorMode').textContent=staged?'PRIVAT FORHÅNDSVISNING':'PÅ STORSKÆRMEN';
    $('#takeControls').hidden=$('#privateInfo').hidden=!staged;
    $('#zoomChoice').hidden=choice.lens!==2;
    $('#near').setAttribute('aria-pressed',String(!!choice.near));
    $('#far').setAttribute('aria-pressed',String(!choice.near));
    if(staged){
      $('#takeName').textContent=modes[choice.lens]+' · '+draft.title;
      $('#takeText').textContent={Foto:draft.photo.title,Geografi:choice.spot?voPlaces[choice.spot][0]:draft.actors.map(x=>voPlaces[x][0]).join(' · '),Tidslinje:draft.what,'Nøgletal':draft.stat.v+' '+draft.stat.l,'Aktører':draft.follow,Konsekvenser:draft.effects?.map(x=>x.t).join(' '),Perspektiv:draft.islam.question,'Løsning':draft.islam.problem,Kilder:draft.source,Salen:draft.poll?.q}[modes[choice.lens]]||draft.debate;
    }
    $('#views').hidden=!staged&&(!story||!!overlay);
    if(story&&!overlay)$('#context').textContent+=' · '+modes[m.lens];
    $('#geoSpot').hidden=$('#views').hidden||choice.lens!==2;
    $('#geoSpot').value=choice.spot||'';
    $('#lobbyControls').hidden=m.view!=='intro'||!!overlay;
    $('#transport').hidden=!!overlay||m.view==='intro';
    const shownStory=draft||story;
    Array.from($('#views').children).forEach((b,i)=>{b.setAttribute('aria-pressed',String(choice.lens===i));b.hidden=!!shownStory&&!voHas(shownStory,i);});
    $('#solveNow').hidden=!!staged||!story||!!overlay||m.lens!==SOLVE||!!m.solved;
    $('[data-command=prev]').disabled=!m.prev;
    $('#nextTitle').textContent=byId.get(m.next)?.title||navigation[m.next]||'';
    $('#discuss').hidden=!story||!!overlay;
    document.querySelectorAll('#shortcuts button').forEach(b=>{
      const key=b.dataset.command;
      b.classList.toggle('active',key===m.overlay||(!overlay&&m.view==='home'&&key==='overblik'));
    });
    hall(m,story);
    speaker(m,story);
    if(changed||$('#rute').dataset.key===undefined||(m.rute||[]).join()!==ruteKey){ruteKey=(m.rute||[]).join();markRows();}
    renderFrame();
    clock();
  }
  let ruteKey='';
  /* ── salen: kun taleren ser fordelingen, før svarene vises ── */
  let talkEnd=0;
  function hall(m,story){
    const x=m.sal,on=story&&x?.options?.length&&(!m.overlay||m.overlay==='snak');
    $('#hallCard').hidden=!on||!!staged;
    $('#talkCard').hidden=!!staged||m.view==='intro'||(!!m.overlay&&m.overlay!=='snak'&&m.overlay!=='question');
    talkEnd=x?.talk?Date.now()+Math.max(0,x.talk.end-m.now):0;
    $('#talkStart').hidden=!!x?.talk;$('#talkRun').hidden=!x?.talk;
    $('#calm').checked=!m.calm;$('#front').checked=!!m.forside;$('#trial').checked=!!m.trial;
    $('#copyReport').hidden=!x?.report;
    if(m.reportText&&wantReport){wantReport=false;copy(m.reportText);}
    talkClock();
    if(!on)return;
    $('#hallJoined').textContent=x.joined===1?'1 telefon er med':x.joined+' telefoner er med';
    $('#hallQ').textContent=story.poll?.q||'';
    const total=x.now.reduce((a,b)=>a+b,0),bars=$('#hallBars');
    if(bars.children.length!==x.options.length||bars.dataset.id!==m.id){
      bars.dataset.id=m.id;
      bars.replaceChildren(...x.options.map(o=>{const n=document.createElement('div');n.innerHTML='<i></i><span></span><b></b>';n.querySelector('span').textContent=o;return n;}));
    }
    x.now.forEach((n,i)=>{const row=bars.children[i],was=x.first[i];row.style.setProperty('--w',(total?n/total*100:0)+'%');row.querySelector('b').textContent=x.phase&&(x.open||x.shown)?was+' → '+n:n;});
    $('#hallNote').textContent=!x.on?'Svarene er anonyme og skjulte, til du viser dem.':x.open?x.n+(x.n===1?' svar':' svar')+' · kun du kan se fordelingen':x.shown?(x.phase?(x.moved.changed+' af '+x.moved.both+' skiftede mening'):x.n+' svar er vist på skærmen'):'Lukket';
    const b=$('#hallNext');b.textContent=x.step||'Færdig med denne sag';b.disabled=!x.step;
    $('#hallReset').hidden=!x.on;
    $('#hallLive').hidden=m.lens===voLens('Salen');
  }
  function talkClock(){
    if(!talkEnd)return;
    const s=Math.max(0,Math.ceil((talkEnd-Date.now())/1000));
    $('#talkLeft').textContent=s?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'Tiden er gået';
    if(!s&&!talkRang){talkRang=true;try{navigator.vibrate?.([120,80,120]);}catch{}}
    if(s)talkRang=false;
  }
  let talkRang=false,wantReport=false;
  setInterval(talkClock,500);
  $('#solveNow').onclick=()=>send({type:'vis'});
  $('#hallNext').onclick=()=>send({type:'sal',do:'next'});
  $('#hallLive').onclick=()=>send({type:'sal',do:'show'});
  $('#hallReset').onclick=()=>{if(confirm('Slet salens svar på denne sag og begynd forfra?'))send({type:'sal',do:'reset'});};
  document.querySelectorAll('[data-snak]').forEach(b=>b.onclick=()=>send({type:'snak',minutes:Number(b.dataset.snak)}));
  $('#talkMore').onclick=()=>send({type:'snak',add:1});
  $('#talkStop').onclick=()=>send({type:'snak',minutes:0});
  $('#calm').onchange=e=>send({type:'calm',on:!e.target.checked});
  $('#front').onchange=e=>send({type:'forside',on:e.target.checked});
  $('#trial').onchange=e=>send({type:'trial',on:e.target.checked});
  $('#copyReport').onclick=()=>{wantReport=true;send({type:'report'});};
  async function copy(text){
    try{await navigator.clipboard.writeText(text);$('#receipt').textContent='Aftenens svar er kopieret';}
    catch{const box=$('#reportText');box.hidden=false;box.value=text;box.select();$('#receipt').textContent='Markér og kopiér teksten';}
    clearTimeout(receiptTimer);receiptTimer=setTimeout(()=>$('#receipt').textContent='',2600);
  }
  /* ── pegepind og klode: træk på miniaturen ── */
  const touch=$('#touch');let peg=false,sentAt=0,queued=null,holdPose=0;const fingers=new Map();let span=0;
  const pace=meetingLink.local?40:95;
  function stream(message){
    queued=message;
    const wait=pace-(Date.now()-sentAt);
    if(wait<=0)flush();else if(!stream.t)stream.t=setTimeout(flush,wait);
  }
  function flush(){clearTimeout(stream.t);stream.t=0;if(!queued)return;sentAt=Date.now();control.send(queued);queued=null;}
  function pegMode(on){peg=on;$('#peger').setAttribute('aria-pressed',String(on));$('#mirror').classList.toggle('pegger',on);if(!on)stream({point:null});}
  $('#peger').onclick=()=>pegMode(!peg);
  const globe=()=>frame.contentWindow?.voApp?.rejse,spinning=()=>!peg&&!staged&&current?.view==='story'&&current.lens===2&&!current.overlay;
  touch.addEventListener('pointerdown',e=>{if(!peg&&!spinning())return;touch.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY]);span=0;moveTo(e);});
  touch.addEventListener('pointermove',e=>{if(fingers.has(e.pointerId))moveTo(e);});
  for(const type of ['pointerup','pointercancel'])touch.addEventListener(type,e=>{if(!fingers.delete(e.pointerId))return;span=0;if(peg&&!fingers.size)stream({point:null});});
  function moveTo(e){
    const r=touch.getBoundingClientRect(),old=fingers.get(e.pointerId);
    if(peg){fingers.set(e.pointerId,[e.clientX,e.clientY]);stream({point:{x:+((e.clientX-r.left)/r.width).toFixed(4),y:+((e.clientY-r.top)/r.height).toFixed(4)}});return;}
    const g=globe();fingers.set(e.pointerId,[e.clientX,e.clientY]);
    if(!g||!spinning())return;
    const k=1280/r.width;
    if(fingers.size===2){const [a,b]=[...fingers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(span)g.nudge(0,0,d/span);span=d;}
    else g.nudge((e.clientX-old[0])*k,(e.clientY-old[1])*k,1);
    holdPose=Date.now()+1500;
    const p=g.pose();if(p)stream({pose:p});
  }
  switchTab('stage');
  $('#discuss').onclick=()=>prepare(current.id);
  function prepare(key){
    if(read().question && !confirm('Erstat den nuværende kladde med sagens debatspørgsmål?'))return;
    delete $('#question').dataset.custom;
    $('#storyChoice').value=key;
    $('#storyChoice').onchange({target:$('#storyChoice')});
    switchTab('editor');
  }
  const status=$('#connection');
  const deck=$('#controls');
  let last=0, seq=Date.now(), pending=0, request, requestTimer, receiptTimer;
  function paint(){
    const connected=Date.now()-last<7500;
    status.classList.toggle('ready',connected);
    if(!connected) status.textContent=last?'Forbindelsen afbrudt · prøver igen …':'Godkend '+id.slice(0,8).toUpperCase()+' på computeren';
    if(connected)status.textContent='Forbundet';
    if(!connected&&document.body.classList.contains('enlarged'))enlarge(false);
    deck.disabled=!connected;
    document.body.classList.toggle('lost',!connected);
    $('#nowLabel').textContent=connected?'På storskærmen':'Sidst bekræftet';
    if(pending && Date.now()-pending>3500){
      $('#receipt').textContent='Ingen bekræftelse. Tjek skærmen og prøv igen.';
      receiptTimer=setTimeout(()=>$('#receipt').textContent='',4500);
      pending=0;
    }
  }
  const control=open(id,sb,msg=>{
    if(!msg?.state || msg.revision<=revision)return;
    revision=msg.revision;
    if(request){request.close();request=null;clearInterval(requestTimer);}
    last=Date.now();
    reflect(msg.state);
    seq=Math.max(seq,msg.seq||0);
    if(pending && msg.seq===seq){
      const same=staged&&current.view==='story'&&current.id===staged.id&&current.lens===staged.lens&&current.spot===staged.spot&&!!current.near===staged.near&&!current.overlay;
      if(same)cancelPreview();
      pending=0;$('#receipt').textContent=staged?'Kontrollér skærmen':'Skærmen er opdateret';
      receiptTimer=setTimeout(()=>$('#receipt').textContent='',1250);}
    paint();
  });
  if(fresh){
    request=open(invite,sb,()=>{});
    requestTimer=setInterval(()=>request?.send({request:id}),1000);
    setTimeout(()=>{clearInterval(requestTimer);request?.close();request=null;},120000);
  }
  setInterval(()=>{control.send({ping:true});paint();},2500);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){paint();control.send({ping:true});}});
  paint();
  for(const s of stories) $('#storyChoice').add(new Option(s.title,s.id));
  const fields=['topic','place','question','situation','background','source'];
  const read=()=>Object.fromEntries(fields.map(k=>[k,$('#'+k).value.trim()]));
  function preview(){
    const draft=read();
    $('#draft').textContent=[draft.topic,draft.place].filter(Boolean).join('   /   ');
    $('#draftQ').textContent=draft.question||'Dit spørgsmål vises her';
    $('#draftText').textContent=[draft.situation,draft.background,draft.source].filter(Boolean).join('\n\n');
    $('#only').disabled=!draft.question;
    $('#full').disabled=!draft.question || !(draft.situation||draft.background||draft.source);
    sessionStorage.setItem('vo-draft-'+window.VO.pollId,JSON.stringify(draft));
  }
  function fill(data){
    for(const k of fields) $('#'+k).value=data[k]|| (k==='topic'?'Åbent spørgsmål':'');
    preview();
  }
  fill(JSON.parse(sessionStorage.getItem('vo-draft-'+window.VO.pollId)||'{}'));
  if(read().question) $('#question').dataset.custom='1';
  $('#editor').oninput=preview;
  $('#clear').onclick=()=>{
    fill({});
    delete $('#question').dataset.custom;
    $('#storyChoice').value='';
    $('#showStory').disabled=true;
  };
  $('#storyChoice').onchange=e=>{
    const s=stories.find(x=>x.id===e.target.value);
    $('#showStory').disabled=!s;
    if(!s) return;
    const iso=(s.cat==='lokalt'?'local':s.id==='letland'?'428':null)||s.actors?.find(a=>window.voPlaces[a]);
    fill({topic:'Politik',place:window.voPlaces[iso]?.[0],question:($('#question').dataset.custom && read().question)||s.debate,
      situation:s.what,background:s.background.join(' '),source:s.source});
  };
  $('#question').oninput=()=>{$('#question').dataset.custom='1';};
  document.addEventListener('click',e=>{
    const pick=e.target.closest('[data-prepare]');
    if(pick){
      if(read().question && !confirm('Erstat den nuværende kladde med spørgsmålet fra salen?'))return;
      $('#storyChoice').value='';
      $('#showStory').disabled=true;
      fill({question:pick.closest('.q').querySelector('p').textContent});
      $('#question').dataset.custom='1';
      switchTab('editor');
    }
  });
  function send(action){
    if(deck.disabled) return;
    clearTimeout(receiptTimer);
    pending=Date.now();
    $('#receipt').textContent='Sender …';
    control.send({seq:++seq,action});
  }
  deck.onclick=e=>{
    const b=e.target.closest('[data-command]');
    if(b){
      const key=b.dataset.command;
      if((key==='next'||key==='prev')&&byId.has(current[key])){choose(current[key]);return;}
      send({type:current?.overlay===key||(key==='film'&&current?.film>=0)?'return':key});
      if(b.closest('.extra')){$('.extra').open=false;scrollTo(0,0);}
    }
  };
  $('#showStory').onclick=()=>choose($('#storyChoice').value);
  $('#full').onclick=()=>send({type:'question',...read()});
  $('#only').onclick=()=>{
    const {topic,place,question}=read();
    send({type:'question',topic,place,question});
  };
};
