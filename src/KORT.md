# Verdenskortet og kloden

Alt er rigtige satellitbilleder. De ligger som filer i `assets/` og bygges med `src/kort/byg.py`. Til den månedlige opdatering skal du ikke røre noget her. Nye steder virker af sig selv, når de står i sagens `geo` eller `actors`.

## Hvad bruger siden?

- `assets/verden.webp` (4600 x 1880) er kortet på Overblik. `verden-lille.webp` bruges på telefoner og bag velkomsten.
- `assets/jord/<trin>/<række>-<kolonne>.webp` er fliser på 1024 x 1024 til kloden. Trin 0–4 dækker hele verden. Trin 5–9 dækker de faste områder. Kloden henter kun de fliser, der kan ses, og aldrig finere end skærmen kan vise.
- `assets/jord.js` er listen over fliserne og adressen på EOX' tjeneste. Den bruges til de finere billeder alle andre steder, når der er internet. Slet linjen med `net`, hvis siden ikke må hente noget udefra.
- `assets/hojder.webp` løfter bjergene, `skyer.webp` og `bylys.webp` bruges, når hele jorden vises.
- `assets/earth.jpg` og `earth-sm.jpg` er til computere uden WebGL2.

| Trin | Pr. pixel | Område |
|---|---|---|
| 0–4 | 20 km – 1,2 km | hele verden |
| 5–6 | 610 m – 305 m | Danmark, Gaza, Vestbredden, Israel og Libanon |
| 7 | 150 m | Danmark uden Bornholm, Gaza, Vestbredden og Libanon |
| 8 | 76 m | Sjælland, Gaza og Vestbredden |
| 9 | 38 m | Nordsjælland og København |

## Tilføj et fast område

Et fast område er skarpt også uden internet. Tilføj det i `OMRÅDER` øverst i `src/kort/byg.py`, og kør `python3 src/kort/byg.py naer`. Et land fylder typisk 1–3 MB. Første gang hentes hele verden (cirka 25 GB i lageret).

## Regnestykket

Verden er NASA's Blue Marble med NASA's egen terrænskygge gjort tydeligere. Havet er farvet efter dybden. Hvert trin får en ekstra skygge, så bjergene kan ses på den afstand. Nærbillederne er Sentinel-2. Deres farver trækkes hen mod Blue Marble, så man ikke ser, hvor det ene billede afløser det andet. `bland()` i `byg.py` og `MIX` i `klode.js` er samme regnestykke. Ret begge steder.

## Når computeren ikke kan følge med

Kloden måler tiden mellem billederne. Er den for lang, tegnes der med færre pixels, mens noget bevæger sig, og skarpt igen, når det står stille. Er det stadig for tungt, stopper kloden. Se `pace()` i `klode.js`.

Hurtige computere får også et loft: ca. 60 billeder i sekundet i bevægelse og 30 bag velkomsten, højst 2560 x 1440 pixels i bevægelse og 1920 x 1080 bag velkomsten. Buerne i Geografi løber i syv sekunder og står så stille. Månedens fliser hentes af `sw.js`, når ingen har rørt skærmen i otte sekunder.

Kilder og licenser står i `metode.html` og `assets/geo-LICENSE.txt`.
