// The short-lived invitation and the selected controller use separate random rooms.
window.meetingLink = (() => {
  const local = new URLSearchParams(location.search).has('lokal');
  const token = () => Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('');
  const valid = id => typeof id==='string' && /^[a-f0-9]{48}$/.test(id);
  function open(id, client, receive, state=()=>{}){
    if(!valid(id)) throw Error('Ugyldig forbindelse');
    let ready=false;
    const set = ok => {ready=ok; state(ok);};
    if(local){
      const path='/meet/'+id;
      const events=new EventSource(path);
      events.onopen=()=>set(true);
      events.onerror=()=>set(false);
      events.onmessage=e=>receive(JSON.parse(e.data));
      return {
        send:payload=>ready && fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).catch(()=>set(false)),
        close:()=>events.close()
      };
    }
    const room=client.channel('meeting-'+id);
    room.on('broadcast',{event:'meeting'},e=>receive(e.payload)).subscribe(status=>set(status==='SUBSCRIBED'));
    return {
      send:payload=>ready && room.send({type:'broadcast',event:'meeting',payload}),
      close:()=>client.removeChannel(room)
    };
  }
  return {local,token,valid,open};
})();
