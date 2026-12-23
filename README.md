# Månedens Verdensoverblik

Månedlig storskærms-præsentation (6 områder: Lokalt, Danmark, Globalt, Mellemøsten, USA, Kina) til månedsmødet.

- `index.html` – den byggede side (genereres fra `src/index.template.html`)
- `data.js` – månedens indhold (sager, Top 5, pauseskærm, åbning/afslutning)
- `img/` – HD-billeder (2560×1600) · `img/sm/` – små versioner til fliser
- `src/` – skabelon, kort og byggenoter (se `src/LAESMIG.md`)

Opdateres én gang om måneden.

## Mødeleder

Se [startvejledningen](START-HER.md) for privat parring, telefonstyring og spørgsmål fra salen. Kør den lokale udgave med Node.js 20+ og åbn `http://localhost:8787/?lokal`.

## Vedligeholdelse

- Redigér `src/index.template.html` og kør `node src/render.mjs` for at opdatere index.html. Kortet, markørerne og QR-koderne læses fra filerne i src. Bevar også assets, de nye CSS- og JS-filer ved udgivelse. Ved ny arkivering skal deres relative stier opdateres i arkivkopien.
- `places.js` bruger Natural Earth 110m med samme projektion som kortet. Placeringer er omtrentlige. Enkelte byer er tilføjet manuelt. Se også `src/pins.mjs`.
- `assets/` indeholder lokale skrifttyper, supabase-js 2.121.0 og qrcode-generator 2.0.4. Licenser følger med.
- Test med en kørende lokal server og Python med playwright, Pillow, zxing-cpp og Playwright Chromium. Kør `python tests/meeting.py`. Miljøvariablerne CHROMIUM og SHOTS kan angive browsersti og en eksisterende billedmappe. Testen bruger loopback og simulerede spørgsmål uden adgang til den rigtige database.

## Kort og kildelæsning

Den interaktive globus i `globe.js` anvender Natural Earth I 1:50m med skyggerelief (NE1_50M_SR_W), World Atlas 50m, D3 Geo og topojson-client. Se [metoden](metode.html) og [licenser](assets/geo-LICENSE.txt). Globussen har et lokalt SVG-kort som reserve. Ved månedsskift skal kildehenvisninger, stedmarkører, årstal og roller kontrolleres sammen med sagerne.
