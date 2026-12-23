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
  const modes=['Overblik','Foto','Geografi','Tidslinje','Nøgletal','Aktører','Perspektiv','Kilder'];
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
    const model=staged?{...current,...staged,view:'story',question:null,overlay:'',banner:'',poll:null,slide:null}:current;
    const key=JSON.stringify({...model,elapsed:0});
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
  function markRows(){
    for(const row of document.querySelectorAll('.pick')){
      const on=current?.view==='story'&&current.id===row.dataset.story&&!current.overlay;
      row.classList.toggle('active',on);
      row.querySelector('small').textContent=areas[byId.get(row.dataset.story).cat]+(on?' · På skærmen':seen.has(row.dataset.story)?' · Vist':'');
    }
    $('#progress').textContent=seen.size+' af '+stories.length+' vist';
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
      row.innerHTML='<summary><img alt=""><span><small></small><strong></strong></span></summary><p></p><div class="pad"><button>Til kladde</button><button class="pri">Se privat</button></div>';
      row.querySelector('img').src='img/sm/'+s.img;
      row.querySelector('strong').textContent=s.title;
      row.querySelector('p').textContent=s.what;
      row.querySelector('button').onclick=()=>prepare(s.id);
      row.querySelector('.pri').onclick=()=>choose(s.id);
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
    const key=[m.view,m.id,m.overlay,JSON.stringify(m.poll),JSON.stringify(m.question)].join('/');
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
    }else if(!m.overlay && story){
      point('Til debat',story.debate);
      point('Hvad skete der?',story.what);
      point('Baggrund',story.background.map(x=>'• '+x).join('\n'));
      point('Islamisk refleksion',story.islam.problem+' '+story.islam.solution);
      point('Henvisning',story.islam.ref);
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
    if(changed)started=Date.now()-m.elapsed*1000;
    for(const key of m.viewed)seen.add(key);
    const story=byId.get(m.id);
    const overlay=m.overlay||m.banner;
    const detail=m.question?(m.question.situation||m.question.background||m.question.source?'Med baggrund':'Kun spørgsmål'):'';
    const label=({blank:'Skærmen er sort',pause:'Pause',qr:'Spørgsmål fra salen',question:detail})[m.overlay]||
      (m.banner?'Spørgsmål i banner':story?areas[story.cat]+'  ·  Sag '+(m.position+1)+' af '+m.count:window.VO.month);
    $('#context').textContent=label;
    if(changed)$('#nowTitle').textContent=$('#currentTitle').textContent=m.title;
    if(m.poll && !overlay){
      const count=Object.values(m.poll.votes).reduce((a,b)=>a+b,0);
      $('#context').textContent=m.poll.status+' · '+count+(count===1?' stemme':' stemmer');
    }
    $('#showPoll').hidden=!!m.poll&&!overlay;
    $('#pollTools').hidden=!$('#showPoll').hidden && $('#pollTools').dataset.open!=='true';
    $('#resume').hidden=!overlay;
    $('#resume').textContent=m.overlay==='blank'?'Tænd skærmen':m.overlay==='qr'||m.overlay==='pause'?'Fortsæt præsentationen':'Tilbage til '+m.base;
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
      $('#takeText').textContent=[draft.debate,draft.photo.title,choice.spot?voPlaces[choice.spot][0]:draft.actors.map(x=>voPlaces[x][0]).join(' · '),draft.what,draft.stat.v+' '+draft.stat.l,draft.follow,draft.islam.solution,draft.source][choice.lens];
    }
    $('#views').hidden=!staged&&(!story||!!overlay);
    if(story&&!overlay)$('#context').textContent+=' · '+modes[m.lens];
    $('#geoSpot').hidden=$('#views').hidden||choice.lens!==2;
    $('#geoSpot').value=choice.spot||'';
    $('#lobbyControls').hidden=m.view!=='intro'||!!overlay;
    $('#transport').hidden=!!overlay||m.view==='intro';
    Array.from($('#views').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(choice.lens===i)));
    $('[data-command=prev]').disabled=!m.prev;
    $('#nextTitle').textContent=byId.get(m.next)?.title||navigation[m.next]||'';
    $('#discuss').hidden=!story||!!overlay;
    document.querySelectorAll('#shortcuts button').forEach(b=>{
      const key=b.dataset.command;
      b.classList.toggle('active',key===m.overlay||(!overlay&&m.view==='home'&&key==='overblik'));
    });
    speaker(m,story);
    if(changed)markRows();
    renderFrame();
    clock();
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
      send({type:current?.overlay===key?'return':key});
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
