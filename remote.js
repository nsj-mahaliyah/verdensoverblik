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
  const jump=$('.top a');
  jump.textContent='Fra salen ↓';
  $('#month').textContent=window.VO.month;
  jump.removeAttribute('target');
  jump.onclick=e=>{
    e.preventDefault();
    ($('#login').classList.contains('hide')?$('#app'):$('#login')).scrollIntoView();
  };
  $('#login h2').textContent='Publikums spørgsmål og afstemning';
  const status=$('#connection');
  const deck=$('#controls');
  let last=0, seq=Date.now(), pending=0, request, requestTimer, receiptTimer;
  function paint(){
    const connected=Date.now()-last<8500;
    status.classList.toggle('ready',connected);
    if(!connected) status.textContent=last?'Forbindelsen afbrudt · prøver igen …':'Godkend '+id.slice(0,8).toUpperCase()+' på computeren';
    deck.disabled=!connected;
    if(pending && Date.now()-pending>3500) $('#receipt').textContent='Ingen bekræftelse. Tjek skærmen og prøv igen.';
  }
  const control=open(id,sb,msg=>{
    if(typeof msg?.status!=='string') return;
    if(request){request.close();request=null;clearInterval(requestTimer);}
    last=Date.now();
    status.textContent='På skærmen · '+msg.status;
    seq=Math.max(seq,msg.seq||0);
    if(pending && msg.seq===seq){pending=0;$('#receipt').textContent='Vist på skærmen';
      receiptTimer=setTimeout(()=>$('#receipt').textContent='',2300);}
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
  const stories=window.VO.stories;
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
      $('#storyChoice').value='';
      $('#showStory').disabled=true;
      fill({question:pick.closest('.q').querySelector('p').textContent});
      $('#question').dataset.custom='1';
      $('#editor').open=true;
      $('#editor').scrollIntoView();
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
    if(b) send({type:b.dataset.command});
  };
  $('#showStory').onclick=()=>send({type:'story',id:$('#storyChoice').value});
  $('#full').onclick=()=>send({type:'question',...read()});
  $('#only').onclick=()=>{
    const {topic,place,question}=read();
    send({type:'question',topic,place,question});
  };
};
