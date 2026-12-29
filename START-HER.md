# Verdensoverblik til månedsmødet

## Kort fortalt: sådan kan en aften forløbe

1. **Folk kommer.** Vis **Åbning**. Kloden drejer langsomt bag velkomsten og flyver hen til de sager, der nævnes nederst. Bed folk scanne QR-koden én gang.
2. **I går i gang.** Tryk **Månedens rejse** (R). På under et minut flyver skærmen gennem månedens hovedsager og slutter med »Hvad vil du tale om først?«.
3. **Salen vælger.** Vis **Afstemning**, og tryk **Start afstemning**. Telefonerne åbner selv.
4. **Hver sag.** Overblik → Geografi → Nøgletal → Perspektiv. Tryk **Åbn for svar** under *Spørg salen*, før du selv har sagt din mening.
5. **Bryd isen.** Giv salen to minutter med sidemanden (T). Derefter er det lettere at række hånden op.
6. **Vis svarene og beviserne.** Lad salen veje dem mod hinanden. Spørg så igen, og se, hvor mange der flyttede sig.
7. **Afrunding.** Skærmen viser, hvor mange der var med. Publikum har kilderne på telefonen.

Vil du øve dig alene? Slå **Prøvesal** til (Shift+S). Så svarer 36 opdigtede telefoner, og der står tydeligt »Prøvesal« på skærmen.

## Før publikum kommer

1. Åbn [Verdensoverblik](https://nsj-mahaliyah.github.io/verdensoverblik/) på computeren, eller kør det lokalt: Installér [Node.js LTS](https://nodejs.org/), dobbeltklik på **Start-moede.cmd**, og lad vinduet stå åbent. Hvis browseren ikke åbner, gå til [http://localhost:8787/?lokal](http://localhost:8787/?lokal).
2. Den lokale udgave skal bruge et betroet, privat wi-fi eller et privat hotspot til telefon og computer. Hvis Windows spørger, skal Node.js kun have adgang på private netværk. Undgå åbent gæstenet og portvideresendelse.
3. **Inden du deler computerskærmen**, tryk **Telefon** øverst til højre. Scan den private QR-kode. Kontrollér de otte tegn på begge enheder, og tryk **Godkend telefon**. Del aldrig denne kode. Den er ikke den samme som publikums kode.
4. Afprøv **Kort** og **QR-kode** på mobilen. Brug F på computeren til fuld skærm.
5. Kontrollér måned, kilder, datoer, svarmuligheder, konsekvenser, løsninger og vers i `data.js` og `ayat.js` inden offentlig visning. Den medfølgende udgave bruger nyheder frem til 23. december 2026. Der hentes ingen nye nyheder eller automatiske svar.

## Salen på telefonen

Publikum scanner **én** QR-kode. Siden `salen.html` følger derefter storskærmen:

- **Nu** viser sagen på skærmen, salens spørgsmål, afstemningen eller nedtællingen.
- **Spørg** sender et anonymt spørgsmål til dig. Du ser det under **Fra salen**, før det kan vises.
- **Sager** samler sagerne med kilder. De sager, I har talt om, er markeret og kan deles.

Koden er ny til hvert møde og holder i 14 timer, også hvis computeren genindlæses. Svar på salens spørgsmål sendes uden navn, tælles på mødets computer og gemmes ikke i databasen. Den gratis Supabase-plan rækker til omkring 200 telefoner på samme tid.

### Spørg salen

Åbn en sag. På telefonen finder du kortet **Spørg salen**:

1. **Åbn for svar.** Spørgsmål og svarmuligheder kommer på skærmen og på alle telefoner. Hver telefon bliver til en prik. Salen kan ikke se fordelingen, men det kan du.
2. **Vis svarene.** Prikkerne flyver ud til hver sit svar, og beviset kommer frem under hvert svar: et vers, en hadith eller et klassisk værk. Salen kan også læse det på telefonen.
3. **Spørg igen efter debatten.** Alle kan svare på ny.
4. **Vis, hvor mange der flyttede sig.** Linjer viser, hvor svarene kom fra.

Under **Fra salen → Kopiér aftenens svar** får du tallene som tekst. **Begynd forfra** sletter kun svarene på den sag, du står på.

Beviserne trækker med vilje i hver sin retning. De står også i dine talepunkter på telefonen, så du kan læse dem i ro før mødet.

### Problem og løsning

Visningen **Løsning** starter med problemet alene. Lad salen komme med sine bud, og tryk så **Vis løsningen på skærmen** på telefonen. Tasten **L** eller **→** gør det samme. Løsningen kommer frem sammen med et citat og en henvisning. Den er ét bud, og teksten står i `data.js`, hvor I kan rette den.

På salens telefoner ligger problem og løsning under **Sager**, hvor hver enkelt selv kan folde teksten ud.

### Tal med sidemanden

Vælg 1, 2, 3 eller 5 minutter. Skærmen viser spørgsmålet, tre hjælpespørgsmål og et ur. Telefonen vibrerer, når tiden er gået. Du kan lægge et minut til undervejs.

## Aftenens rute

Åbn **Sager**, og tryk **Tilføj til ruten** på de sager, I vil nå. Flyt dem op og ned, eller sortér efter salens stemmer. **Næste** følger ruten, og skærmen viser »2 af 5« øverst. Månedens rejse bruger også ruten. Uden rute går det gennem alle 18 sager som før.

## To forsider

Overblik viser én sag ad gangen på hele verdenskortet. Tasten **V** skifter til den tidligere forside med billeder af alle seks områder og tilbage igen. Du kan også bruge kontakten **Vis én sag ad gangen på forsiden** under **Flere skærmvalg** på telefonen, eller åbne siden med `?forside=gammel` i adressen. Computeren husker valget. På en telefon og en skærm på højkant vises altid den tidligere forside.

Overskriften hænger ned fra det sted på kortet, hvor sagen foregår. **→** går først overblikket igennem og åbner så den første sag. Når I kommer tilbage, lyser den næste, I ikke har set. **Enter** eller **Næste** på telefonen åbner den. Har du valgt en rute, viser forsiden rutens sager i din rækkefølge.

## Pegepind og klode

- Tryk **Pegepind**, og før fingeren over miniaturen. Et lys følger med på storskærmen.
- Når skærmen viser **Geografi**, kan du trække på miniaturen for at dreje kloden og knibe for at zoome. På computeren trækker du med musen, bruger hjulet og klikker på et land for at se navnet.
- Danske sager zoomer helt ind på kommunerne. De lande og kommuner, der lyser op, er dem, sagen handler om.
- Kortet er satellitbilleder fra 2004 og 2016. Det viser ikke, hvordan der ser ud i dag, fx i Gaza. Sig det gerne til salen.

Skærmen skifter med det samme mellem sagerne. Vil du hellere have, at kloden flyver fra sag til sag, så slå det til under **Flere skærmvalg**. Et klik eller en tast springer altid resten af en flyvetur over.

## Afstemning om første emne

Vælg **Styring → Vis afstemning på storskærmen**. Indtast adminkoden på telefonen ved første brug, og tryk **Start afstemning**. Publikum kan ændre deres stemme, indtil du trykker **Afslut afstemning**. Resultatet bliver stående. Åbn **Stemmer · vælg en sag** for at se et emne privat.

En genåbning bevarer stemmerne. Brug kun **Fra salen → Nulstil alle svar**, hvis du vil begynde en helt ny runde.

## Velkomst

Åbn **Flere skærmvalg → Åbning** på telefonen. Vælg 5, 10 eller 15 minutter. Når tiden er gået, venter skærmen på **Start møde**. Den islamiske dato er beregnet og kan afvige fra lokal måneobservation.

## Privat forhåndsvisning

Åbn **Sager → Se privat**. Den gyldne ramme viser dit valg, mens **Live** viser titlen og visningen i salen. Skift mellem de elleve visninger, og brug **Geografi** til at vælge sted, globus eller nærkort. Tryk **Vis på storskærm**, når du er klar, eller **Annuller** for at vende tilbage. Ændrer en anden præsentationen fra computeren, lukkes det gamle udkast til visning.

Når du vælger en sag med pilene eller fra afstemningen, ser du den først privat. Knapper til kort, pause, sort skærm, QR-kode, salen og sidemanden virker med det samme.

## Under mødet

- **Styring** viser en miniature af storskærmen. Åbn **Talepunkter** for at læse baggrund, debatspørgsmål og vers privat på telefonen.
- Under **Sager** kan du søge, filtrere og se, hvilke sager der allerede har været på skærmen. Find [fotokilder og licenser](fotos.html) før mødet, hvis du vil forklare, hvornår et arkivfoto er taget.
- Brug **Kladde** til spontane spørgsmål. Vælg en relevant sag, kontrollér teksten, og tryk **Vis med baggrund**. Tryk **Kort** for at slutte drøftelsen.
- Åbn **Fra salen**, og log ind med adminkoden for at se indsendte spørgsmål. **Forbered privat** kopierer teksten til din kladde uden at ændre køens status. **Godkend og vis** bruger banneret med det samme.
- Ved netudfald kan du bruge tastatur og mus. Hvis telefonen ikke kommer tilbage, genindlæs fanen på telefonen. Hvis computeren genindlæses, skal du parre igen. Salens svar bevares.

**Taster:** ← → bladr · Esc tilbage · 1–6 område · V skift forside · R månedens rejse · S spørg salen (og næste trin) · T tal med sidemanden · Q QR-kode · P pause · B sort skærm · F fuld skærm · Shift+S prøvesal.

## Efter mødet

Gå tilbage til kortet. Vælg **Telefon → Afbryd telefon**, ryd kladden, og luk telefonens fane for at fjerne sessionsdata. Kør du lokalt, så stop serveren med Ctrl+C. Spørgsmål og stemmer i Supabase håndteres i adminpanelet.

## Hvad kræver internet?

Kloden, kortene, sagerne, telefonstyringen på samme private netværk og egne spørgsmål virker lokalt. Publikums telefoner, adminlogin, den fælles kø og afstemninger bruger projektets GitHub Pages og Supabase.

Åbn siden på mødets computer med internet i forvejen, og lad den stå et par minutter uden at røre den. Så gemmer den satellitbillederne til månedens sager, og kloden er skarp med det samme. Uden internet vises Danmark, Gaza, Vestbredden og Libanon stadig skarpt, og resten af verden lidt grovere.

Skal salen være med helt uden internet, så åbn `http://localhost:8787/?lokal&sal=lokal`. Så peger QR-koden på computeren, og telefonerne skal være på samme wi-fi. Afstemning om emne og anonyme spørgsmål kræver stadig internet.

Er computeren uden moderne grafik, bruger siden automatisk det faste kort. Kan den ikke følge med, tegnes kloden først lidt grovere, mens den bevæger sig, og skarpt igen, når den står stille. Er det stadig for tungt, stopper den af sig selv.

## Hvis skærmen hakker

Siden tegner kun noget, når nogen trykker, eller når kloden bevæger sig. Hakker den alligevel, så åbn `chrome://settings/system` (eller `edge://settings/system`), og se, om grafikacceleration er slået til. Luk andre tunge programmer og faner, og slå flyveturene fra på telefonen.
