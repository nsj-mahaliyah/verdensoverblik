"""Check the December presentation, with the local server running on port 8787."""
import os
import re
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
        args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    p = browser.new_page(reduced_motion='reduce')
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.route(re.compile(r'^https://'), lambda r: r.abort())
    p.route_web_socket(re.compile('.*'), lambda ws: None)
    p.goto('http://localhost:8787/?lokal#overblik')
    p.evaluate('document.fonts.ready')
    for w,h in [(1920,1080),(1366,768),(1280,720),(390,844),(1024,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        problems = p.evaluate("""async ([w,h])=>{
          const problems=[];
          function check(e,desc){
            if(e.scrollWidth>e.clientWidth+3||(w>900&&e.scrollHeight>e.clientHeight+3))problems.push(desc);
          }
          async function visit(id){
            if(location.hash==='#'+id)return;
            location.hash=id;
            await new Promise(r=>window.addEventListener('hashchange',r,{once:true}));
          }
          for(const s of VO.stories){
            await visit(s.id);
            const buttons=document.querySelectorAll('.lenses button');
            if(buttons.length!==voModes.length||[...buttons].some(b=>b.hidden))problems.push(s.id);
            for(const b of buttons){
              b.click();
              check(document.querySelector('.edition')||document.querySelector('.opening'),s.id+' '+b.textContent);
              check(document.querySelector('#story'),s.id+' section');
              const ask=document.querySelector('.solveBtn');
              if(ask){                                   // problemet først, så løsningen
                if(document.querySelector('.solve.solved'))problems.push(s.id+' vist for tidligt');
                ask.click();
                const e=document.querySelector('.solve.solved');
                if(!e||+(getComputedStyle(e).getPropertyValue('--k')||1)<.75)problems.push(s.id+' løsning for lille');
                check(e,s.id+' løsning vist');
              }
            }
          }
          for(const old of [true,false]){voApp.forside.on=!old;await visit('start');await visit('overblik');check(document.querySelector('.screen.on'),'forside '+(old?'gammel':'ny'));}
          for(const page of ['overblik','lokalt','mellemosten','globalt','usa','kina','danmark','afstemning','afslutning','start']){
            await visit(page);
            check(document.querySelector('.screen.on'),page);
          }
          return problems;
        }""",[w,h])
        assert not problems, (w,h,problems)
    for path in ['arkiv/2026-11/','salen.html','spoerg.html','stem.html','admin.html','fotos.html','metode.html']:
        p.goto('http://localhost:8787/'+path)
        assert p.evaluate('document.body.scrollWidth <= innerWidth'), path
    assert not errors, errors
    browser.close()
    print('OK')
