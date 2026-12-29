# Månedens Verdensoverblik

Månedlig storskærms-præsentation (6 områder: Lokalt, Danmark, Globalt, Mellemøsten, USA, Kina) til månedsmødet.

- `index.html` – storskærmen (bygges fra `src/index.template.html`)
- `salen.html` – publikums side på telefonen. Følger storskærmen
- `admin.html` – mødelederens styring på telefonen
- `data.js` – alt månedens indhold: sager, svarmuligheder, steder, nøgletal, Top 5, åbning og afrunding
- `ayat.js` – versene i visningen Perspektiv
- `klode.js`, `rejse.js` – den levende klode, Månedens rejse og flyveturene
- `forside.js`, `forside.css` – forsiden med én sag ad gangen (V skifter til den tidligere)
- `salen.js` – salens svar, sidemandssnak og prøvesal på storskærmen
- `tal.js` – nøgletal som prikker, felter, dage og søjler
- `img/` – HD-billeder (op til 2560 px) · `img/sm/` – små versioner
- `src/` – skabelon, kort og byggenoter (se `src/LAESMIG.md`)

Opdateres én gang om måneden.

## Mødeleder

Se [startvejledningen](START-HER.md) for privat parring, telefonstyring og spørgsmål fra salen. Kør den lokale udgave med Node.js 20+ og åbn `http://localhost:8787/?lokal`.

## Vedligeholdelse

- Redigér `src/index.template.html` og kør `node src/render.mjs` for at opdatere index.html. Kortet og markørerne læses fra filerne i src. QR-koden laves af siden selv og er ny til hvert møde. Bevar også assets, de nye CSS- og JS-filer ved udgivelse. Ved ny arkivering skal deres relative stier opdateres i arkivkopien.
- `places.js` bruger Natural Earth 110m med samme projektion som kortet. Placeringer er omtrentlige. Enkelte byer er tilføjet manuelt. Se også `src/pins.mjs`.
- `assets/` indeholder lokale skrifttyper, supabase-js 2.121.0 og qrcode-generator 2.0.4. Licenser følger med.
- Test med en kørende lokal server (`node meeting.mjs`) og Python med playwright, Pillow, zxing-cpp og Playwright Chromium. CHROMIUM og SHOTS kan angive browsersti og en eksisterende billedmappe. Ingen test kontakter den rigtige database.
  - `tests/meeting.py` – parring, styring, spørgsmål og afstemning
  - `tests/salen.py` – storskærm, taler og fem publikumstelefoner sammen
  - `tests/rejse.py` – flyveture, film og klode, også uden WebGL2
  - `tests/views.py` – alle 18 sager i elleve visninger på fem skærmstørrelser
  - `tests/forside.py` – den nye forside: rækkefølge, rute og plads på seks skærme
  - `tests/hurtig.py` – skærmen svarer med det samme og arbejder ikke, når den står stille. Starter selv sin server

## Kort og kildelæsning

Kloden i `klode.js` er skrevet i WebGL2 uden andre biblioteker end D3 Geo, topojson-client og earcut (samlet i `assets/geo.js`). Verden ligger som satellitfliser i `assets/jord/` i ti trin fra 20 km til 38 m pr. pixel, og kloden henter kun dem, skærmen har brug for. Hele verden er med ned til 1,2 km pr. pixel. Danmark, Nordsjælland, Gaza, Vestbredden og Libanon er med tættere på. Alle andre steder hentes de fine billeder fra EOX' åbne tjeneste, når der er internet. Forsidens kort er `assets/verden.webp` (4600 x 1880). [src/KORT.md](src/KORT.md) beskriver, hvordan det hele bygges. Kloden bruger også World Atlas 50m, danske kommunegrænser fra Geodatastyrelsen og 1:10m-grænser for nabolande og Levanten (`assets/detaljer.js`). Mangler WebGL2, overtager det faste kort i `globe.js` og til sidst et SVG-kort. Se [metoden](metode.html) og [licenser](assets/geo-LICENSE.txt). Ved månedsskift skal kildehenvisninger, steder, svarmuligheder, årstal og roller kontrolleres sammen med sagerne.
