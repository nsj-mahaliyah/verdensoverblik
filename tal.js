/* Nøgletal, man kan se. Felterne ligger i data.js under stat.viz:
     {type:'prikker',n:378,per:'1.000 mennesker'}          én prik pr. enhed
     {type:'prikker',n:300,of:380,per:'10.000 mennesker'}  resten vises som tomme ringe
     {type:'felter',n:4,of:100,label:'Hos os',rest:'Andre'} store felter, fx 4 af 100
     {type:'dage',n:42}                                    én firkant pr. dag
     {type:'soejler',unit:'mia. kr.',rows:[['2. kvartal',30.8],['3. kvartal',15.5]]} */
window.voTal=(()=>{
  const da=new Intl.NumberFormat('da-DK');
  function count(node,text,still){
    const m=String(text).match(/^(\D*)(\d[\d.]*(?:,\d+)?)(.*)$/s);
    if(still||!m||/[\/–:]/.test(text)||/^[A-ZÆØÅ]/.test(text)){node.textContent=text;return;}
    const end=Number(m[2].replace(/\./g,'').replace(',','.')),dec=(m[2].split(',')[1]||'').length,start=performance.now();
    if(!(end>12)||(/^\d{4}$/.test(m[2]))){node.textContent=text;return;}
    const f=new Intl.NumberFormat('da-DK',{minimumFractionDigits:dec,maximumFractionDigits:dec});
    (function tick(now){
      if(!node.isConnected)return;
      const k=Math.min(1,(now-start)/650),e=1-Math.pow(1-k,3);
      node.textContent=k<1?m[1]+f.format(end*e)+m[3]:text;
      if(k<1)requestAnimationFrame(tick);
    })(start);
  }
  function draw(root,viz,{still,color}){
    if(viz.type==='soejler'){
      const top=Math.max(...viz.rows.map(r=>r[1]));
      root.innerHTML='<div class="bars">'+viz.rows.map(([l,v])=>`<div><b>${String(v).replace('.',',')}</b><i style="--v:${v/top}"></i>${l}</div>`).join('')+'</div><p class="talNote">'+viz.unit+'</p>';
      return;
    }
    const total=Math.max(viz.n,viz.of||0),square=viz.type!=='prikker';
    const note=viz.type==='dage'?`<i class="sq"></i>${da.format(viz.n)} dage`
      :`<i class="${square?'sq':''}"></i>${viz.label||`Hver ${square?'firkant':'prik'} er ${viz.per}`}`+(viz.of?`<i class="dim ${square?'sq':''}" style="margin-left:1rem"></i>${viz.rest||'Resten'}`:'');
    root.innerHTML='<canvas></canvas><p class="talNote">'+note+'</p>';
    const canvas=root.firstChild,ctx=canvas.getContext('2d');let raf=0,start=0,L=null;
    const order=Array.from({length:total},(_,i)=>i);
    function layout(){
      const w=canvas.offsetWidth,h=canvas.offsetHeight,dpr=still?1:Math.min(2,devicePixelRatio||1);
      canvas.width=Math.max(1,w*dpr);canvas.height=Math.max(1,h*dpr);
      let cols=viz.type==='dage'?7:Math.max(1,Math.ceil(Math.sqrt(total*w/Math.max(1,h))));
      let rows=Math.ceil(total/cols),cell=Math.min(w/cols,h/rows);
      if(viz.type!=='dage')for(let c=cols-3;c<cols+4;c++){if(c<1)continue;const r=Math.ceil(total/c),k=Math.min(w/c,h/r);if(k>cell){cell=k;cols=c;rows=r;}}
      return {w,h,dpr,cols,rows,cell,x0:(w-cols*cell)/2,y0:(h-rows*cell)/2};
    }
    function paint(now){
      raf=0;if(!canvas.isConnected){watch.disconnect();return;}
      L=L||layout();const t=still?9:(now-start)/1000,speed=.7/L.cols;let busy=false;
      ctx.setTransform(L.dpr,0,0,L.dpr,0,0);ctx.clearRect(0,0,L.w,L.h);
      for(const i of order){
        const c=i%L.cols,r=Math.floor(i/L.cols),k=Math.min(1,Math.max(0,(t-c*speed-r*speed*.45)/.3));
        if(k<1)busy=true;if(!k)continue;
        const e=1-Math.pow(1-k,3),x=L.x0+(c+.5)*L.cell,y=L.y0+(r+.5)*L.cell+(1-e)*L.cell*.9,q=L.cell*(square?.40:.36)*(.4+.6*e);
        ctx.globalAlpha=e;ctx.beginPath();
        if(square)ctx.roundRect(x-q,y-q,q*2,q*2,q*.32);else ctx.arc(x,y,q,0,7);
        if(i<viz.n){ctx.fillStyle=color;ctx.fill();}else{ctx.strokeStyle='#6f8797';ctx.lineWidth=Math.max(1,L.cell*.05);ctx.stroke();}
      }
      ctx.globalAlpha=1;
      if(busy)raf=requestAnimationFrame(paint);
    }
    const watch=new ResizeObserver(()=>{L=null;if(!raf)raf=requestAnimationFrame(n=>{start=start||n;paint(n);});});
    watch.observe(canvas);
  }
  return {count,draw};
})();
