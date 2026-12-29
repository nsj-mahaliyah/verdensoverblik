"""Storskærmen skal svare med det samme og ikke arbejde, når den står stille.
Kør: python tests/hurtig.py   (kræver playwright)"""
import os, re, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).parent.parent
port = 8796
server = subprocess.Popen(['node', 'meeting.mjs'], cwd=root, env=dict(os.environ, PORT=str(port)), stdout=subprocess.PIPE, text=True)
assert server.stdout.readline()
fejl = []

def skal(ok, tekst):
    if not ok: fejl.append(tekst)

try:
    with sync_playwright() as pw:
        exe = '/opt/pw-browsers/chromium'
        browser = pw.chromium.launch(executable_path=exe if Path(exe).exists() else None, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        context = browser.new_context(viewport=dict(width=1366, height=768))
        page = context.new_page(); page.set_default_timeout(20000)
        page.on('pageerror', lambda e: fejl.append('sidefejl: ' + str(e)[:160]))
        page.route(re.compile(r'^https://'), lambda r: r.abort()); page.route_web_socket(re.compile('.*'), lambda ws: None)
        # testmaskinen har intet grafikkort. Her lader vi, som om den kan følge med, så intet slås fra af den grund
        kilde = (root / 'klode.js').read_text().replace('function ease_(m){', 'function ease_(m){return false;').replace('get slow(){return slow>LAG;}', 'get slow(){return false;}')
        page.route('**/klode.js*', lambda r: r.fulfill(body=kilde, content_type='text/javascript'))
        page.add_init_script("window.__n=0;const o=requestAnimationFrame;window.requestAnimationFrame=f=>{__n++;return o(f)};")
        cdp = context.new_cdp_session(page); cdp.send('Performance.enable')
        layouts = lambda: next(m['value'] for m in cdp.send('Performance.getMetrics')['metrics'] if m['name'] == 'LayoutCount')

        # 1. Når skærmen står stille, må intet køre i ring
        def ro(navn, vent=2600):
            page.wait_for_timeout(vent); page.evaluate('__n=0'); a = layouts(); page.wait_for_timeout(1500)
            evige = page.evaluate("document.getAnimations({subtree:true}).filter(a=>a.playState==='running'&&a.effect?.getTiming().iterations===Infinity).map(a=>a.animationName)")
            skal(not evige, f'{navn}: animationer uden ende {sorted(set(evige))}')
            skal((layouts() - a) / 1.5 < 4, f'{navn}: {(layouts() - a) / 1.5:.0f} layout i sekundet i ro')
            skal(page.evaluate('__n') / 1.5 < 4, f"{navn}: tegner {page.evaluate('__n') / 1.5:.0f} gange i sekundet i ro")
        page.goto(f'http://localhost:{port}/?lokal#overblik'); ro('forside')
        page.keyboard.press('v'); ro('gammel forside'); page.keyboard.press('v')
        page.evaluate("location.hash='mellemosten'"); ro('område')
        page.evaluate("location.hash='usa-iran'"); ro('sag')
        page.locator('[data-lens="2"]').click(); page.wait_for_timeout(9000); page.wait_for_function('voApp.rejse.klode().settled'); ro('Geografi', 400)
        page.evaluate("location.hash='afstemning'"); ro('afstemning')

        # 2. Et tryk skal kunne ses med det samme
        page.evaluate("location.hash='overblik'"); page.wait_for_timeout(1500)
        page.evaluate("""()=>{window.tryk=(gør,klar)=>new Promise(ok=>{const t=performance.now();gør();const f=()=>{const n=performance.now()-t,s=document.querySelector('#sky');if(klar()&&!s.className||n>9000)ok(Math.round(n));else setTimeout(f,8)};f()});}""")
        page.wait_for_timeout(1500)
        på = "const on=(id,t)=>{const s=document.querySelector('#'+id);return s.classList.contains('on')&&(!t||s.textContent.includes(t))};const tast=k=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));"
        for navn, gør, klar in (('forside til område', "tast('1')", "on('cat')"), ('område til sag', "document.querySelector('#cat [data-open]').click()", "on('story')"),
                                ('næste sag', "window.__h=location.hash;tast('ArrowRight')", "location.hash!==__h&&on('story',VO.stories.find(s=>'#'+s.id===location.hash)?.title)"),
                                ('sag til forside', "location.hash='overblik'", "on('home')"),
                                ('klik på en sag i raden', "document.querySelector('.rad [data-go]').click()", "on('cat')")):
            ms = page.evaluate(f"()=>{{{på}return tryk(()=>{{{gør}}},()=>{klar})}}"); print(f'{navn}: {ms} ms')
            skal(ms < 250, f'{navn}: siden kan først bruges efter {ms} ms'); page.wait_for_timeout(900)

        # 3. Kloden på velkomsten er en baggrund: ca. 30 billeder i sekundet og højst 1920 × 1080 pixels, også på en 4K-skærm
        page.set_viewport_size(dict(width=2560, height=1440)); page.goto('about:blank'); page.goto(f'http://localhost:{port}/?lokal#start')
        page.wait_for_function("document.querySelector('.drift.live .klode')"); page.wait_for_timeout(4000)
        pixels = page.evaluate("(()=>{const c=document.querySelector('.drift.live .klode');return c.width*c.height})()")
        skal(pixels < 2.2e6, f'velkomst: kloden tegnes med {pixels/1e6:.1f} mio. pixels')
        browser.close()
finally:
    server.kill()
print('OK' if not fejl else 'FEJL\n- ' + '\n- '.join(fejl))
sys.exit(bool(fejl))
