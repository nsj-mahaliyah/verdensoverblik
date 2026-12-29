/* Levende klode (WebGL2) af rigtige satellitbilleder. Verden ligger som fliser i assets/jord/, og kloden henter kun dem,
   skærmen har brug for: grove langt væk, fine tæt på. Listen over fliser står i assets/jord.js. Se src/KORT.md.
   En visning er {lon,lat,s,pitch,x,y,t,sea}:
     lon/lat  stedet i fokus (grader)          s      pixels pr. radian i fokus (zoom)
     pitch    kameraets hældning (grader)      x/y    fokuspunktets plads i billedet (0–1)
     t        0 = forsidens flade kort, 1 = klode
   createKlode() giver null, hvis computeren ikke kan vise WebGL2. Så bruges det faste kort i globe.js. */
window.createKlode=(()=>{
  const RAD=Math.PI/180,TAU=Math.PI*2,FAR=3.545;       // FAR: kameraets afstand, når hele kloden er i billedet
  const LIMB=FAR/Math.sqrt((1+FAR)**2-1);              // klodens synlige radius i forhold til s
  const HEAD=`#version 300 es
precision highp float;
uniform mat3 uRot;uniform vec4 uCam;uniform vec3 uFlat;uniform float uT,uSin,uNear,uBulge;uniform vec2 uSize;uniform sampler2D uHigh;
vec2 ne(vec2 p){float f=p.y*p.y,g=f*f;return vec2(p.x*(.8707-.131979*f+g*(-.013791+g*(.003971*f-.001529*g))),p.y*(1.007226+f*(.015085+g*(-.044475+.028874*f-.005916*g))));}
float ground(vec2 q){float h=textureLod(uHigh,vec2(q.x/6.2831853+.5,.5-q.y/3.14159265),0.).r;return h*h*uBulge;}
/* q er længde, bredde og løft. Svaret er pixels (xy) og afstand fra kameraet (z). */
vec3 place(vec3 q,out vec3 n,out vec3 p){
  float c=cos(q.y);n=uRot*vec3(c*sin(q.x),sin(q.y),c*cos(q.x));p=n*(1.+q.z+ground(q.xy));
  float d=max(uCam.w-p.z,1e-4);vec2 e=ne(q.xy);
  return vec3(mix(uFlat.xy+vec2(e.x,-e.y)*uFlat.z,uCam.xy+vec2(p.x,uSin-p.y)*uCam.z/d,uT),mix(1.,d,uT));
}
vec4 clip(vec3 s,float near){return vec4((s.x/uSize.x*2.-1.)*s.z,(1.-s.y/uSize.y*2.)*s.z,s.z-2.*near,s.z);}
float seen(vec3 p){return mix(1.,smoothstep(0.,.05,dot(p,vec3(0.,uSin,uCam.w))-1.),uT);}
`;
  const FRAG='#version 300 es\nprecision highp float;out vec4 o;\n';
  const LAND=[HEAD+`layout(location=0) in vec3 aG;uniform vec4 uBox;out vec2 vUV,vLL,vFlat;out vec3 vN,vP;
void main(){vUV=aG.xy;vLL=vec2(uBox.x+aG.x*uBox.z,uBox.y-aG.y*uBox.w);vFlat=ne(vLL);
  gl_Position=clip(place(vec3(vLL,-aG.z*.004),vN,vP),uNear);}`,
  FRAG+`in vec2 vUV,vLL,vFlat;in vec3 vN,vP;
uniform sampler2D uTexA,uTexB,uHot,uSky,uNat;uniform vec4 uA,uB,uCam,uHotBox;uniform vec3 uTint,uSun;
uniform float uFade,uHi,uT,uSin,uCloud,uDay,uDrift,uDim;
float rim(vec2 p){return smoothstep(-62.,58.,p.x)*smoothstep(1046.,985.,p.x)*smoothstep(12.,64.,p.y)*smoothstep(476.,436.,p.y);}
void main(){
  vec3 c=texture(uTexA,vUV*uA.xy+uA.zw).rgb;
  if(uFade>0.)c=mix(c,texture(uTexB,vUV*uB.xy+uB.zw).rgb,uFade);
  float w=smoothstep(.03,.09,c.b-c.r);                       // vand
  vec3 n=normalize(vN),V=normalize(vec3(0.,uSin,uCam.w)-vP),a=c*c;
  float d=dot(n,uSun),mu=clamp(dot(n,V),0.,1.);
  float lit=mix(1.,mix(.40+.74*clamp(d,0.,1.),1.22*smoothstep(-.06,.92,d),uDay),uT),k=0.;
  vec2 g=vec2(vLL.x/6.2831853+.5,.5-vLL.y/3.14159265);
  if(uCloud>.004){
    vec2 s=g+vec2(uDrift,0.);k=smoothstep(.05,.80,texture(uSky,s).r)*uCloud;
    a*=1.-.55*smoothstep(.08,.85,texture(uSky,s+vec2(-.0013,-.0020)).r)*uCloud*(1.-k);
  }
  vec3 col=a*lit;
  float gl=max(dot(reflect(-uSun,n),V),0.);                  // solen spejler sig i havet
  col+=w*(1.-k)*uT*smoothstep(0.,.3,d)*(vec3(1.,.94,.84)*pow(gl,110.)*.26+vec3(.50,.76,1.)*pow(gl,18.)*.036)*(1.-uHi);
  float night=(1.-smoothstep(-.17,.09,d))*uDay*uT;
  if(night>.001){float l=texture(uNat,g).r,h=textureLod(uNat,g,2.6).r;col+=(vec3(1.,.71,.36)*(l*l*1.5+h*h*.9)+a*vec3(.016,.024,.05))*night*(1.-k*.75);}
  col=mix(col,vec3(.92,.95,1.)*(lit*.94+.012),k);
  if(uHi>.001){                                              // stederne, sagen handler om, står klart; resten træder tilbage
    vec2 b=(vLL-uHotBox.xy)*uHotBox.zw;float h=0.,e=0.;
    if(b.x>0.&&b.x<1.&&b.y>0.&&b.y<1.){b.y=1.-b.y;h=texture(uHot,b).r;e=textureLod(uHot,b,4.).r;}
    float m=dot(col,vec3(.30,.59,.11));
    col=mix(col,mix(vec3(m),col,.84)*uDim,uHi*uT*(1.-h));
    col+=uTint*uTint*h*(1.-e)*.36*uHi*uT;
  }
  float air=pow(1.-mu,mix(2.7,4.,uDay))*uT,sun=mix(1.,smoothstep(-.18,.35,d),uDay);
  col=mix(col,mix(vec3(.42,.20,.10),vec3(.17,.38,.78),mix(1.,smoothstep(-.10,.26,d),uDay))*sun,air*.82);
  float al=mix(rim(vec2(500.+vFlat.x*185.013005,272.520709-vFlat.y*185.013005)),1.,smoothstep(.12,.6,uT));
  o=vec4(sqrt(col)*al,al);
}`];
  const LINE=[HEAD+`layout(location=0) in vec3 aA;layout(location=1) in vec3 aB;layout(location=2) in vec2 aU;
uniform float uW,uUp,uJoin;out float vD,vU,vS;
void main(){
  vec3 n,a,b,p=place(aA+vec3(0.,0.,uUp),n,a),q=place(aB+vec3(0.,0.,uUp),n,b);
  float side=float(gl_VertexID&1)*2.-1.,end=float(gl_VertexID>>1);
  vec2 d=q.xy-p.xy;float len=max(length(d),1e-4);d/=len;
  vec3 r=end<.5?p:q;float half_=uW*.5+1.;
  r.xy+=vec2(-d.y,d.x)*side*half_+d*(end*2.-1.)*uJoin;
  vD=side*half_;vU=mix(aU.x,aU.y,end);vS=min(seen(a),seen(b));
  gl_Position=len>uSize.x*.4||p.z<uNear||q.z<uNear?vec4(2.,2.,2.,1.):vec4(r.x/uSize.x*2.-1.,1.-r.y/uSize.y*2.,1.-2.*uNear/(r.z*.995),1.);
}`,
  FRAG+`in float vD,vU,vS;uniform vec4 uCol;uniform float uW,uTime,uDash,uAir;
void main(){
  float a=uCol.a*smoothstep(uW*.5+.8,uW*.5-.8,abs(vD))*max(vS,uAir);
  if(uDash>0.){float f=fract(vU*uDash-uTime*.32);a*=.28+.95*smoothstep(0.,.5,f)*smoothstep(1.,.86,f);}
  o=vec4(uCol.rgb*a,a);
}`];
  const WALL=[HEAD+`layout(location=0) in vec3 aP;uniform float uRise;out float vH,vS;
void main(){vec3 n,p,s=place(vec3(aP.xy,aP.z*uRise),n,p);vH=aP.z;vS=mix(1.,smoothstep(.02,.35,dot(p,vec3(0.,uSin,uCam.w))-1.),uT);gl_Position=clip(s,uNear);}`,
  FRAG+`in float vH,vS;uniform vec3 uTint;uniform float uA;
void main(){float a=(1.-vH)*(1.-vH)*uA*vS;o=vec4(uTint*a,a*.25);}`];
  const GLOW=[HEAD+`out vec2 vQ;void main(){vQ=vec2(gl_VertexID&1,gl_VertexID>>1)*uSize;gl_Position=vec4(vQ.x/uSize.x*2.-1.,1.-vQ.y/uSize.y*2.,.999,1.);}`,
  FRAG+`in vec2 vQ;uniform vec4 uCam;uniform vec3 uSun;uniform float uSin,uT,uDay;
void main(){                                                 // atmosfæren: hvor tæt går synslinjen på jorden?
  vec3 r=normalize(vec3((vQ.x-uCam.x)/uCam.z,(uCam.y-vQ.y)/uCam.z,-1.)),C=vec3(0.,uSin,uCam.w);
  float b=dot(C,r),h=sqrt(max(dot(C,C)-b*b,0.))-1.;
  if(b>0.){o=vec4(0.);return;}
  float sun=mix(.86,smoothstep(-.32,.42,dot(normalize(C-b*r),uSun)),uDay),px=fwidth(h);
  float thin=exp(-max(h,0.)/.0092),wide=exp(-max(h,0.)/.040);
  vec3 col=(vec3(.46,.72,1.)*thin*.86+vec3(.10,.34,.86)*wide*.26)*sun;
  float a=smoothstep(-2.2*px,0.,h)*smoothstep(.55,1.,uT);
  o=vec4(col*a,(thin*.80+wide*.16)*sun*a);
}`];
  const STAR=[HEAD+`layout(location=0) in vec4 aS;uniform float uDpr;out float vA;
void main(){vec3 p=uRot*aS.xyz;vA=p.z<-.05?aS.w*uT:0.;vec2 s=uCam.xy+vec2(p.x,-p.y)*uCam.z/max(-p.z,.05);
gl_Position=vec4(s.x/uSize.x*2.-1.,1.-s.y/uSize.y*2.,.9995,1.);gl_PointSize=(1.1+aS.w*1.5)*uDpr;}`,
  FRAG+`in float vA;void main(){float a=vA*smoothstep(.5,.08,length(gl_PointCoord-.5));o=vec4(vec3(.82,.92,1.)*a,a);}`];

  /* Finere billeder fra nettet: Sentinel-2 (uS) får farverne fra Blue Marble (uB). uL er Sentinel-2 i samme grovhed som uB.
     Samme regnestykke som bland() i src/kort/byg.py. */
  const MIX=[`#version 300 es
out vec2 vQ;void main(){vQ=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(vQ*2.-1.,0.,1.);}`,
  FRAG+`in vec2 vQ;uniform sampler2D uS,uL,uB;uniform vec4 uCut;
vec3 tone(vec3 v){v=pow(max(v-vec3(.022,.070,.118),.0015),vec3(.76))*1.27;return mix(v,.56+(v-.56)*.46,step(.56,v));}
void main(){
  vec2 q=vQ*uCut.xy+uCut.zw;vec3 s=texture(uS,vQ).rgb,l=textureLod(uL,q,3.).rgb,b=textureLod(uB,q,3.).rgb,sea=vec3(.122,.360,.475)*.02;
  float f=0.;
  for(int i=0;i<9;i++){float a=float(i)*.7853982;vec3 t=textureLod(uB,q+(i<8?vec2(cos(a),sin(a))*2.6/1024.:vec2(0.)),0.).rgb;float v=smoothstep(.08,.16,t.b-t.r);sea+=t*v;f+=v;}
  sea/=f+.02;f/=9.;
  float vb=smoothstep(.03,.10,b.b-b.r),water=max(smoothstep(.020,.050,s.b-s.g)*(1.-smoothstep(.17,.27,s.r)),smoothstep(.86,1.,f));
  water=max(water,smoothstep(.004,.022,s.b-s.g)*(1.-smoothstep(.075,.10,s.r))*smoothstep(.02,.25,f));      // lavt vand og ålegræs ud for kysten
  vec3 land=tone(s)*pow(clamp((b+.02)/(tone(l)+.02),.5,1.7),vec3((1.-vb)*.86));land=mix(vec3(dot(land,vec3(.30,.59,.11))),land,.95);
  vec3 blue=mix(vec3(.045,.155,.215),sea,smoothstep(0.,.22,f))+vec3(.20,1.,.82)*clamp((s.g-.74*s.b)*1.5,0.,.26);
  o=vec4(clamp(mix(land,blue,water),0.,1.),1.);
}`];

  /* Oversættelsen tager lang tid på Windows. Derfor sættes den i gang her, og svaret hentes først, når grafikkortet er færdigt. */
  function program(gl,[vs,fs]){
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(p,s);
    }
    gl.linkProgram(p);
    return {p,u:{}};
  }
  function finish(gl,{p,u}){
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'kunne ikke oversættes');
    for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name);}
  }
  const bitmap=r=>{if(!r.ok)throw Error(r.url);return r.blob().then(b=>createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'}));};
  const picture=src=>fetch(src).then(bitmap).catch(()=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src;}));
  const remote=src=>fetch(src,{credentials:'omit',signal:AbortSignal.timeout?.(15000)});
  const ease=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
  const lerp=(a,b,k)=>a+(b-a)*k;
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

  /* small: telefon. mini: talerens miniature, hvor det groveste er nok. */
  return function create({small=false,mini=false,still=false}={}){
    const G=window.GlobeGeo,JORD=window.voJord;
    if(!G?.geoEquirectangular||!window.worldData||!JORD)return null;
    const big=Math.max(screen.width,screen.height)*(devicePixelRatio||1)>2600;   // på en 4K-skærm er pixlerne så små, at kantudjævning er spildt arbejde
    const canvas=document.createElement('canvas');
    canvas.className='klode';canvas.setAttribute('aria-hidden','true');
    const gl=canvas.getContext('webgl2',{antialias:!big,alpha:true,premultipliedAlpha:true,powerPreference:'high-performance'});
    if(!gl)return null;
    const programs=[MIX,LAND,LINE,WALL,GLOW,STAR].map(p=>program(gl,p)),[mix_,land,line,wall,glow,star]=programs;
    let built=false;
    const compiled=(async()=>{
      const ext=gl.getExtension('KHR_parallel_shader_compile');
      do await new Promise(r=>setTimeout(r,20)); while(ext&&!gl.isContextLost()&&programs.some(({p})=>!gl.getProgramParameter(p,ext.COMPLETION_STATUS_KHR)));
      programs.forEach(p=>finish(gl,p));built=true;draw();
    })();
    compiled.catch(e=>{console.warn('Kloden kan ikke vises',e);dead=true;});
    const tags=document.createElement('div');tags.className='klodeTags';tags.setAttribute('aria-hidden','true');

    /* ── nettet, som hver flise tegnes på. Den yderste række hænger ned og skjuler sprækker ── */
    const GRID=mini?20:small?32:56,side=GRID+3,net=new Float32Array(side*side*3),faces=new Uint16Array((side-1)*(side-1)*6);
    for(let j=0,k=0;j<side;j++)for(let i=0;i<side;i++){
      const u=clamp((i-1)/GRID,0,1),v=clamp((j-1)/GRID,0,1);
      net[k++]=u;net[k++]=v;net[k++]=i<1||j<1||i>side-2||j>side-2?1:0;
    }
    for(let j=0,k=0;j<side-1;j++)for(let i=0;i<side-1;i++){const a=j*side+i,b=a+side;faces.set([a,b,a+1,a+1,b,b+1],k);k+=6;}
    const vaoLand=gl.createVertexArray();gl.bindVertexArray(vaoLand);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,net,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,faces,gl.STATIC_DRAW);

    /* ── linjer: grænser, fremhævede lande og buer ── */
    function lines(){
      const vao=gl.createVertexArray(),buf=gl.createBuffer();
      gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
      [[0,3,0],[1,3,12],[2,2,24]].forEach(([i,n,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,o);gl.vertexAttribDivisor(i,1);});
      return {vao,buf,n:0,fill(list){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(list),gl.STATIC_DRAW);this.n=list.length/8;}};
    }
    function segments(paths,out=[]){
      for(const p of paths)for(let i=1;i<p.length;i++){
        const a=p[i-1],b=p[i];
        if(Math.abs(a[0]-b[0])>180)continue;
        out.push(a[0]*RAD,a[1]*RAD,0,b[0]*RAD,b[1]*RAD,0,0,0);
      }
      return out;
    }
    const topo=window.worldData,atlas=G.feature(topo,topo.objects.countries).features;
    const inner=lines(),hotLines=lines(),arcs=lines(),kommuneLines=lines();
    inner.fill(segments(G.mesh(topo,topo.objects.countries,(a,b)=>a!==b).coordinates));

    /* ── finere omrids af Danmark, kommunerne og Levanten ── */
    const detail=window.voDetaljer||null,sets=detail&&Object.fromEntries(Object.entries(detail).map(([k,t])=>[k,G.feature(t,t.objects.o).features]));
    const polygons=g=>!g?[]:g.type==='Polygon'?[g.coordinates]:g.coordinates;
    /* Nogle omrids løber ud ad en grænse og samme vej tilbage igen. Den slags nåle klippes af. */
    const trim=ring=>{
      const out=[];
      for(const p of ring){out.push(p);while(out.length>2&&out[out.length-1][0]===out[out.length-3][0]&&out[out.length-1][1]===out[out.length-3][1])out.length-=2;}
      return out;
    };
    if(sets)for(const f of sets.lande)for(const rings of polygons(f.geometry))rings.forEach((r,i)=>{rings[i]=trim(r);});
    if(sets)kommuneLines.fill(segments(G.mesh(detail.dk,detail.dk.objects.o,(a,b)=>a!==b).coordinates));
    /* 'k:Hillerød' er en kommune, ellers landets ISO-nummer. */
    function shape(id){
      if(id.startsWith('k:')){const f=sets?.dk.find(f=>f.properties.n===id.slice(2));return f&&{area:[f],edge:polygons(f.geometry).flat()};}
      const wide=atlas.find(f=>f.id===id);if(!wide)return null;
      if(id==='208'&&sets)return {area:sets.dk,edge:G.mesh(detail.dk,detail.dk.objects.o,(a,b)=>a===b).coordinates};
      const f=sets?.lande.find(f=>f.properties.id===id)||wide;
      return {area:[f],edge:polygons(f.geometry).flat()};
    }
    /* Et gardin af lys langs grænsen. */
    const curtain=(()=>{
      const vao=gl.createVertexArray(),buf=gl.createBuffer();
      gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
      return {vao,n:0,fill(paths){
        const out=[];
        for(const p of paths)for(let i=1;i<p.length;i++){
          const [ax,ay]=p[i-1],[bx,by]=p[i];if(Math.abs(ax-bx)>180)continue;
          const A=[ax*RAD,ay*RAD],B=[bx*RAD,by*RAD];out.push(...A,0,...B,0,...A,1,...A,1,...B,0,...B,1);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.STATIC_DRAW);this.n=out.length/3;
      }};
    })();

    /* ── stjerner: faste tilfældige punkter ── */
    let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    const sky=new Float32Array(900*4);
    for(let i=0;i<900;i++){const z=rnd()*2-1,a=rnd()*TAU,r=Math.sqrt(1-z*z);sky.set([r*Math.cos(a),z,r*Math.sin(a),Math.pow(rnd(),3)*.75+.12],i*4);}
    const vaoStar=gl.createVertexArray();gl.bindVertexArray(vaoStar);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,sky,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
    const vaoNone=gl.createVertexArray();

    /* ── teksturer ── */
    const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
    function texture(pixel){
      const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(pixel));
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      return t;
    }
    function upload(t,source,mono){
      gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
      gl.texImage2D(gl.TEXTURE_2D,0,mono?gl.R8:gl.RGBA,mono?gl.RED:gl.RGBA,gl.UNSIGNED_BYTE,source);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,small?2:8);
    }
    const round=t=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);};   // hele vejen rundt om jorden
    const blank=texture([12,42,66,255]),hot=texture([0,0,0,255]),high=texture([0,0,0,255]),skies=texture([0,0,0,255]),night=texture([0,0,0,255]);
    /* Bjergenes højder bruges også til at sætte skiltene, så de står på jorden. */
    let heights=null;
    const mountains=small?null:picture('assets/hojder.webp').then(b=>{
      upload(high,b,true);round(high);
      const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d',{willReadFrequently:true});
      x.drawImage(b,0,0,1024,512);heights=x.getImageData(0,0,1024,512).data;b.close?.();draw();
    }).catch(()=>{});
    const lazy={};                                       // skyer og bylys hentes først, når de skal ses
    function fetchOnce(name,t){
      if(lazy[name])return lazy[name]>1;
      lazy[name]=1;picture('assets/'+name+'.webp').then(b=>{if(dead||b.width>WIDEST)return;upload(t,b,true);round(t);b.close?.();lazy[name]=2;draw();}).catch(()=>{});
      return false;
    }

    /* ── fliser ── */
    const have=JORD.fliser.map(list=>new Set(list?list.split(' '):[])),NET=!small&&JORD.net||null,TOP=mini?1:Math.max(have.length-1,NET?NET.til:0),KEEP=mini?12:small?24:big?48:36,WIDEST=gl.getParameter(gl.MAX_TEXTURE_SIZE);
    /* Er stedet ikke med blandt de gemte fliser, hentes det fra nettet. Åbent hav har ingen trin 4-flise og springes over. */
    let online=!!NET&&navigator.onLine!==false,misses=0;
    addEventListener('online',()=>{if(!NET)return;online=true;misses=0;for(const [k,t] of tiles)if(t.net&&t.state===9)tiles.delete(k);draw();});
    const reach=(n,x,y)=>online&&n>4&&n<=NET.til&&have[4].has((y>>(n-4))+'-'+(x>>(n-4)));
    const exists=(n,x,y)=>!!have[n]?.has(y+'-'+x)||reach(n,x,y);
    const tiles=new Map(),queue=[],arrived=[];let loading=0,frame=0;
    const tileOf=(n,x,y)=>{
      const key=n+'/'+y+'-'+x;let t=tiles.get(key);
      if(!t){t={key,n,x,y,tex:null,state:exists(n,x,y)?0:9,net:!have[n]?.has(y+'-'+x),born:0,used:0,rank:0};tiles.set(key,t);}
      return t;                                          // state: 0 = findes, 1 = på vej, 2 = klar, 9 = findes ikke
    };
    function ask(t,rank){
      if(t.state===1)t.rank=Math.min(t.rank,rank);
      if(t.state)return;
      t.state=1;t.rank=rank;queue.push(t);
    }
    function pump(){
      queue.sort((a,b)=>a.rank-b.rank);
      while(loading<6&&queue.length){
        const i=queue.findIndex(t=>!t.net||far_<3);if(i<0)break;
        const t=queue.splice(i,1)[0];
        if(frame-t.used>90&&t.n){t.state=0;continue;}      // ikke længere i billedet
        loading++;
        if(t.net){far_++;fromNet(t).then(p=>arrived.push([t,p])).catch(()=>{t.state=9;if(++misses>5)online=false;}).finally(()=>{far_--;loading--;draw();});continue;}
        picture('assets/jord/'+t.key+'.webp').then(b=>arrived.push([t,b])).catch(()=>{t.state=9;}).finally(()=>{loading--;draw();});
      }
    }
    /* 16 små billeder fra tjenesten samles til én flise. */
    let far_=0;const under4=new Map(),pass=gl.createFramebuffer(),scrap=texture([0,0,0,255]);
    const link=(z,x,y)=>NET.url.replace('{z}',z).replace('{y}',y).replace('{x}',x);
    function gather(n,x,y){
      const z=n+2,jobs=[];
      for(let j=0;j<4;j++)for(let i=0;i<4;i++)jobs.push(remote(link(z,x*4+i,y*4+j)).then(bitmap).then(b=>[b,i,j]));
      return Promise.all(jobs).then(list=>{
        const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');
        for(const [b,i,j] of list){g.drawImage(b,i*256,j*256);b.close?.();}
        return c;
      });
    }
    async function fromNet(t){
      const k=t.n-4,x=t.x>>k,y=t.y>>k,key=y+'-'+x,base=tileOf(4,x,y);
      base.used=frame+600;ask(base,-1);
      if(!under4.has(key)){under4.set(key,gather(4,x,y).then(c=>({c,tex:null})));under4.get(key).catch(()=>under4.delete(key));}
      const [low,c]=await Promise.all([under4.get(key),gather(t.n,t.x,t.y)]);
      for(let i=0;i<200&&base.state!==2;i++){pump();await new Promise(r=>setTimeout(r,50));}      // farverne kommer fra trin 4
      if(base.state!==2)throw Error('trin 4 mangler');
      return {c,low,base};
    }
    function blend(t,{c,low,base}){
      if(!low.tex){low.tex=texture([0,0,0,255]);upload(low.tex,low.c);low.c.width=0;}
      upload(scrap,c);c.width=0;
      gl.bindTexture(gl.TEXTURE_2D,t.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1024,1024,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,pass);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t.tex,0);
      gl.viewport(0,0,1024,1024);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.useProgram(mix_.p);
      [[0,scrap,'uS'],[1,low.tex,'uL'],[2,base.tex||blank,'uB']].forEach(([i,x,u])=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x);gl.uniform1i(mix_.u[u],i);});
      gl.uniform4f(mix_.u.uCut,...cut(base,t.n,t.x,t.y));gl.bindVertexArray(vaoNone);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D,t.tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
      if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);
      if(under4.size>10){const k=under4.keys().next().value;under4.get(k).then(l=>l.tex&&gl.deleteTexture(l.tex)).catch(()=>{});under4.delete(k);}
    }
    function take(most){
      while(arrived.length&&most-->0){
        const [t,b]=arrived.shift();if(dead)return;
        t.tex=texture([0,0,0,255]);if(b.low){blend(t,b);most--;}else{upload(t.tex,b);b.close?.();}
        t.state=2;t.born=performance.now();
      }
    }
    function tidy(){
      const full=[...tiles.values()].filter(t=>t.state===2);
      if(full.length<=KEEP)return;
      full.filter(t=>t.n&&frame-t.used>3).sort((a,b)=>a.used-b.used).slice(0,full.length-KEEP).forEach(t=>{gl.deleteTexture(t.tex);t.tex=null;t.state=0;});
    }
    const roots=[0,1].map(x=>tileOf(0,x,0));
    const ready=new Promise((ok,no)=>{
      let left=2;for(const t of roots){t.state=1;picture('assets/jord/'+t.key+'.webp').then(b=>{arrived.push([t,b]);if(!--left)ok();draw();}).catch(no);}
    });
    ready.catch(()=>{});

    let dead=false;
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true;self.onlost?.();});

    /* ── tilstand ── */
    const view={lon:12,lat:24,s:400,pitch:0,x:.5,y:.5,t:1,sea:1,day:0};      // day: 0 = lys overalt, 1 = rigtig dag og nat
    const flat={x:0,y:0,k:100};
    const focus={ids:[],pins:[],names:[],tint:[1,.8,.42],level:1};
    const LAG=55;                                 // over 55 ms mellem billederne = under ca. 18 i sekundet
    const dots=W=>mini?1:Math.min(devicePixelRatio||1,small?2:3840/W);      // skærmens pixels pr. mål, højst 4K
    let box=null,w=innerWidth,h=innerHeight,dpr=dots(w),raf=0,flight=null,alive=false,bulge=0,spin=0,then=0,slow=0,late=0,since=0,gaps=[],breeze=0,touch=0;
    let q=1;                                      // andel af skærmens pixels, der bruges, mens kloden bevæger sig
    let most=0,flowing=0;                         // loft over pixels, når kloden kun er baggrund; buerne løber til dette tidspunkt
    const MOVE=3.7e6,upto=n=>Math.min(1,Math.sqrt(n/(w*h*dpr*dpr)));      // en 4K-skærm tegnes som 2560 × 1440, mens noget bevæger sig
    const smooth=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k);};

    const radius=share=>h*share/LIMB;              // zoom, så kloden fylder `share` af halvhøjden
    function resize(){
      if(!box)return;
      const W=Math.max(2,box.clientWidth),H=Math.max(2,box.clientHeight);
      const d=dots(W);
      if(W===w&&H===h&&d===dpr)return;
      if(h>2)view.s*=H/h;
      w=W;h=H;dpr=d;signs=null;draw();
    }
    function sharpen(k){
      if(most)k=Math.min(k,q*upto(most));
      const W=Math.max(2,Math.round(w*dpr*k)),H=Math.max(2,Math.round(h*dpr*k));
      if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
    }
    const watcher=new ResizeObserver(resize);

    /* Kameraet står skråt over stedet i fokus. Jo tættere på, jo lavere flyver det, så horisonten og bjergene kan ses. */
    function camera(v){
      const z=v.s/h,p=v.pitch*RAD,l=z<=1.05?FAR:lerp(FAR*1.05,1.9,smooth(1.3,7,z))/z;
      const a=(v.lat-v.pitch)*RAD,o=v.lon*RAD,cl=Math.cos(o),sl=Math.sin(o),ca=Math.cos(a),sa=Math.sin(a);
      return {m:[cl,-sl*sa,sl*ca,0,ca,sa,-sl,-cl*sa,cl*ca],x:v.x*w,y:v.y*h,k:v.s*l,e:l+Math.cos(p),sin:Math.sin(p),l,far:Math.hypot(l+Math.cos(p),Math.sin(p))};
    }
    let cam=null;
    function where(lon,lat,up=0,c=cam||camera(view)){
      const m=c.m,g=Math.cos(lat*RAD),X=g*Math.sin(lon*RAD),Y=Math.sin(lat*RAD),Z=g*Math.cos(lon*RAD),r=1+up;
      const px=(m[0]*X+m[3]*Y+m[6]*Z)*r,py=(m[1]*X+m[4]*Y+m[7]*Z)*r,pz=(m[2]*X+m[5]*Y+m[8]*Z)*r,d=Math.max(1e-4,c.e-pz),face=py*c.sin+pz*c.e;
      return {x:c.x+px*c.k/d,y:c.y-(py-c.sin)*c.k/d,z:pz,d,face,seen:face>1+.012*Math.min(1,c.l)};
    }
    function under(x,y){
      const c=camera(view),a=(x-c.x)/c.k,b=(c.y-y)/c.k,n=Math.hypot(a,b,1),d=[a/n,b/n,-1/n],m=c.m;
      const f=c.sin*d[1]+c.e*d[2],g=f*f-(c.far*c.far-1);
      if(g<0||f>0)return null;
      const t=-f-Math.sqrt(g),px=t*d[0],py=c.sin+t*d[1],pz=c.e+t*d[2];
      const X=m[0]*px+m[1]*py+m[2]*pz,Y=m[3]*px+m[4]*py+m[5]*pz,Z=m[6]*px+m[7]*py+m[8]*pz;
      return [Math.atan2(X,Z)/RAD,Math.asin(clamp(Y,-1,1))/RAD];
    }
    function land_(lon,lat){                       // højden af jorden på et sted, i samme mål som tegningen
      if(!heights)return 0;
      const i=(Math.min(511,Math.max(0,Math.floor((90-lat)/180*512)))*1024+((Math.floor((lon+180)/360*1024)%1024)+1024)%1024)*4,v=heights[i]/255;
      return v*v*bulge;
    }

    /* Hvilke fliser kan ses, og hvor fine skal de være? */
    function pick(v,c,scale){
      const edge=Math.acos(clamp(1/c.far,-1,1)),list=[],m=c.m,L=-w*.2,R=w*1.2,T=-h*.2,B=h*1.2;
      const visit=(n,x,y)=>{
        if(list.length>120)return;
        const d=180/2**n,N=n<1?8:n<3?5:3,slack=d*RAD/N,step=slack,l0=(-180+x*d)*RAD,b0=(90-y*d)*RAD,mid=c.k/c.l;
        let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,top=0;
        if(v.t<.985){                                       // midt mellem kort og klode: alt undtagen bagsiden
          if(v.t>.5&&n>1&&where(-180+(x+.5)*d,90-(y+.5)*d,0,c).face/c.far<-.35)return;
          top=lerp(flat.k,mid,v.t);x0=y0=0;x1=y1=1;
        }else{
          const near=Math.cos(Math.min(Math.PI,edge+slack))*c.far;
          for(let j=0;j<=N;j++){
            const la=b0-j*step,Y=Math.sin(la),q=Math.cos(la);
            for(let i=0;i<=N;i++){
              const lo=l0+i*step,X=q*Math.sin(lo),Z=q*Math.cos(lo),py=m[1]*X+m[4]*Y+m[7]*Z,pz=m[2]*X+m[5]*Y+m[8]*Z,face=py*c.sin+pz*c.e;
              if(face<near)continue;
              const e=Math.max(1e-4,c.e-pz),px=c.x+(m[0]*X+m[3]*Y+m[6]*Z)*c.k/e,qy=c.y-(py-c.sin)*c.k/e;
              if(px<x0)x0=px;if(px>x1)x1=px;if(qy<y0)y0=qy;if(qy>y1)y1=qy;
              if(px<L||px>R||qy<T||qy>B)continue;
              const tilt=clamp((face-1)/Math.sqrt(Math.max(1e-6,c.far*c.far+1-2*face)),.1,1),k=c.k/e*Math.sqrt(tilt);
              if(k>top)top=k;
            }
          }
        }
        if(x0>x1||x1<0||y1<0||x0>w||y0>h)return;
        if(!top)top=mid;
        const finer=n<TOP&&[0,1,2,3].some(k=>exists(n+1,x*2+(k&1),y*2+(k>>1)));
        if(finer&&top*scale*Math.PI/(1024*2**n)>1.22){for(let k=0;k<4;k++)visit(n+1,x*2+(k&1),y*2+(k>>1));return;}
        list.push([n,x,y]);
      };
      visit(0,0,0);visit(0,1,0);
      return list;
    }
    function choose(v,c,scale){
      const list=pick(v,c,scale);
      for(const [n,x,y] of list){
        let t=tileOf(n,x,y),m=n,X=x,Y=y;
        while(t.state===9&&m)t=tileOf(--m,X>>=1,Y>>=1);      // åbent hav findes kun i de grove trin
        const mid=180/2**m,near=Math.hypot((((X+.5)*mid-180-v.lon+540)%360-180)*Math.cos(v.lat*RAD),90-(Y+.5)*mid-v.lat);
        t.used=frame;ask(t,m*20+near);
        if(m>2){const up=tileOf(m-2,X>>2,Y>>2);up.used=frame;ask(up,(m-2)*20+near-30);}
      }
      pump();
      return list;
    }
    const best=(n,x,y,own)=>{                            // den fineste flise, der er klar, og som dækker (n,x,y)
      for(let m=n;m>=0;m--){const t=tiles.get(m+'/'+(y>>(n-m))+'-'+(x>>(n-m)));if(t?.state===2&&t!==own)return t;}
      return null;
    };
    const cut=(t,n,x,y)=>{const k=1/2**(n-t.n);return [k,k,(x%2**(n-t.n))*k,(y%2**(n-t.n))*k];};

    function paint(now){
      if(dead||!box)return false;
      frame++;
      const time=now/1000,W=canvas.width,H=canvas.height,zoom=view.s/h,c=cam=camera(view);
      bulge=.0013888*view.t*(zoom<4?lerp(5,8,smooth(1.2,4,zoom)):lerp(8,2.4,smooth(1.4,3.6,Math.log(zoom))));
      gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthFunc(gl.LEQUAL);
      const a=[-.46,.52,.72],b=[-.80,.44,.30],sun=a.map((v,i)=>lerp(v,b[i],view.day)),len=Math.hypot(...sun);
      const bind=(unit,t)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);};
      bind(5,high);
      const use=({p,u})=>{
        gl.useProgram(p);
        u.uRot&&gl.uniformMatrix3fv(u.uRot,false,c.m);u.uCam&&gl.uniform4f(u.uCam,c.x,c.y,c.k,c.e);u.uSin&&gl.uniform1f(u.uSin,c.sin);
        u.uNear&&gl.uniform1f(u.uNear,lerp(.1,c.l*.25,view.t));u.uFlat&&gl.uniform3f(u.uFlat,flat.x,flat.y,flat.k);u.uT&&gl.uniform1f(u.uT,view.t);
        u.uSize&&gl.uniform2f(u.uSize,w,h);u.uTime&&gl.uniform1f(u.uTime,time%1000);u.uBulge&&gl.uniform1f(u.uBulge,bulge);u.uHigh&&gl.uniform1i(u.uHigh,5);
        u.uSun&&gl.uniform3f(u.uSun,...sun.map(v=>v/len));u.uDay&&gl.uniform1f(u.uDay,view.day);
        return u;
      };
      gl.disable(gl.DEPTH_TEST);
      if(view.t>.02&&!small){const u=use(star);gl.uniform1f(u.uDpr,W/w);gl.bindVertexArray(vaoStar);gl.drawArrays(gl.POINTS,0,900);}

      /* jorden */
      gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
      const cloud=small||!view.t?0:view.t*(1-smooth(lerp(1.15,3,view.day),lerp(2.3,6,view.day),zoom))*lerp(.55,1,view.day)*(1-(focus.ids.length?focus.level:0)*(1-view.day));
      const clouds=cloud>.01&&fetchOnce('skyer',skies),lights=view.day>.01&&!small&&fetchOnce('bylys',night);
      let u=use(land),fading=false;
      gl.uniform1i(u.uTexA,0);gl.uniform1i(u.uTexB,1);gl.uniform1i(u.uHot,2);gl.uniform1i(u.uSky,3);gl.uniform1i(u.uNat,4);
      bind(2,hot);bind(3,skies);bind(4,night);
      gl.uniform3f(u.uTint,...focus.tint);gl.uniform4f(u.uHotBox,...hotBox);gl.uniform1f(u.uHi,focus.ids.length?focus.level:0);gl.uniform1f(u.uDim,lerp(.74,.60,smooth(1.1,2.6,zoom)));
      gl.uniform1f(u.uCloud,clouds?cloud:0);gl.uniform1f(u.uDrift,breeze);void lights;
      gl.bindVertexArray(vaoLand);
      for(const [n,x,y] of choose(view,c,W/w)){
        const own=tiles.get(n+'/'+y+'-'+x),mine=own?.state===2?own:null,back=best(n,x,y,mine)||mine,d=180/2**n;
        const k=mine?(still||back===mine?1:clamp((performance.now()-mine.born)/320,0,1)):0;
        if(mine&&k<1)fading=true;
        bind(0,back?back.tex:blank);gl.uniform4f(u.uA,...(back?cut(back,n,x,y):[1,1,0,0]));
        if(mine){bind(1,mine.tex);gl.uniform4f(u.uB,1,1,0,0);}
        gl.uniform1f(u.uFade,k);gl.uniform4f(u.uBox,(-180+x*d)*RAD,(90-y*d)*RAD,d*RAD,d*RAD);
        gl.drawElements(gl.TRIANGLES,faces.length,gl.UNSIGNED_SHORT,0);
      }
      gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
      if(view.t>.02){use(glow);gl.bindVertexArray(vaoNone);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}

      /* grænser, lys og buer */
      const lit=focus.ids.length?focus.level:0,white=focus.tint.map(v=>lerp(v,1,.62)),dk=sets?smooth(5,12,zoom)*clamp((7-Math.hypot((view.lon-11.2)*.56,view.lat-56))/3,0,1):0;
      u=use(line);
      const stroke=(set,width,color,alpha,dash=0,air=0)=>{
        if(!set.n||alpha<=0)return;
        gl.uniform1f(u.uW,width);gl.uniform4f(u.uCol,...color,alpha);gl.uniform1f(u.uDash,dash);gl.uniform1f(u.uAir,air);gl.uniform1f(u.uJoin,alpha>.6?.5:0);      // gennemsigtige linjer må ikke lægges oven i hinanden
        gl.bindVertexArray(set.vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,set.n);
      };
      gl.uniform1f(u.uUp,0);
      stroke(inner,1.05,[.95,.98,.94],lerp(.25,.36,view.t)*(1-view.day*.62)*(1-.55*smooth(7,18,zoom)));
      stroke(kommuneLines,1.1,[.95,1,.98],.34*dk);
      const fine=smooth(60,560,hotSize*view.s);                       // små øer drukner ellers i deres egen kant
      stroke(hotLines,lerp(3,8,fine),focus.tint,lerp(.12,.20,fine)*lit*view.t);
      stroke(hotLines,lerp(.9,2,fine),white,lerp(.72,.95,fine)*lit*view.t);
      if(curtain.n&&lit*view.t>.02){
        const v=use(wall);gl.uniform1f(v.uRise,clamp(h*.030,12,60)/view.s*lit*view.t*lerp(.25,1,smooth(1.1,2.8,zoom)));gl.uniform1f(v.uA,.46*lit*view.t*fine);gl.uniform3f(v.uTint,...focus.tint);
        gl.bindVertexArray(curtain.vao);gl.drawArrays(gl.TRIANGLES,0,curtain.n);
      }
      if(arcs.n){
        gl.enable(gl.DEPTH_TEST);u=use(line);gl.uniform1f(u.uUp,0);
        stroke(arcs,7,focus.tint,.22*focus.level*view.t,0,1);
        stroke(arcs,2.6,[1,.96,.84],.96*focus.level*view.t,flow()||flight?3:0,1);
      }
      gl.depthMask(true);
      place();tidy();
      self.onpaint?.(view);
      cam=null;
      return fading;
    }

    /* ── navne på stederne ── */
    let nodes=[],quiet=[],signs=null;
    function label(){
      tags.replaceChildren();
      nodes=focus.pins.map(([lon,lat,name])=>{
        const n=document.createElement('span'),b=document.createElement('b');
        n.className='geoLabel';b.textContent=name;n.append(b);tags.append(n);
        return {n,b,name,text:name,lead:null,lon,lat,wide:0};
      });
      signs=null;
      quiet=focus.names.map(([lon,lat,name])=>{
        const n=document.createElement('i');n.className='geoName';n.textContent=name;tags.append(n);
        return {n,lon,lat};
      });
    }
    function place(){
      const taken=[];
      for(const o of nodes)o.at=where(o.lon,o.lat,land_(o.lon,o.lat));
      // Steder, der ligger oven i hinanden set fra rummet, deler ét skilt, indtil man zoomer ind.
      for(const [i,o] of nodes.entries()){
        o.lead=nodes.slice(0,i).find(q=>!q.lead&&q.at.seen&&o.at.seen&&Math.hypot(q.at.x-o.at.x,q.at.y-o.at.y)<(o.lead===q?34:26))||null;
      }
      for(const o of nodes){
        const all=[o,...nodes.filter(q=>q.lead===o)].map(q=>q.name),text=all.length>3?all.slice(0,2).join(' · ')+' +'+(all.length-2):all.join(' · ');
        if(text!==o.text){o.text=o.b.textContent=text;o.wide=0;}
        o.b.style.display=o.lead?'none':'';
      }
      for(const o of nodes){
        const p=o.at,on=p.seen&&view.t>.8&&focus.level>.35;
        o.n.style.opacity=on?clamp((focus.level-.35)/.4,0,1):0;
        if(!on)continue;
        if(o.lead){o.n.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;continue;}
        o.n.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;
        o.wide=o.wide||o.b.offsetWidth;o.tall=o.tall||o.b.offsetHeight;
        const west=p.x+o.wide+44>w||p.x-o.wide-34>0&&nodes.some(q=>q!==o&&q.lead!==o&&q.at&&q.at.x>p.x+20&&q.at.x<p.x+o.wide+190&&Math.abs(q.at.y-p.y)<90);
        o.n.classList.toggle('west',west);
        let shift=0;const x0=west?p.x-o.wide-28:p.x+28,step=o.tall+6;
        while(taken.some(r=>x0<r[0]+r[2]&&x0+o.wide>r[0]&&Math.abs(r[1]-p.y-shift)<step))shift+=step;
        taken.push([x0,p.y+shift,o.wide]);
        o.b.style.setProperty('--shift',shift+'px');
      }
      if(!signs&&quiet.length){                                 // sidens egne tekster oven på kortet, som bynavnene viger for
        const at=box.getBoundingClientRect();
        signs=[...box.parentElement.querySelectorAll('.eyebrow,.caption,.hintGeo,.atlasCredit,.mapSwitch')].map(n=>n.getBoundingClientRect()).filter(r=>r.width)
          .map(r=>[r.x+r.width/2-at.x,r.y+r.height/2-at.y,r.width/2,r.height/2+10]);
      }
      const names=[...taken.map(([x,y,wide])=>[x+wide/2,y,wide/2+16]),...signs||[]];
      for(const o of quiet){
        const p=where(o.lon,o.lat,land_(o.lon,o.lat));o.wide=o.wide||o.n.offsetWidth;
        const free=p.seen&&view.s>h*9&&Math.abs(p.x-w/2)<(w-o.wide)/2-6&&!names.some(r=>Math.abs(r[0]-p.x)<r[2]+o.wide/2+6&&Math.abs(r[1]-p.y)<(r[3]||22));
        const a=free?clamp((focus.level-.5)*2,0,1)*clamp((view.s/h-9)/8,0,1):0;
        o.n.style.opacity=a;
        if(!a)continue;
        names.push([p.x,p.y,o.wide/2]);
        o.n.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`;
      }
    }

    /* ── fremhævning ── */
    const paper=document.createElement('canvas');paper.width=small?1024:2048;paper.height=small?512:1024;
    let hotBox=[-Math.PI,-Math.PI/2,1/TAU,1/Math.PI],hotSize=1;       // hotSize: det mindste valgte sted i radianer
    function swap(f){
      focus.ids=f.ids||[];focus.pins=f.pins||[];focus.names=f.names||[];focus.tint=f.tint||focus.tint;
      const picked=focus.ids.map(shape).filter(Boolean);
      if(picked.length){                                 // masken dækker kun de valgte steder, så kanten er skarp også tæt på
        let W=180,E=-180,S=90,N=-90;hotSize=9;
        for(const p of picked){
          let a=90,b=-90;for(const l of p.edge)for(const [x,y] of l){W=Math.min(W,x);E=Math.max(E,x);a=Math.min(a,y);b=Math.max(b,y);}
          S=Math.min(S,a);N=Math.max(N,b);hotSize=Math.min(hotSize,(b-a)*RAD);
        }
        const px=(E-W)*.05+.02,py=(N-S)*.05+.02;W-=px;E+=px;S-=py;N+=py;
        const x=paper.getContext('2d'),kx=paper.width/(E-W),ky=paper.height/(N-S);
        x.fillStyle='#000';x.fillRect(0,0,paper.width,paper.height);x.fillStyle='#fff';
        for(const p of picked)for(const a of p.area){
          x.beginPath();
          for(const rings of polygons(a.geometry))for(const r of rings){r.forEach(([lon,lat],i)=>x[i?'lineTo':'moveTo']((lon-W)*kx,(N-lat)*ky));x.closePath();}
          x.fill('evenodd');
        }
        upload(hot,paper,true);hotBox=[W*RAD,S*RAD,1/((E-W)*RAD),1/((N-S)*RAD)];
      }
      const out=[];for(const p of picked)segments(p.edge,out);
      hotLines.fill(out);curtain.fill(picked.flatMap(p=>p.edge));
      const list=[];
      for(const [a,b] of f.arcs||[]){
        const go=G.geoInterpolate(a,b),high=Math.min(.24,G.geoDistance(a,b)*.22),N=56;
        let prev=a,ph=.004;
        for(let i=1;i<=N;i++){
          const p=go(i/N),z=.004+high*Math.sin(Math.PI*i/N);
          p[0]+=360*Math.round((prev[0]-p[0])/360);              // buen må gerne krydse datolinjen
          list.push(prev[0]*RAD,prev[1]*RAD,ph,p[0]*RAD,p[1]*RAD,z,(i-1)/N,i/N);
          prev=p;ph=z;
        }
      }
      arcs.fill(list);label();
    }

    /* ── bevægelse ── */
    function stop(){if(flight){const f=flight;flight=null;f.done(false);}}
    function set(v){stop();spin=0;Object.assign(view,v);touch=performance.now()+170;draw();}
    /* Adresserne på de kortfliser, som en liste af udsnit skal bruge. */
    function wanted(views){
      const urls=new Set(),wide=w;w=Math.max(w,h*2.4);                // visningen Geografi er lavere og bredere end skærmen
      for(const v of views)for(const [n,x,y] of pick({...view,...v},camera({...view,...v}),dpr)){
        if(have[n].has(y+'-'+x)){urls.add('assets/jord/'+n+'/'+y+'-'+x+'.webp');continue;}
        if(!NET||n<5)continue;
        const k=Math.max(0,n-6),X=x>>k,Y=y>>k,m=n-k;                  // højst trin 6; det finere hentes, når det skal ses
        for(const [a,p,q] of [[m,X,Y],[4,x>>(n-4),y>>(n-4)]])for(let i=0;i<16;i++)urls.add(link(a+2,p*4+(i&3),q*4+(i>>2)));
      }
      w=wide;
      for(let n=0;n<4;n++)for(const k of have[n])urls.add('assets/jord/'+n+'/'+k+'.webp');            // hele verden, så ethvert land kan vises
      return [...urls].sort((a,b)=>/^http/.test(a)-/^http/.test(b));                      // vores egne først
    }
    /* Hent fliserne, hvor turen ender, allerede når den begynder. */
    function prepare(goal){
      if(still||!box)return;
      const v={...view,...goal};choose(v,camera(v),dpr);
      for(const t of tiles.values())if(t.used===frame)t.used=frame+240;
    }
    function fly(to,{ms=1700,look=null,hop=1}={}){
      stop();spin=0;
      const from={...view},goal={...view,...to};
      const jump=still||!ms||self.slow;
      if(look&&jump)swap(look);
      if(jump){focus.level=1;Object.assign(view,goal);draw();return Promise.resolve(true);}
      prepare(goal);
      const go=G.geoInterpolate([from.lon,from.lat],[goal.lon,goal.lat]);
      const far=G.geoDistance([from.lon,from.lat],[goal.lon,goal.lat]);
      const whole=1/radius(.80),u0=1/from.s,u1=1/goal.s;
      const rise=hop*(Math.max(0,whole-Math.max(u0,u1))*Math.min(1,far/.55)+whole*.16*Math.min(1,far));
      return new Promise(done=>{
        flight={start:0,ms,done,swapped:!look,step(k){
          const e=ease(k),[lon,lat]=far>1e-4?go(e):[goal.lon,goal.lat],up=Math.sin(Math.PI*e);
          view.lon=lon;view.lat=lat;
          view.s=1/(Math.exp(lerp(Math.log(u0),Math.log(u1),e))+rise*up*up);
          for(const key of ['pitch','x','y','t','day'])view[key]=lerp(from[key],goal[key],e);
          view.pitch*=1-.55*hop*up*up*Math.min(1,far*1.6);          // kameraet retter sig op på de lange ture
          view.sea=lerp(from.sea,goal.sea,Math.min(1,e*1.7));
          if(look){
            if(!this.swapped&&k>.42){swap(look);this.swapped=true;}
            focus.level=k<.42?Math.max(0,Math.min(focus.level,1-k/.3)):clamp((k-.62)/.3,0,1);
          }
        }};
        run();
      });
    }
    function draw(){run();}
    function run(){if(!raf&&box&&built&&!dead)raf=requestAnimationFrame(tick);}
    const flow=()=>alive&&!still&&q===1&&upto(MOVE)===1&&arcs.n>0&&focus.level>.01&&performance.now()<flowing;
    /* Farten er den midterste pause mellem to billeder, så et enkelt hak ikke tæller med.
       Kan computeren ikke følge med, tegnes kloden med færre pixels, mens den bevæger sig, og skarpt igen, når den står stille.
       Er det stadig for tungt to gange i træk, står den stille, og sagerne skifter uden flyvetur. */
    const middle=()=>gaps.sort((a,b)=>a-b)[gaps.length>>1];
    function ease_(m){if(m<28||q<=.46)return false;q=m>90?.45:Math.max(.45,q*.74);return true;}
    function pace(gap,now){
      if(!since){since=now;late=0;gaps=[];return;}
      if(now-since<500)return;
      gaps.push(gap);
      if(now-since<1900)return;
      const m=middle();gaps=[];since=now-500;
      if(ease_(m))return;
      late=m>LAG?late+1:0;
      if(late<2)return;
      slow=m;if(self.slow){spin=0;alive=false;}
    }
    function tick(now){
      raf=0;
      if(!box||dead)return;
      const turn=spin&&!flight?33:16;                          // stille drift ca. 30 billeder i sekundet, alt andet ca. 60, også på skærme med 144 eller 240
      if(then&&now>=then&&now-then<(turn>16?26:10.5)){raf=requestAnimationFrame(tick);return;}
      const gap=then?now-then-turn+16:16,seen=gap<3000&&!document.hidden;then=now;
      if(flight){
        const f=flight;
        if(!f.start){f.start=now;since=0;gaps=[];}
        else if(seen)gaps.push(gap);
        const k=Math.min(1,(now-f.start)/f.ms);
        f.step(k);
        if(k>=1){
          flight=null;
          const m=gaps.length>3?middle():f.ms>1000?(now-f.start)/(gaps.length+1):0;   // næsten ingen billeder på hele turen
          if(m&&!ease_(m))slow=m;
          gaps=[];f.done(true);
        }else if(gaps.length===9&&ease_(middle()))gaps=[];
      }else{
        if(spin&&gap<200){const dt=gap+turn-16;view.lon=((view.lon+spin*dt/1000+540)%360)-180;breeze=(breeze+dt*6e-8)%1;}
        if(seen&&(spin||flow()))pace(gap,now);else since=0;
      }
      take(flight?1:3);
      const waiting=loading+queue.length+arrived.length>0,part=q*upto(MOVE),rough=part<1&&(flight||spin||waiting||now<touch);
      sharpen(rough?part:self.slow?upto(2.1e6):1);
      const fading=paint(now);
      if(flight||spin||fading||arrived.length||rough&&!waiting||flow())run();
      else then=since=0;
    }

    const self={
      canvas,view,ready:Promise.all([ready,mountains,compiled]),radius,where,under,set,fly,stop,resize,wanted,
      get w(){return w;},get h(){return h;},get flying(){return !!flight;},
      get slow(){return slow>LAG;},get quality(){return q;},get flowing(){return flow();},
      get settled(){return built&&!flight&&!raf&&!loading&&!queue.length&&!arrived.length;},     // alt er hentet og tegnet
      fresh(){slow=late=since=0;},                 // prøv igen, når nogen slår flyveturene til
      get dead(){return dead;},
      focus(f){focus.level=1;swap(f);draw();},
      flat(rect,origin){                           // samme placering som forsidens SVG-kort
        const k=Math.min(rect.width/920,rect.height/392);
        flat.k=k*185.01300522314244;
        flat.x=rect.left-origin.left+(rect.width-920*k)/2+(500-40)*k;
        flat.y=rect.top-origin.top+(rect.height-392*k)/2+(272.52070856552155-28)*k;
      },
      drift(v){spin=still||self.slow?0:v;draw();},
      animate(on){alive=on&&!self.slow;flowing=performance.now()+7000;draw();},    // derefter står alt stille, og grafikkortet hviler
      country(lon,lat){return atlas.find(c=>G.geoContains(c,[lon,lat]))?.id||'';},
      /* Alle kommuner i nærheden: [lon,lat,navn] */
      kommuner(lon,lat,deg){
        if(!sets)return [];
        const size=f=>{let a=0;for(const [r] of polygons(f.geometry))for(let i=1;i<r.length;i++)a+=r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1];return Math.abs(a);};
        return sets.dk.map(f=>[...G.geoCentroid(f),f.properties.n,size(f)]).filter(c=>Math.hypot((c[0]-lon)*.56,c[1]-lat)<deg).sort((a,b)=>b[3]-a[3]);
      },
      mount(node,limit=0){                      // limit: loft over antal pixels, når kloden kun er baggrund
        most=limit;if(box===node)return;
        stop();if(box)watcher.disconnect();
        box=node;
        if(!box){canvas.remove();tags.remove();return;}
        w=h=1;q=Math.min(1,q/.74);box.prepend(canvas,tags);watcher.observe(box);resize();
      },
      get box(){return box;}
    };
    return self;
  };
})();
