"""Salen, rute, sidemandssnak, pegepind og klode med rigtige sider mod den lokale server.
Start node meeting.mjs, og kør med Python, Playwright, Pillow og zxing-cpp. Databasen bliver aldrig kontaktet."""
import io
import os
import re
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
from PIL import Image
import zxingcpp

shots = Path(os.environ.get('SHOTS', '/tmp'))
port = os.environ.get('PORT', '8787')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
        args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    errors = []
    def page(w, h):
        tab = browser.new_context(viewport=dict(width=w, height=h), reduced_motion='reduce').new_page()
        tab.on('pageerror', lambda e: errors.append(str(e)))
        tab.route(re.compile(r'^https://'), lambda route: route.abort())
        tab.route_web_socket(re.compile('.*'), lambda ws: None)
        tab.set_default_timeout(12000)
        return tab
    def snap(tab, name):
        tab.wait_for_timeout(300)
        tab.screenshot(path=shots/(name+'.png'))
    def decode(selector):
        return zxingcpp.read_barcode(Image.open(io.BytesIO(screen.locator(selector).first.screenshot()))).text

    screen, phone = page(1366, 768), page(390, 844)
    screen.goto(f'http://localhost:{port}/?lokal&sal=lokal')
    link = decode('.invite [data-qr]')
    assert re.search(r'/salen\.html\?lokal&sal=lokal#[a-z0-9]{10}$', link), link

    # Taleren parrer sin telefon
    screen.click('.start')
    screen.click('#remote')
    pair = decode('#pair a svg')
    phone.goto(pair.replace(urlsplit(pair).hostname, 'localhost'))
    screen.click('#approve')
    phone.wait_for_selector('#connection.ready')
    mirror = phone.frame_locator('#mirror iframe')
    tab = lambda name: phone.click('#tabs [data-tab='+name+']')

    # Publikum scanner koden
    hall = [page(390, 780) for _ in range(5)]
    for p in hall:
        p.goto(link.replace(urlsplit(link).hostname, 'localhost'))
    for p in hall:
        expect(p.locator('#live')).to_have_text('Følger skærmen')
    snap(hall[0], 'sal-velkommen')

    # Aftenens rute styrer rækkefølgen
    tab('library')
    for title in ('Sudan: Over', 'Gaza og Vestbredden'):
        phone.fill('#find', title)
        phone.click('.pick summary')
        phone.click('.addRute')
        expect(phone.locator('.addRute')).to_have_text('Fjern fra ruten')
    phone.fill('#find', '')
    expect(phone.locator('#rute li')).to_have_count(2)
    phone.locator('#rute li').nth(1).locator('[data-r=up]').click()
    expect(phone.locator('#rute li').first).to_contain_text('Gaza')
    phone.evaluate('scrollTo(0,0)')
    snap(phone, 'telefon-rute')
    tab('stage')
    expect(phone.locator('#nextTitle')).to_contain_text('Gaza')
    phone.click('[data-command=next]')
    phone.click('#present')
    expect(screen.locator('#story h1')).to_contain_text('Gaza')
    expect(screen.locator('#ruteBar')).to_contain_text('1 af 2')
    for p in hall:
        expect(p.locator('.story h2')).to_contain_text('Gaza')
    snap(hall[0], 'sal-sag')

    # Før debatten: svarene er skjult for salen, men ikke for taleren
    expect(phone.locator('#hallJoined')).to_have_text('5 telefoner er med')
    phone.click('#hallNext')
    expect(screen.locator('.lens8.open')).to_be_visible()
    for p, choice in zip(hall, (0, 0, 1, 2, 0)):
        p.locator('.opt[data-c]').nth(choice).click()
        expect(p.locator('#amsg')).to_contain_text('Dit svar er sendt')
    expect(screen.locator('.salCount b')).to_have_text('5')
    expect(screen.locator('.salOpt em').first).to_be_hidden()
    expect(phone.locator('#hallBars div').first).to_contain_text('3')
    expect(hall[0].locator('.opt em')).to_have_count(0)
    expect(screen.locator('.salProof').first).to_be_hidden(); expect(hall[0].locator('.opt small')).to_have_count(0)      # beviset kommer først med svarene
    hall[4].locator('.opt[data-c]').nth(1).click()                     # skifter svar
    expect(phone.locator('#hallBars div').first).to_contain_text('2')
    snap(hall[0], 'sal-svar'); snap(phone, 'telefon-salen'); snap(screen, 'skaerm-svar')
    phone.click('#hallNext')
    expect(screen.locator('.lens8.shown')).to_be_visible()
    expect(screen.locator('.salOpt em').first).to_have_text('40 %')
    expect(screen.locator('.salLine')).to_contain_text('Det står lige mellem')
    expect(hall[0].locator('.opt em').first).to_have_text('40 %')
    expect(hall[0].locator('.opt').first).to_be_disabled()
    expect(mirror.locator('.lens8.shown')).to_be_visible()
    expect(screen.locator('.salProof').first).to_be_visible(); expect(hall[0].locator('.opt small')).to_have_count(4)
    snap(hall[0], 'sal-resultat')

    # Sidemandssnak med nedtælling
    phone.click('[data-snak="2"]')
    expect(screen.locator('#snak')).to_be_visible()
    expect(screen.locator('#snak h1')).to_have_text(screen.evaluate("VO.stories.find(s=>s.id==='palaestina-2027').poll.q"))
    expect(phone.locator('#talkLeft')).to_have_text(re.compile(r'^(2:00|1:5\d)$'))
    expect(hall[0].locator('#tid')).to_have_text(re.compile(r'^(2:00|1:5\d)$'))
    expect(mirror.locator('#snak')).to_be_visible()
    phone.click('#talkMore')
    expect(phone.locator('#talkLeft')).to_have_text(re.compile(r'^(3:00|2:5\d)$'))
    snap(phone, 'telefon-snak'); snap(hall[0], 'sal-snak')
    phone.click('#talkStop')
    expect(screen.locator('#snak')).to_be_hidden()
    expect(mirror.locator('#snak')).to_be_hidden()

    # Efter debatten: hvor mange flyttede sig?
    phone.click('#hallNext')
    expect(hall[0].locator('#amsg')).to_contain_text('Før debatten svarede du')
    for p, choice in zip(hall, (1, 0, 1, 2, 1)):
        p.locator('.opt[data-c]').nth(choice).click()
    expect(screen.locator('.salCount b')).to_have_text('5')
    phone.click('#hallNext')
    expect(screen.locator('.salLine')).to_have_text('1 af 5 har skiftet mening')
    expect(phone.locator('#hallNote')).to_contain_text('1 af 5 skiftede mening')
    snap(screen, 'skaerm-flyttet')

    # Svarene overlever, at computeren genindlæses, og koden er den samme
    expect(screen.locator('#joinN')).to_have_text('5 er med')
    screen.reload()
    screen.wait_for_timeout(300)
    screen.keyboard.press('q')
    assert decode('.ab-qr') == link
    screen.keyboard.press('Escape')
    screen.click('[data-lens="10"]')
    expect(screen.locator('.salLine')).to_have_text('1 af 5 har skiftet mening')
    for p in hall[:2]:
        expect(p.locator('#live')).to_have_text('Følger skærmen')

    # Uvedkommende beskeder ændrer ingenting
    room = link.split('#')[1]
    for junk in ({'t':'svar','d':'x','id':'palaestina-2027','p':1,'c':0}, {'t':'svar','d':'a'*16,'id':'findes-ikke','p':0,'c':0},
                 {'t':'svar','d':'b'*16,'id':'palaestina-2027','p':1,'c':0}, {'t':'svar','d':'0'*16,'id':'palaestina-2027','p':1,'c':0}, 7, None):
        screen.evaluate("([r,m])=>fetch('/meet/op-'+r,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(m)})", [room, junk])
    screen.wait_for_timeout(400)
    expect(screen.locator('.salCount b')).to_have_text('5')

    # Ny parring efter genindlæsning. Pegepind og klode.
    screen.click('#remote')
    pair = decode('#pair a svg')
    phone.goto(pair.replace(urlsplit(pair).hostname, 'localhost')); phone.reload()
    screen.click('#approve')
    phone.wait_for_selector('#connection.ready')
    box = phone.locator('#mirror').bounding_box()
    phone.click('#peger')
    phone.mouse.move(box['x']+box['width']*.5, box['y']+box['height']*.5); phone.mouse.down()
    phone.mouse.move(box['x']+box['width']*.7, box['y']+box['height']*.4, steps=6)
    expect(screen.locator('#peg')).to_have_class('on')
    screen.wait_for_timeout(700)
    at = screen.locator('#peg').bounding_box()
    assert abs(at['x']+at['width']/2-1366*.7) < 30 and abs(at['y']+at['height']/2-768*.4) < 30, at
    phone.mouse.up()
    expect(screen.locator('#peg')).not_to_have_class('on')
    phone.click('#peger')
    phone.locator('#views button').nth(2).click()
    phone.click('#present')
    expect(screen.locator('.planet .klode')).to_be_visible()
    expect(phone.locator('#spinHint')).to_be_visible()
    old = screen.evaluate('voApp.rejse.pose()')
    phone.mouse.move(box['x']+box['width']*.3, box['y']+box['height']*.5); phone.mouse.down()
    phone.mouse.move(box['x']+box['width']*.6, box['y']+box['height']*.5, steps=8); phone.mouse.up()
    screen.wait_for_timeout(900)
    new = screen.evaluate('voApp.rejse.pose()'); mine = phone.frames[1].evaluate('voApp.rejse.pose()')
    assert abs(new['lon']-old['lon']) > 5 and abs(new['lon']-mine['lon']) < 1, (old, new, mine)
    snap(phone, 'telefon-klode')

    # Telefonen skifter forside, og »Næste« åbner den sag, der lyser
    phone.click('.extra summary')
    screen.evaluate("location.hash='overblik'"); expect(screen.locator('.ophaeng')).to_be_visible(); expect(mirror.locator('.ophaeng h2')).to_be_visible(); expect(phone.locator('#front')).to_be_checked()
    phone.locator('#front').uncheck(); expect(screen.locator('.tiles')).to_be_visible(); expect(mirror.locator('.ophaeng')).to_be_hidden()
    phone.locator('#front').check(); expect(screen.locator('.ophaeng')).to_be_visible(); expect(mirror.locator('.ophaeng h2')).to_be_visible()

    # Månedens rejse fra telefonen
    phone.click('[data-command=film]')
    expect(screen.locator('#sky.film .skyCard strong')).to_contain_text('Gaza')
    expect(mirror.locator('#sky.film')).to_be_visible()
    expect(hall[0].locator('#nu h1')).to_have_text('Se op på skærmen')
    phone.click('#resume')
    expect(screen.locator('#sky.film')).to_have_count(0)

    # Afrunding, kilder og kopi af aftenens svar
    phone.click('.extra summary')
    phone.click('[data-command=afslutning]')
    expect(screen.locator('.salStrip')).to_contain_text('5telefoner var med')
    hall[0].click('#nu [data-tab=sager]')
    expect(hall[0].locator('.item.seen')).to_have_count(1)
    snap(hall[0], 'sal-kilder')
    report = screen.evaluate('voApp.sal.report().text')
    assert 'Før: ' in report and 'Efter: ' in report and '1 af 5 skiftede mening' in report, report

    # Prøvesal må aldrig blande sig med rigtige svar
    screen.evaluate("location.hash='sudan-flugt'"); screen.keyboard.press('Shift+S'); screen.click('[data-lens="10"]')
    expect(screen.locator('.salTrial')).to_be_visible()
    screen.click('.salNext'); expect(screen.locator('.salCount b')).to_have_text('36', timeout=15000)
    screen.keyboard.press('Shift+S')
    expect(screen.locator('.salTrial')).to_have_count(0)
    assert screen.evaluate('voApp.sal.report().joined') == 5
    assert 'Sudan' not in screen.evaluate('voApp.sal.report().text')
    for p in [phone, *hall]:
        assert p.evaluate('document.body.scrollWidth<=innerWidth'), p.url
    assert not errors, errors
    print('OK')
