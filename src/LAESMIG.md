# Månedens Verdensoverblik – byggenoter

Filer: index.html (bygget), data.js (alt indhold: window.VO), img/*.jpg (2560×1600, Unsplash, ingen kvinder/ʿawrah).

Månedlig opdatering = skift data.js + img/ og tilføj eventuelle nye vers i ayat.js. index.html skal kun genbygges, hvis skabelonen ændres: `node src/render.mjs`.
  build.mjs laver map.json (world-atlas countries-110m + d3-geo geoNaturalEarth1).

### data.js – felter pr. sag
Skal: id, cat (lokalt|danmark|globalt|mellemosten|usa|kina), main, img, title, hook, date, stat{v,l}, what, background[], islam{ref,question}, debate, follow, source, url, photo{title,author,url,license,licenseUrl}, actors (ISO-numre, fx "840" USA).
Kan:
- `poll{q,options[2–5],proof[{t,by}]}` – salens spørgsmål. Uden poll skjules visningen Salen. Hold svarene under ca. 30 tegn, og lad dem være ligeværdige. `proof` er beviset for hvert svar i samme rækkefølge: `t` højst ca. 110 tegn, `by` værk og nummer eller side. Slå alle henvisninger op i den arabiske tekst. Spørg til pligt, ret og ansvar, ikke til hvem der har magten.
- `kort` – kort overskrift (højst ca. 38 tegn) til raden på den nye forside. `sted` – landets nummer, hvis sagen foregår et andet sted end i det første land i actors.
- `geo{pins:[[lon,lat,"Navn"]],kommuner:["Hillerød"],vid:6}` – steder på kloden. Uden geo bruges landene i actors. `vid` er udsnittets størrelse i grader. Danske sager bør have `kommuner`, så kloden zoomer helt ind.
- `roles["Aktør · gør noget","Aktør · gør noget"]` – visningen Aktører. `since` – dato på første punkt i tidslinjen. `extra["Tekst","https://…"]` – ekstra kilde.
- `effects[{k,t,src}]` – visningen Konsekvenser. Tre korte følger, højst ca. 75 tegn. Brug kun det, der står i en kilde, du har læst. `src["Medie","https://…"]`, når følgen kommer fra en anden kilde end sagens egen.
- `islam.problem`, `islam.solution` og `islam.quote{ar,da,by,note}` – visningen Løsning. Højst ca. 160 tegn hver. Problemet står alene, til taleren trykker Vis løsningen. `by` er værk og side eller hadith-nummer, `note` fx vurdering eller »uddrag«. Slå henvisningen op, kopiér den arabiske tekst maskinelt, og skriv udgaven i metode.html. Uden quote skjules visningen.
- Rækkefølgen af visninger står ét sted: `voModes` i `places.js`.
- `stat.viz` – nøgletallet som mængde. Typer og felter står øverst i `tal.js`. Brug kun tal, der står i kilden eller kan regnes direkte ud fra den.
Desuden: month, period, pollId, top5[{id,why}], pause[{id,q}], intro{ayah,tr,ref}, outro{points[3],ayah,tr,ref}.

### ayat.js
Nøglen er henvisningen i islam.ref, fx "76:8-9". Arabisk kopieres maskinelt fra en Koran-kilde og må aldrig skrives af. Sammenlign med endnu en kilde. Lange vers kan forkortes ved et helt ord (part:true viser »uddrag«). Mangler verset, vises kun henvisningen.

### Regler for billeder
img/*.jpg = HD, op til 2560 px, q82–84 · img/sm/*.jpg = 1000 px, q80. Lav begge. Rigtige fotos, ikke AI. Ingen billeder af kvinder eller ʿawrah.

### Fart
Intet må køre i ring, når skærmen står stille: ingen CSS-animationer med infinite, ingen `backdrop-filter`, og en løkke med requestAnimationFrame skal stoppe af sig selv. Et tryk skal kunne ses inden for et kvart sekund. `tests/hurtig.py` holder øje med det.

### Forsiden
Der er to: én sag ad gangen (`forside.js`), som åbner først, og den tidligere (`buildHome` i skabelonen), som vises på telefoner og med tasten V eller `?forside=gammel`. Valget gemmes i localStorage `vo-forside`.
Kategorierne sorteres efter top5 (den varmeste først). Kan overstyres med D.catOrder. Flag er SVG (FLAG i skabelonen), ikke emojis. Ingen animation på fliserne. Kortet på forsiden og klodens flade visning bruger samme projektion, så skiftet er usynligt. Kortene er satellitbilleder og skal ikke røres ved den månedlige opdatering. Se KORT.md.
Test: ingen overflow på 1920×1080, 1366×768, 1280×720, 1024×768 og 390×844 (tests/views.py).

## GitHub Pages-version (nsj-mahaliyah/verdensoverblik)
- Live-afstemning: stem.html (telefon) + afstemningssiden (storskærm). Supabase-nøgler i config.js. Tabel oprettes med supabase/opsaetning.sql. pollId i data.js (fx "2026-11") – ny måned = ny afstemning automatisk.
- Uden internet: sw.js gemmer siden og billederne. Månedens billeder findes automatisk i data.js. Hæv kun UDGAVE i sw.js, hvis siderne ændres midt på måneden.
- Arkiv: før en ny måned lægges ind, kopieres den nuværende til arkiv/<pollId>/ (index.html med ../../config.js og VO_SW="../../sw.js", data.js og img/), og der tilføjes en linje i arkiv/maaneder.js.
- Styring: "Start afstemning" (ingen kode) og "Styring ▾" med kode til Stop / Nulstil alle svar. Når åben opdateres tallene hvert sekund. Kontrollerne er skjult på mobil. Koden skiftes i Supabase (se supabase/opsaetning.sql).
- Mobil: bundmenu (‹ Overblik · Stem · Pointer ›).
- Anonyme spørgsmål: spoerg.html (telefon, via lille QR øverst til højre eller tast Q for stor QR). admin.html = styring (kode): godkend/afvis spørgsmål med lyd + notifikation, vis/skjul på storskærm, start/stop/nulstil afstemning. QR til spoerg.html: src/qr_spoerg.svg ({{QRASK}} i skabelonen).
- Sceneskift: siden skifter med det samme. Kloden kan flyve fra sag til sag (ca. 2,5 sek.), hvis det slås til på telefonen. Valget gemmes i localStorage `vo-flyv`. B = sort skærm (en vilkårlig tast/klik vender tilbage). Admin: "Slet alle spørgsmål".
- .github/workflows/hold-databasen-vaagen.yml kalder Supabase mandag og torsdag, så det gratis projekt ikke går i dvale. GitHub slår planlagte workflows fra efter 60 dage uden commits – de månedlige opdateringer holder det i gang.
- Salen: storskærmen laver et tilfældigt rum på 10 tegn (localStorage vo-sal-<pollId>, 14 timer). Telefoner lytter på Supabase Broadcast-kanalen meeting-ned-<rum> og sender svar med HTTP til meeting-op-<rum>, som kun storskærmen læser. Ét svar koster derfor én besked. Ingen tabeller. Kun id'er og numre accepteres, aldrig tekst. Salens telefon-id er et andet end det, databasen bruger.
- stem.html og spoerg.html virker stadig for gamle QR-koder, men salen.html samler begge dele. src/qr_stem.svg og src/qr_spoerg.svg er de gamle koder.
- Prøvesal: Shift+S, kontakten på telefonen eller ?proev i adressen. Opdigtede telefoner har id'er, der begynder med 0, og blandes aldrig med rigtige svar.
