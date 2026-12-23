# Verdensoverblik til månedsmødet

## Før publikum kommer

1. Pak hele mappen ud på Windows. Installér [Node.js LTS](https://nodejs.org/) hvis det mangler. Dobbeltklik på **Start-moede.cmd**, og lad vinduet stå åbent. Hvis browseren ikke åbner, gå til [http://localhost:8787/?lokal](http://localhost:8787/?lokal). På andre systemer kan du starte med `node meeting.mjs`.
2. Brug et betroet, privat wi-fi eller et privat hotspot til telefon og computer. Hvis Windows spørger, skal Node.js kun have adgang på private netværk. Lokal styring bruger HTTP på port 8787. Undgå åbent gæstenet og portvideresendelse.
3. **Inden du deler computerskærmen**, tryk **Telefon** øverst til højre. Scan den private QR-kode. Kontrollér de otte tegn på begge enheder og tryk **Godkend telefon**. Del aldrig denne kode. Hvis der er flere netkort, vælg computerens wi-fi-adresse i listen. Luk og åbn vinduet igen for at få en ny kode.
4. Afprøv **Verdenskort** og **Spørge-QR** på mobilen. Tjek den grønne statuslinje. Brug F på computeren til fuld skærm. En telefon kan ikke aktivere browserens fuldskærm på computeren.
5. Kontrollér måned, kilder, datoer og religiøse henvisninger i `data.js` inden offentlig visning. Den medfølgende udgave bruger nyheder frem til 23. december 2026. Der hentes ingen nye nyheder eller automatiske svar.

## Afstemning om første emne

Vælg **Styring → Vis afstemning på storskærmen**. Indtast adminkoden på telefonen ved første brug, og tryk **Start afstemning**. Publikum scanner QR-koden og kan ændre deres stemme, indtil du trykker **Afslut afstemning**. Resultatet bliver stående. Åbn **Stemmer · vælg en sag** for at se et emne privat.

En genåbning bevarer stemmerne. Brug kun **Fra salen → Nulstil alle svar**, hvis du vil begynde en helt ny runde.

## Velkomst og visninger

Åbn **Flere skærmvalg → Åbning** på telefonen. Vælg 5, 10 eller 15 minutter. Når tiden er gået, venter skærmen på **Start møde**. Den islamiske dato er beregnet og kan afvige fra lokal måneobservation.

## Privat forhåndsvisning

Åbn **Sager → Se privat**. Den gyldne ramme viser dit valg, mens **Live** viser titlen og visningen i salen. Skift mellem de otte visninger, og brug **Geografi** til at vælge sted, globus eller nærkort. Tryk **Vis på storskærm**, når du er klar, eller **Annuller** for at vende tilbage. Ændrer en anden præsentationen fra computeren, lukkes det gamle udkast til visning.

Når du vælger en sag med pilene eller fra afstemningen, ser du den først privat. Knapper til kortoversigt, pause, sort skærm, spørgekode og visning af publikums spørgsmål virker med det samme. De otte visninger på selve computeren skifter også med det samme.

## Under mødet

- Vælg en sag, og skift mellem **Overblik**, **Foto**, **Geografi**, **Tidslinje**, **Nøgletal**, **Aktører**, **Perspektiv** og **Kilder** på telefonen. Vælg et bestemt sted under **Geografi** for at zoome ind. Linjerne forbinder lande i sagen og viser ikke rejseruter.
- Brug **Kladde** til spontane spørgsmål. Vælg en relevant sag, kontrollér teksten, og tryk **Vis med baggrund**. Brug **Se sagen privat** for at åbne dens billeder og kilder. Tidslinjen viser baggrund, nyhedsdato og et åbent spørgsmål.

- **Styring** viser en miniature af storskærmen. Brug pilene til at skifte sag. Åbn **Talepunkter** for at læse baggrund og debatspørgsmål privat på telefonen.
- Under **Sager** kan du søge, filtrere og se, hvilke sager der allerede har været på skærmen. Find [fotokilder og licenser](fotos.html) før mødet, hvis du vil forklare, hvornår et arkivfoto er taget.

- **Spørge-QR** er til publikum. Den åbner spørgesiden for december. Publikum kan også stille spørgsmål mundtligt.
- Åbn **Kladde** på telefonen, og skriv dit spørgsmål. Vælg et emne og eventuelt et sted. Hent indhold fra en af månedens sager for at udfylde situation, baggrund og kilde. Et manuelt skrevet eller indsendt spørgsmål bevares, når du tilføjer en sag. Tjek altid den nye sammenhæng.
- Åbn **Fra salen** og log ind med den eksisterende adminkode for at se indsendte spørgsmål. **Forbered privat** kopierer teksten til din kladde uden at ændre køens status. **Godkend og vis** bruger det oprindelige banner med det samme. Brug kun denne knap, hvis teksten allerede er klar til publikum.
- Gennemse den private kladde. Tryk **Vis spørgsmål** og derefter **Vis med baggrund**. Hold teksten kort til storskærmen. Tryk **Verdenskort** for at slutte drøftelsen. **Ryd kladde** ændrer kun telefonen.
- Under **Flere skærmvalg** kan du vælge et område, åbning, afstemning, afrunding, pause eller sort skærm. Brug **Fortsæt** efter en pause. På computeren virker også Q for spørgekoden, Esc for at lukke spørgsmålet og B for sort skærm.
- Ved netudfald kan du bruge tastatur og mus. Hvis telefonen ikke kommer tilbage, genindlæs fanen på telefonen. Hvis computeren genindlæses, skal du parre igen.

## Efter mødet

Gå tilbage til kortet. Vælg **Telefon → Afbryd telefon**, ryd kladden, og luk telefonens fane for at fjerne sessionsdata. Stop serveren med Ctrl+C. Eventuelle spørgsmål og stemmer i Supabase håndteres separat i adminpanelet.

## Hvad kræver internet?

Kortet, de gemte sager, telefonstyringen på samme private netværk og egne spørgsmål virker lokalt. Publikumsformularen, adminlogin, den fælles kø og afstemninger bruger projektets eksisterende GitHub Pages og Supabase. Data, der sendes via disse funktioner, går til projektets rigtige database.

Ved udgivelse på en HTTPS-side kan **Telefon** også bruge Supabase Realtime Broadcast, hvis projektet tillader offentlige kanaler. Der anvendes tilfældige, midlertidige kanalnavne. Hold parringen privat. Kontrollér funktionen på den udgivne side før brug. [Åbn Verdensoverblik](https://nsj-mahaliyah.github.io/verdensoverblik/).
