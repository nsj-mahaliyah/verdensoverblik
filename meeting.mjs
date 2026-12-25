// Local, in-memory relay for a trusted private network. No production writes.
import http from 'node:http';
import { networkInterfaces } from 'node:os';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
const port = Number(process.env.PORT || 8787);
const addresses = Object.values(networkInterfaces()).flat().filter(i=>!i.internal && i.family==='IPv4').map(i=>i.address);
const rooms = new Map();
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  const fail = n=>{ res.writeHead(n); res.end(); };
  const path = new URL(req.url,'http://localhost').pathname;
  if(path==='/addresses') return res.end(JSON.stringify(addresses));
  if(/^\/meet\/(?:[a-f0-9]{48}|(?:op|ned)-[a-z0-9]{10})$/.test(path)){
    if(req.method==='GET'){
      if(rooms.size>=100) return fail(503);
      const clients=rooms.get(path)||new Set();
      rooms.set(path,clients);
      clients.add(res);
      res.writeHead(200,{'Content-Type':'text/event-stream'});
      res.write(': open\n\n');
      res.on('close',()=>{clients.delete(res); if(!clients.size) rooms.delete(path);});
      return;
    }
    if(req.method!=='POST'||req.headers['content-type']!=='application/json') return fail(400);
    let body='';
    req.setEncoding('utf8');
    try{
      for await(const chunk of req){ body+=chunk; if(body.length>8000) return fail(413); }
      const message=JSON.stringify(JSON.parse(body));
      for(const client of rooms.get(path)||[]) client.write('data: '+message+'\n\n');
      res.end();
    }catch{ fail(400); }
    return;
  }
  const file=path.endsWith('/')?path+'index.html':path;
  if(!/^\/(?:arkiv\/[\w-]+\/|arkiv\/)?(?:img\/(?:sm\/)?|assets\/(?:jord\/\d\/)?)?[\w-]+\.(?:html|css|js|woff2|jpg|webp|svg)$/.test(file)) return fail(404);
  try{
    const body=await readFile(new URL('.'+file,import.meta.url));
    res.setHeader('Content-Type',types[extname(file)]);
    res.end(body);
  }catch{fail(404);}
}).listen(port,'0.0.0.0',()=>console.log('Åbn http://localhost:'+port+'/?lokal på computeren. Stop med Ctrl+C.'));
