"""Flyveture, Månedens rejse og den levende klode med bevægelse slået til.
Kræver den lokale server (node meeting.mjs). Kører også på en computer uden grafikkort, bare langsomt."""
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

shots = Path(os.environ.get('SHOTS', '/tmp'))
port = os.environ.get('PORT', '8787')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
        args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    p = browser.new_page(viewport=dict(width=1000, height=600))
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.route(re.compile(r'^https://'), lambda r: r.abort())
    p.route_web_socket(re.compile('.*'), lambda ws: None)
    p.set_default_timeout(30000)
    sky, card = p.locator('#sky'), p.locator('.skyCard strong')
    def fast():       # testmaskinen er langsom; mål ikke farten her
        p.evaluate("Object.defineProperty(voApp.rejse.klode(),'slow',{get:()=>false})")
        p.wait_for_function('voApp.rejse.able')
    p.goto(f'http://localhost:{port}/?lokal&forside=gammel#start')
    p.wait_for_function("document.querySelector('.drift.live .klode')")
    p.evaluate("Object.defineProperty(voApp.rejse.klode(),'slow',{get:()=>false})")
    p.click('.start'); expect(p.locator('#home')).to_be_visible()
    assert p.evaluate('voApp.rejse.calm')                              # flyveturene er slået fra, til nogen beder om dem
    p.locator('.mk[data-go=mellemosten]').click(); expect(p.locator('#cat')).to_be_visible(timeout=1000); assert not sky.is_visible()
    p.keyboard.press('Escape'); expect(p.locator('#home')).to_be_visible()
    p.evaluate('voApp.rejse.calm=false'); fast()
    assert not sky.is_visible()                                        # ingen flyvetur til forsiden

    # Kortet på forsiden folder sig sammen og lander på området
    p.evaluate("(()=>{window.fold=1;const k=voApp.rejse.klode(),see=()=>{if(document.querySelector('#sky.on'))fold=Math.min(fold,k.view.t);requestAnimationFrame(see);};see();})()")
    p.locator('.mk[data-go=mellemosten]').click()
    expect(sky).to_have_class(re.compile('on'))
    expect(card).to_have_text('Mellemøsten')
    expect(p.locator('#cat')).to_be_visible(); expect(sky).to_be_hidden()
    assert p.evaluate('fold') < .6                                     # turen begyndte som fladt kort

    # Fra område til sag, og videre midt i flyveturen
    p.locator('#cat .card.main').click()
    expect(card).to_contain_text('Gaza')
    p.keyboard.press('ArrowRight')
    expect(card).to_contain_text('Libanon')
    assert p.evaluate('location.hash') == '#libanon-unifil'
    assert not p.evaluate("(document.querySelector('#sky.on')?.click(),voApp.rejse.flying)")   # et klik springer resten over
    expect(sky).to_be_hidden(); expect(p.locator('#story h1')).to_contain_text('Libanon')
    p.keyboard.press('Escape'); expect(p.locator('#cat')).to_be_visible()
    assert not sky.is_visible()                                        # tilbage går uden omvej

    # Geografi: træk, hjul og klik på et land
    p.evaluate("location.hash='usa-iran'"); expect(p.locator('#story h1')).to_contain_text('Iran'); expect(sky).to_be_hidden()
    p.click('[data-lens="2"]'); p.wait_for_function('!voApp.rejse.klode().flying')
    a = p.evaluate('voApp.rejse.pose()')
    p.mouse.move(500, 380); p.mouse.down(); p.mouse.move(620, 380, steps=5); p.mouse.up()
    p.mouse.wheel(0, -300); p.wait_for_timeout(500)
    b = p.evaluate('voApp.rejse.pose()')
    assert b['lon'] < a['lon']-3 and b['z'] > a['z']*1.2, (a, b)
    p.evaluate("(()=>{const e=voApp.rejse.klode();e.set({lon:30,lat:27,s:e.radius(.8),pitch:0,x:.5,y:.5})})()"); p.wait_for_timeout(300)
    box = p.locator('.planet').bounding_box()
    p.mouse.click(box['x']+box['width']/2, box['y']+box['height']/2)
    expect(p.locator('.klodeTags .geoLabel b')).to_have_count(1)
    expect(p.locator('.klodeTags .geoLabel b')).to_have_text('Egypten')

    # Rolige skift: ingen flyveture
    p.evaluate('voApp.rejse.calm=true'); p.evaluate("location.hash='kina-chip'")
    expect(p.locator('#story h1')).to_contain_text('chip', timeout=1500); assert not sky.is_visible()
    p.evaluate('voApp.rejse.calm=false')

    # Månedens rejse kan springes frem og stoppes
    p.keyboard.press('r'); expect(sky).to_have_class(re.compile('film')); expect(card).to_contain_text('Gaza')
    p.keyboard.press('ArrowRight'); expect(card).to_contain_text('Sudan')
    for _ in range(5): p.keyboard.press('ArrowRight')
    expect(card).to_have_text('Hvad vil du tale om først?'); expect(p.locator('.skyEnd [data-qr] svg')).to_be_visible()
    p.keyboard.press('Escape'); expect(sky).to_be_hidden(); expect(p.locator('#story')).to_be_visible()

    # Vælges en sag midt i rejsen, stopper rejsen helt og tager ikke kloden med sig videre
    p.keyboard.press('r'); expect(sky).to_have_class(re.compile('film'))
    p.evaluate("location.hash='letland'"); expect(sky).to_be_hidden(); p.locator('[data-lens="2"]').click()
    names = p.locator('.klodeTags .geoLabel b'); expect(names).to_have_text(['Danmark', 'Letland'])
    p.wait_for_timeout(8500); expect(names).to_have_text(['Danmark', 'Letland']); assert p.evaluate('voApp.rejse.at') == -1

    # Uden WebGL2 bruges det faste kort, og siden skifter uden flyveture
    q = browser.new_page(viewport=dict(width=1000, height=600)); q.on('pageerror', lambda e: errors.append(str(e)))
    q.route(re.compile(r'^https://'), lambda r: r.abort()); q.route_web_socket(re.compile('.*'), lambda ws: None)
    q.add_init_script("const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl2'?null:g.call(this,t,...a)}")
    q.goto(f'http://localhost:{port}/?lokal&forside=gammel#overblik'); q.wait_for_timeout(1200)
    q.click('[data-tile=usa]'); expect(q.locator('#cat')).to_be_visible()
    q.evaluate("location.hash='usa-iran'"); q.click('[data-lens="2"]')
    expect(q.locator('.planet .orbit canvas')).to_be_visible(timeout=20000)
    q.evaluate("location.hash='overblik'"); q.wait_for_timeout(500); q.keyboard.press('r'); q.wait_for_timeout(500)
    expect(q.locator('#home')).to_be_visible()

    # Månedens satellitbilleder gemmes, også når siden åbner direkte på forsiden, og ikke på en telefon
    for wide in (True, False):
        m = browser.new_page(viewport=dict(width=1366 if wide else 390, height=768)); m.on('pageerror', lambda e: errors.append(str(e)))
        m.route(re.compile(r'^https://'), lambda r: r.abort()); m.route_web_socket(re.compile('.*'), lambda ws: None)
        m.goto(f'http://localhost:{port}/?lokal#overblik'); m.wait_for_timeout(800)
        tiles = [u for u in m.evaluate('voApp.rejse.wanted()') if 'assets/jord/' in u]; levels = {int(u.split('/jord/')[1][0]) for u in tiles}
        assert levels >= {0, 1, 2, 3, 4, 7, 8} if wide else not tiles, (wide, levels, len(tiles))
        m.close()

    # Farten: et enkelt hak standser ikke kloden, men er computeren for langsom, står den stille, og siden skifter uden flyvetur
    no_drawing = "for(const k of ['drawElements','drawArrays','drawArraysInstanced'])WebGL2RenderingContext.prototype[k]=()=>{};"
    slow_frames = "window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),160);"
    for slow in (False, True):
        t = browser.new_page(viewport=dict(width=1000, height=600)); t.on('pageerror', lambda e: errors.append(str(e)))
        t.route(re.compile(r'^https://'), lambda r: r.abort()); t.route_web_socket(re.compile('.*'), lambda ws: None)
        t.add_init_script("localStorage.setItem('vo-flyv','1');"+no_drawing+(slow_frames if slow else ''))      # valget huskes fra gang til gang
        t.goto(f'http://localhost:{port}/?lokal&forside=gammel#start'); t.wait_for_function("document.querySelector('.drift.live .klode')")
        if slow: t.wait_for_function('voApp.rejse.klode().slow', timeout=20000)
        else:
            t.wait_for_timeout(1500); t.evaluate("(()=>{const s=performance.now();while(performance.now()-s<900);})()"); t.wait_for_timeout(5000)
        a = t.evaluate('voApp.rejse.klode().view.lon'); t.wait_for_timeout(700); b = t.evaluate('voApp.rejse.klode().view.lon')
        assert (a == b) == slow, (slow, a, b)
        assert t.evaluate('[voApp.rejse.able,voApp.rejse.calm]') == [not slow, slow]
        if slow:
            t.click('.start'); t.locator('.mk[data-go=mellemosten]').click()
            expect(t.locator('#cat')).to_be_visible(timeout=1500); assert not t.locator('#sky').is_visible()
            t.evaluate('voApp.rejse.calm=false'); assert t.evaluate('voApp.rejse.able')      # telefonen kan bede om et nyt forsøg
        t.close()
    assert not errors, errors
    print('OK')
