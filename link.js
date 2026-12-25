// The short-lived invitation and the selected controller use separate random rooms.
// The audience uses two more: phones listen on 'ned-<rum>' and answer on 'op-<rum>', which only the big screen reads.
window.meetingLink = (() => {
  const params = new URLSearchParams(location.search);
  const local = params.has('lokal');
  const near = local && params.get('sal')==='lokal';   // salen på samme wi-fi, helt uden internet
  const token = () => Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('');
  const valid = id => typeof id==='string' && /^[a-f0-9]{48}$/.test(id);
  const hall = id => typeof id==='string' && /^(?:op|ned)-[a-z0-9]{10}$/.test(id);
  const json = (url,body,headers={}) => fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
  function open(id, client, receive, state=()=>{}, relay=local){
    if(!valid(id) && !hall(id)) throw Error('Ugyldig forbindelse');
    let ready=false;
    const set = ok => {ready=ok; state(ok);};
    if(relay){
      const path='/meet/'+id;
      const events=new EventSource(path);
      events.onopen=()=>set(true);
      events.onerror=()=>set(false);
      events.onmessage=e=>receive(JSON.parse(e.data));
      return {
        send:payload=>ready && json(path,payload).catch(()=>set(false)),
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
  // Send uden at lytte med. Så koster ét svar én besked og ikke én pr. telefon i salen.
  async function post(id, payload){
    if(!hall(id)) throw Error('Ugyldig forbindelse');
    if(near) return (await json('/meet/'+id,payload)).ok;
    const {supabaseUrl,supabaseAnonKey}=window.VO_CONFIG||{};
    if(!supabaseUrl||!supabaseAnonKey) return false;
    const r=await json(supabaseUrl+'/realtime/v1/api/broadcast',{messages:[{topic:'meeting-'+id,event:'meeting',payload,private:false}]},{apikey:supabaseAnonKey});
    return r.ok;
  }
  return {local,near,token,valid,open,post};
})();
