// Orthographic relief, local Natural Earth raster and world-atlas boundaries.
// The inverse projection matches the existing Natural Earth 1 map in src/build.mjs.
window.drawGlobe=(()=>{
  let texture,atlas;
  const rad=Math.PI/180;
  function load(small){
    if(!texture)texture=new Promise((resolve,reject)=>{
      const image=new Image();
      image.onload=()=>{
        const c=document.createElement('canvas'),x=c.getContext('2d');
        c.width=image.width;c.height=image.height;x.drawImage(image,0,0);
        resolve(x.getImageData(0,0,c.width,c.height));
        c.width=c.height=1;
      };
      image.onerror=reject;image.src=small?'assets/earth-sm.jpg':'assets/earth.jpg';
    });
    return texture;
  }
  const places={
    'sudan-flugt':[[34.35,11.8,'Blå Nil']],
    'skoleloeft':[[11.95,55.98,'Halsnæs'],[12.56,56.03,'Helsingør']],
    'hilleroed-sms':[[12.30,55.93,'Hillerød']],
    'akutteam':[[12.48,55.82,'Rudersdal']],
    'palaestina-2027':[[34.36,31.43,'Gaza'],[35.24,32.0,'Vestbredden']],
    'boliglisten':[[9.85,55.86,'Horsens']],
    'usa-fond':[[-77.04,38.89,'Washington D.C.']]
  };
  return async function draw(root,s,spot,near,monitor){
    const G=window.GlobeGeo;
    if(!G||!window.worldData)return;
    const small=monitor||innerWidth<850;
    const tex=await load(small);
    if(!root.isConnected)return;
    const inverse=G.geoNaturalEarth1().scale(185.01300522314244).translate([500,272.52070856552155]);
    const ids=spot?[spot]:s.actors;
    const pins=(!spot&&places[s.id])||ids.map(a=>{
      const [name,x,y]=voPlaces[a];
      return [...inverse.invert([x,y]),name];
    });
    const center=G.geoCentroid({type:'MultiPoint',coordinates:pins});
    const angle=Math.max(...pins.map(p=>G.geoDistance(center,p)));
    const canvas=document.createElement('canvas');
    const box=root.getBoundingClientRect();
    const w=canvas.width=small?880:Math.min(1920,Math.max(1200,Math.round(box.width*devicePixelRatio)));
    const h=canvas.height=Math.round(w*box.height/box.width);
    if(!(h>0))return;
    const ctx=canvas.getContext('2d'),cx=w/2,cy=h*.50;
    const radius=near?Math.min(h*(s.cat==='lokalt'||spot||s.id==='palaestina-2027'?3.6:1.55),h*.36/Math.max(.05,Math.sin(angle))):h*.455;
    const proj=G.geoOrthographic().rotate([-center[0],-center[1]]).scale(radius).translate([cx,cy]).clipExtent([[0,0],[w,h]]);
    const surface=ctx.createImageData(w,h),pixels=surface.data;
    const sin=Math.sin(center[1]*rad),cos=Math.cos(center[1]*rad);
    for(let j=0;j<h;j++){
      const y=(cy-j)/radius,y2=1-y*y;
      for(let i=0;i<w;i++){
        const x=(i-cx)/radius;
        if(x*x>y2)continue;
        const z=Math.sqrt(y2-x*x),lat=Math.asin(Math.max(-1,Math.min(1,y*cos+z*sin)));
        const lon=center[0]*rad+Math.atan2(x,z*cos-y*sin);
        const u=Math.floor((lon/(2*Math.PI)+1.5)*tex.width)%tex.width;
        const v=Math.min(tex.height-1,Math.floor((.5-lat/Math.PI)*tex.height));
        const source=(v*tex.width+u)*4,target=(j*w+i)*4;
        const light=.48+.49*z+.2*y-.18*x,edge=(1-z)**3;
        const r=tex.data[source],g=tex.data[source+1],b=tex.data[source+2],grey=(r+g+b)/3;
        pixels[target]=(.79*r+.21*grey)*light+45*edge;
        pixels[target+1]=(.77*g+.23*grey)*light+110*edge;
        pixels[target+2]=(.79*b+.21*grey)*light+160*edge;
        pixels[target+3]=255;
      }
    }
    ctx.putImageData(surface,0,0);
    if(!atlas)atlas=G.feature(worldData,worldData.objects.countries);
    const path=G.geoPath(proj,ctx);
    ctx.save();ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);ctx.clip();
    ctx.beginPath();path(atlas);ctx.lineWidth=w/1800;ctx.strokeStyle='#e7fcff69';ctx.stroke();
    ctx.beginPath();atlas.features.filter(c=>ids.includes(c.id)).forEach(c=>path(c));
    ctx.fillStyle='#ffcb5622';ctx.fill();ctx.strokeStyle='#ffe2a6';ctx.lineWidth=w/870;ctx.stroke();
    if(pins.length>1&&!places[s.id]){
      ctx.beginPath();pins.slice(1).forEach(p=>path({type:'LineString',coordinates:[pins[0],p]}));
      ctx.setLineDash([w/250,w/250]);ctx.strokeStyle='#ffefb6';ctx.stroke();
    }
    ctx.restore();
    const layer=document.createElement('div');layer.className='orbit';
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Terrænkort over '+pins.map(p=>p[2]).join(', '));
    layer.append(canvas);
    const projected=pins.map(p=>proj(p));
    const occupied=[];
    pins.forEach((pin,index)=>{
      const [x,y]=projected[index],tag=document.createElement('span');
      tag.className='geoLabel';
      tag.style.left=x/w*100+'%';tag.style.top=y/h*100+'%';
      const label=document.createElement('b');label.textContent=pin[2];
      if(x>w*.66)tag.classList.add('west');
      let offset=0;
      while(occupied.some(([a,b])=>Math.abs(a-x)<w*.23&&Math.abs(b-y-offset)<h*.095))offset+=h*.102;
      occupied.push([x,y+offset]);
      label.style.setProperty('--shift',offset/h*box.height+'px');
      tag.append(label);layer.append(tag);
    });
    root.replaceChildren(layer);
  };
})();
