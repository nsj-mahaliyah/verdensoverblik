window.setupScreen = function({client,command,describe,point,pose}){
  const {local,open,valid,token}=meetingLink;
  const dialog=document.querySelector('#pair');
  const button=document.querySelector('#remote');
  const hint=dialog.querySelector('p');
  const approve=dialog.querySelector('#approve');
  const address=dialog.querySelector('select');
  const link=dialog.querySelector('a');
  let invitation,control,candidate,timer,heartbeat,last=0;
  function reset(){
    invitation?.close();
    invitation=null;
    clearTimeout(timer);
    link.hidden=approve.hidden=address.hidden=true;
    candidate=null;
  }
  function stop(){
    reset();
    control?.close();
    control=null;
    clearInterval(heartbeat);
    button.classList.remove('connected');
    button.title='Tilslut telefon';
  }
  function close(){ reset(); dialog.close(); }
  dialog.oncancel=reset;
  dialog.querySelector('#cancel').onclick=close;
  dialog.querySelector('#disconnect').onclick=()=>{stop();close();};
  approve.onclick=()=>{
    if(!candidate) return;
    const id=candidate;
    close();
    let seq=0, revision=0, sent="", lastSent=0;
    const update=(force=false)=> {
      const connected=Date.now()-last<8000;
      button.classList.toggle('connected',connected);
      button.title=connected?'Telefon tilsluttet':'Venter på telefon';
      const state=describe();
      const fingerprint=JSON.stringify({...state,elapsed:0,now:0});
      if(!force && sent===fingerprint && Date.now()-lastSent<2500)return;
      sent=fingerprint;
      lastSent=Date.now();
      control?.send({status:state.title,state,seq,revision:++revision});
    };
    last=0;
    control=open(id,client(),msg=>{
      // Pegepind og klode sendes ofte og uden kvittering.
      if(msg && 'point' in msg){ last=Date.now(); point(msg.point); return; }
      if(msg?.pose){ last=Date.now(); pose(msg.pose); return; }
      if(msg?.ping){ last=Date.now(); update(true); }
      if(Number.isSafeInteger(msg?.seq) && msg.seq>seq && msg.action){
        seq=msg.seq;
        last=Date.now();
        command(msg.action);
        requestAnimationFrame(()=>requestAnimationFrame(()=>{if(candidate===null && control)update(true);}));
      }
    });
    heartbeat=setInterval(update,220);
  };
  button.onclick=async()=>{
    reset();
    dialog.showModal();
    dialog.querySelector('#disconnect').hidden=!control;
    if(control){
      hint.textContent='En telefon er parret. Afbryd forbindelsen for at skifte telefon.';
      return;
    }
    if(!local && (location.protocol!=='https:' || !client())){
      hint.textContent='Åbn mødet via HTTPS eller start Start-moede.cmd på computeren.';
      return;
    }
    const room=token();
    const url=new URL('admin.html',location.href);
    url.hash='par='+room;
    const draw=()=>{
      if(local) url.hostname=address.value||location.hostname;
      const qr=qrcode(0,'M');
      qr.addData(url.href);
      qr.make();
      link.innerHTML=qr.createSvgTag(5,20);
      link.href=url.href;
    };
    if(local){
      url.search='?lokal';
      try{
        const hosts=await (await fetch('/addresses')).json();
        if(!dialog.open) return;
        address.replaceChildren(...hosts.map(h=>new Option(h,h)));
        address.hidden=hosts.length<2;
        address.onchange=draw;
      }catch{hint.textContent='Start den lokale mødeserver først.';return;}
    }
    draw();
    hint.textContent='Opretter forbindelse …';
    invitation=open(room,client(),msg=>{
      if(!valid(msg?.request) || candidate || !dialog.open) return;
      candidate=msg.request;
      invitation.close();
      invitation=null;
      address.hidden=link.hidden=true;
      hint.textContent='Godkend kun, hvis din telefon viser '+candidate.slice(0,8).toUpperCase()+'.';
      approve.hidden=false;
    },ok=>{
      if(candidate || !dialog.open) return;
      link.hidden=!ok;
      hint.textContent=ok?'Scan privat før mødet. Koden udløber efter 2 minutter.' : 'Kontrollér netforbindelsen og prøv igen.';
    });
    timer=setTimeout(()=>{reset();hint.textContent='Koden er udløbet. Luk og åbn igen.';},120000);
  };
};
