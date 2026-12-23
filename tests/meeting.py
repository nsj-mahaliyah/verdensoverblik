"""Start node meeting.mjs, then run with Python, Playwright, Pillow and zxing-cpp."""
import io
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
from PIL import Image
import zxingcpp

shots = Path(os.environ.get("SHOTS","/tmp"))
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
    errors = []
    def page(w,h):
        tab = browser.new_page(viewport={"width":w,"height":h},reduced_motion="reduce")
        tab.on('pageerror',lambda e: errors.append(str(e)))
        tab.route('https://**',lambda route:route.abort())
        tab.route_web_socket('**',lambda ws:None)
        tab.set_default_timeout(10000)
        return tab

    screen = page(1366,768)
    phone = page(390,844)
    def snap(tab,name):
        tab.wait_for_timeout(350)
        tab.screenshot(path=shots/(name+'.png'))

    def decode(selector):
        image = Image.open(io.BytesIO(screen.locator(selector).first.screenshot()))
        return zxingcpp.read_barcode(image).text

    screen.goto('http://localhost:8787/?lokal')
    snap(screen,'aabning')
    screen.click('.start')
    snap(screen,'kort')
    assert decode('.askhome .aq').endswith('/spoerg.html')
    screen.click('#remote')
    link = decode('#pair a svg')
    assert link == screen.locator('#pair a').get_attribute('href')
    assert urlsplit(link).hostname in screen.evaluate("async()=>await (await fetch('/addresses')).json()") + ['localhost']
    # The test runner only routes loopback to its local web server.
    phone.goto(link.replace(urlsplit(link).hostname, 'localhost'))
    expect(screen.locator('#approve')).to_be_visible()
    code = phone.inner_text('#connection').split()[1]
    assert code in screen.inner_text('#pair p')
    expect(phone.locator('#only')).to_be_disabled()
    screen.click('#approve')
    phone.wait_for_selector('#connection.ready')
    phone.select_option('#storyChoice',screen.evaluate('VO.stories[0].id'))
    phone.select_option('#topic','Islam')
    snap(phone,'telefon')
    expect(screen.locator('#focus')).to_be_hidden()
    phone.click('#only')
    expect(screen.locator('#focus')).to_be_visible()
    assert not screen.inner_text('#focusPast')
    phone.click('#full')
    expect(screen.locator('#focusPast')).not_to_be_empty()
    snap(screen,'sporgsmaal')
    snap(phone,'kladde')
    phone.click('[data-command=overblik]')
    expect(screen.locator('#focus')).to_be_hidden()
    # Exercise the moderator flow with a fixture. No access to live meeting data.
    phone.route('**/rest/v1/rpc/vo_q_list',lambda route:route.fulfill(json=[
        dict(id=14,status='afventer',text='Hvad er zakat?',created_at='2026-12-01T10:00:00Z')]))
    phone.route('**/rest/v1/vo_state*',lambda route:route.fulfill(json=[]))
    phone.fill('#code','test')
    phone.click('#loginBtn')
    phone.click('[data-prepare]')
    expect(phone.locator('#question')).to_have_value('Hvad er zakat?')
    expect(screen.locator('#focus')).to_be_hidden()
    phone.click('#clear')
    question='Hvordan kan vi hjælpe en nabo, der føler sig alene?'
    phone.fill('#question',question)
    phone.click('#only')
    expect(screen.locator('#focusQ')).to_have_text(question)
    expect(screen.locator('#focusBody aside')).to_be_hidden()
    snap(screen,'uden-kort')
    phone.fill('#question','W'*300)
    phone.fill('#situation','ش'*250)
    phone.fill('#background','W'*400)
    phone.fill('#source','M'*160)
    phone.select_option('#place','Syrien')
    phone.click('#full')
    expect(screen.locator('#focusPlace')).to_have_text('Syrien')
    for w,h in [(1920,1080),(1280,720),(1024,768)]:
        screen.set_viewport_size(dict(width=w,height=h))
        screen.wait_for_timeout(180)
        assert screen.locator('#focus article').evaluate('e=>e.scrollHeight<=e.clientHeight+1 && e.scrollWidth<=e.clientWidth+1')
    phone.click('[data-command=qr]')
    assert decode('.ab-qr').endswith('/spoerg.html')
    phone.click('.extra summary')
    phone.click('[data-command=afstemning]')
    assert decode('.vt-qr .qr').endswith('/stem.html')
    phone.click('[data-command=danmark]')
    expect(screen.locator('#cat')).to_be_visible()
    phone.click('[data-command=blank]')
    expect(screen.locator('#blank')).to_have_class('blank on')
    phone.click('[data-command=return]')
    expect(screen.locator('#blank')).to_have_class('blank')
    phone.reload()
    phone.wait_for_selector('#connection.ready')
    phone.click('[data-command=overblik]')
    expect(screen.locator('#home')).to_be_visible()
    assert phone.evaluate("document.body.scrollWidth===innerWidth")
    screen.click('#remote')
    screen.click('#disconnect')
    expect(phone.locator('[data-command=overblik]')).to_be_disabled(timeout=12500)
    assert not errors,errors
    print('OK')
