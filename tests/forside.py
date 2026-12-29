"""Forsiden med én sag ad gangen: skift, rækkefølge, rute og plads på alle skærme. Kræver den lokale server (node meeting.mjs)."""
import json
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

shots = Path(os.environ.get('SHOTS', '/tmp'))
port = os.environ.get('PORT', '8787')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
        args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    errors = []
    def page(url, script=''):
        p = browser.new_context(viewport=dict(width=1920, height=1080)).new_page()
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.route(re.compile(r'^https://'), lambda r: r.abort()); p.route_web_socket(re.compile('.*'), lambda ws: None)
        if script: p.add_init_script(script)
        p.goto(f'http://localhost:{port}/?lokal{url}#overblik'); p.wait_for_function('window.voApp'); p.evaluate('document.fonts.ready')
        return p
    p = page('')
    home, box = p.locator('#home'), p.locator('.ophaeng')
    lit = lambda: p.evaluate('voApp.forside.lit')
    at = lambda: p.evaluate('location.hash')

    # Den nye forside åbner først. V skifter, og valget huskes
    expect(p.locator('.tiles')).to_be_hidden(); expect(box).to_be_visible()
    p.keyboard.press('v'); expect(p.locator('.tiles')).to_be_visible(); expect(p.locator('#bred')).to_be_hidden()
    p.reload(); expect(p.locator('.tiles')).to_be_visible(); expect(p.locator('#bred')).to_be_hidden()
    p.keyboard.press('v'); expect(box).to_be_visible(); p.reload(); expect(box).to_be_visible()
    g = page('&forside=gammel'); expect(g.locator('.tiles')).to_be_visible(); expect(g.locator('#bred')).to_be_hidden()

    # Pil frem går overblikket igennem og åbner så den første sag. Bagefter lyser den næste, ingen har set.
    main = p.evaluate("[...document.querySelectorAll('.rad button')].map(b=>b.dataset.sag)")
    assert len(main) == 6 and lit() == main[0]
    for s in main[1:]: p.keyboard.press('ArrowRight'); assert lit() == s and at() == '#overblik'
    p.keyboard.press('ArrowLeft'); assert lit() == main[4]
    p.keyboard.press('ArrowRight'); p.keyboard.press('ArrowRight'); expect(p.locator('#story')).to_be_visible(); assert at() == '#' + main[0]
    p.evaluate("location.hash='overblik'"); expect(box).to_be_visible(); assert lit() == main[1]
    expect(p.locator('.rad button.set')).to_have_count(1)
    p.keyboard.press('Enter'); expect(p.locator('#story')).to_be_visible(); assert at() == '#' + main[1]
    p.evaluate("location.hash='overblik'"); p.locator('.rad button').nth(4).hover(); assert lit() == main[4]
    box.click(); expect(p.locator('#story')).to_be_visible(); assert at() == '#' + main[4]
    for s in main: p.evaluate(f"location.hash='{s}'"); expect(p.locator('#story')).to_be_visible()
    p.evaluate("location.hash='overblik'"); expect(box).to_contain_text('Alle hovedsager er vist')
    p.keyboard.press('ArrowRight'); expect(p.locator('#outro')).to_be_visible()

    # Tråden rammer stedet, og intet rører hinanden, på alle skærme
    p.evaluate("location.hash='overblik'")
    for w, h in ((1920, 1080), (1366, 768), (1280, 720), (1024, 768), (2560, 1080), (3840, 2160)):
        p.set_viewport_size(dict(width=w, height=h)); p.wait_for_timeout(200)
        for s in p.evaluate('VO.stories.map(s=>s.id)'):
            wrong = p.evaluate("""s=>{voApp.forside.light(s);const q=n=>document.querySelector('#bred '+n)?.getBoundingClientRect(),box=q('.ophaeng'),row=q('.rad'),t=q('.traad'),dot=q('.sted.lys circle'),bad=[];
              if(box.bottom>row.top-4)bad.push('overskriften rører raden');if(row.bottom>innerHeight+1||box.left<0||box.right>innerWidth)bad.push('uden for skærmen');
              if(dot){const x=dot.left+dot.width/2;if(Math.abs(t.left+t.width/2-x)>2||t.top<dot.top||t.top>dot.bottom+6)bad.push('tråden er skæv');if(x<box.left||x>box.right)bad.push('tråden rammer ikke overskriften');if(dot.top<q('.jord').top)bad.push('stedet ligger uden for kortet');}
              return bad;}""", s)
            assert not wrong, (w, h, s, wrong)
    p.set_viewport_size(dict(width=1920, height=1080)); p.evaluate("voApp.forside.light('usa-iran')"); p.screenshot(path=shots/'forside-ny.png')
    # på en telefon er det altid den almindelige forside
    p.set_viewport_size(dict(width=390, height=844)); expect(p.locator('#bred')).to_be_hidden(); expect(p.locator('.tiles')).to_be_visible()
    assert p.evaluate('[voApp.forside.on,voApp.forside.lit,voApp.forside.next]') == [False, '', '']
    # også i et højt, smalt vindue. Her åbner pil frem afrundingen, som den gamle forside altid har gjort
    p.set_viewport_size(dict(width=1080, height=1920)); expect(p.locator('.tiles')).to_be_visible(); assert not p.evaluate('voApp.forside.on')
    p.keyboard.press('ArrowRight'); expect(p.locator('#outro')).to_be_visible(); p.evaluate("location.hash='overblik'")
    p.set_viewport_size(dict(width=1920, height=1080)); expect(box).to_be_visible(); assert p.evaluate('voApp.forside.on')

    # Er flyveturene slået til, begynder de som det kort, der allerede er på skærmen
    f = page('', "localStorage.setItem('vo-flyv','1')")
    f.wait_for_function('voApp.rejse.klode()'); f.evaluate("Object.defineProperty(voApp.rejse.klode(),'slow',{get:()=>false})"); f.wait_for_function('voApp.rejse.able')
    f.evaluate("(()=>{const k=voApp.rejse.klode(),flat=k.flat;k.flat=(r,o)=>{window.start=r;flat(r,o);};})()")
    svg = f.evaluate("(()=>{const r=document.querySelector('#bred .steder').getBoundingClientRect();return [r.left,r.width]})()")
    f.locator('.rad button').first.click(); expect(f.locator('#sky')).to_have_class(re.compile('flat'))
    first = f.evaluate('window.start'); assert abs(first['width']-svg[1]*.92) < 1 and abs(first['left']-svg[0]-svg[1]*.04) < 1, (first, svg)
    expect(f.locator('#cat')).to_be_visible(timeout=30000); expect(f.locator('#sky')).to_be_hidden(timeout=30000)

    # Med en rute fra telefonen er det rutens sager og numre
    route = ['sudan-flugt', 'libanon-unifil', 'boliglisten', 'letland', 'usa-iran', 'kina-chip', 'skoleloeft', 'akutteam']
    r = page('', f"localStorage.setItem('vo-rute-2026-12',{json.dumps(json.dumps(route))})")
    numbers = lambda: r.evaluate("[...document.querySelectorAll('.rad i')].map(n=>n.textContent).join('')")
    assert numbers() == '123456' and r.evaluate('voApp.forside.lit') == route[0]
    for _ in route[1:]: r.keyboard.press('ArrowRight')
    assert numbers() == '345678' and r.evaluate('voApp.forside.lit') == route[-1]
    r.keyboard.press('3'); expect(r.locator('#story')).to_be_visible(); assert r.evaluate('location.hash') == '#' + route[4]
    assert not errors, errors
    print('OK')
