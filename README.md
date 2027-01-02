# Krabbelketen

Een doorgeef-tekenspel (teken → raad → teken → raad, en aan het eind kijken hoe
ver het afdwaalde). TypeScript-monorepo met een Svelte-client en een
Socket.IO-server die gedeelde types gebruiken.

## Hoe een potje verloopt

Een potje bestaat uit fases; in elke fase werken alle spelers tegelijk. Elke
speler heeft een eigen "boekje" dat na elke fase doorschuift naar de volgende
speler. De doorgeefvolgorde wordt elk potje opnieuw willekeurig bepaald.

1. **Tekenfase** — iedereen krijgt een geheim woord en tekent het (met timer).
2. **Doorgeven** — kort tussenscherm, elke tekening schuift door.
3. **Raadfase** — je ziet de tekening van je voorganger en typt wat het is.
4. Tekenen en raden wisselen elkaar af. Het aantal fases = het aantal spelers,
   zodat elk boekje bij iedereen langskomt. Het zijn er hooguit 6, anders duurt een
   potje met een grote groep te lang.
5. **Onthulling** — jullie kijken samen naar de boekjes. Elk boekje is een strook
   waar vanzelf, en voor iedereen tegelijk, steeds een tekening en daarna de gok bij
   komt. Terugscrollen kan altijd. Emoticons blijven bij de tekening staan. De leider
   kan versnellen of pauzeren. Op het eind volgt het scorebord; daarna leest ieder in eigen tempo terug. Elk
   boekje kun je als plaatje delen of opslaan.

Al klaar, maar toch nog iets aanpassen? Zolang de tijd loopt en nog niet iedereen
klaar is, kun je verder tekenen of je antwoord wijzigen.

Je ziet altijd alleen wat je voorganger doorgaf, nooit het oorspronkelijke woord
van een andermans boekje — de server bewaakt dat.

Het potje eindigt altijd op een raad-fase. Bij 3 of 5 spelers zou
dat niet vanzelf uitkomen, daarom begint het dan met een korte "kijk & geef
door"-ronde (relay): je ziet je eigen woord, geeft het door zonder te tekenen,
en tekent vervolgens het woord van je voorganger. Bij een even aantal is dat
niet nodig.

Bij een nieuw spel kiest de server een vrije spelcode (5 tekens, hoofdletters +
cijfers). Anderen doen mee via de uitnodigingslink of met "Ik heb een code"; kleine
letters werken ook.

## Projectstructuur

Een monorepo met [npm workspaces](https://docs.npmjs.com/cli/using-npm/workspaces):

```
packages/
├── shared/   Gedeelde TypeScript-types en de socket-"contracten"
│             (welke events er over en weer gaan, met welke payload).
├── server/   Node + Socket.IO, opgedeeld in classes:
│   └── src/
│       ├── index.ts         opstarten (express + http + socket.io)
│       ├── SocketServer.ts  vertaalt socket-events <-> rooms
│       ├── RoomManager.ts   alle rooms
│       ├── Room.ts          één room: spelers + status
│       ├── Game.ts          de fase-motor (ketens, timers, scoring)
│       ├── Player.ts        één speler
│       ├── Dictionary.ts    laadt de woordenlijst
│       ├── matching.ts      gok-controle (exact/alias/tikfout)
│       ├── data/nl/easy/      woorden (eenvoudig) + aliassen, per categorie
│       ├── data/nl/advanced/  woorden (geavanceerd: samenstellingen e.d.)
│       └── config.ts        instellingen (env-overschrijfbaar)
└── client/   Svelte + Vite:
    └── src/
        ├── App.svelte       kiest het juiste scherm
        ├── socket.ts        getypte socket-verbinding
        ├── stores.ts        de client-state
        ├── connection.ts    server-events -> state, en de acties
        └── components/      Lobby, Waiting, DrawPhase, GuessPhase, …
```

De **gedeelde types** zijn de kern van de opzet: client en server importeren
dezelfde `ServerToClientEvents` / `ClientToServerEvents`, dus als je een event
aanpast, klagen beide kanten meteen bij het bouwen.

## Eerste keer: installeren

Je hebt [Node.js](https://nodejs.org) 18+ nodig.

```bash
npm install
```

Dit installeert in één keer alle drie de packages.

## Ontwikkelen (met hot reload)

```bash
npm run dev
```

Dit start twee dingen tegelijk:

- de **server** op poort 3100 (herstart automatisch bij wijzigingen),
- de **Vite-dev-server** voor de client op <http://localhost:5180>.

Open <http://localhost:5180>. Vite stuurt de socket-verbinding automatisch door
naar de server op 3100. Wijzigingen in Svelte-componenten zie je meteen.

### Testen met twee spelers

Open <http://localhost:5180> in een gewoon tabblad en begin een nieuw spel. Doe in
een incognito-venster mee met de spelcode en start vanuit de wachtkamer. Met 2 spelers
is een potje kort (teken → raad → onthulling); met 4+ krijg je de lange
afdwalingen.

### Testen met bots

Begin een spel en laat bots meedoen met jouw spelcode:

```bash
npm run bots -- ABCDE 5
```

Ze tekenen maar wat, raden soms goed, geven emoticons en gaan daarna terug naar de
lobby. Het aantal is vrij (3 als je niets invult). Stoppen doe je met ctrl+c.

## Bouwen voor productie

```bash
npm run build   # bouwt client (Vite) én server (tsup)
npm start       # serveert de gebouwde client + de sockets op poort 3000
```

In productie serveert de **server** de gebouwde Svelte-app; alles draait dan op
één poort en één origin.

## Instellingen

Boven in `packages/server/src/config.ts`, allemaal overschrijfbaar via
environment variables (handig in Coolify):

| Variabele       | Standaard | Betekenis                          |
| --------------- | --------- | ---------------------------------- |
| `PORT`          | 3000      | Poort van de server                |
| `MIN_PLAYERS`   | 2         | Minimaal aantal spelers (normaal 4)|
| `DRAW_SECONDS`  | 60        | Tekentijd (zet later op 30)        |
| `GUESS_SECONDS` | 45        | Raadtijd                           |
| `MAX_PHASES`    | 6         | Langs hoeveel spelers een boekje gaat |
| `RELAY_SECONDS` | 12        | "Kijk & geef door" (oneven spelers)|
| `GUESS_AFTER_MS` | 1000     | Onthulling: tijd tot de gok        |
| `NEXT_DRAWING_MS` | 4000    | En daarna tot de volgende tekening |
| `NEXT_BOOK_MS`  | 7000      | Of, als het boekje uit is, tot het volgende |

## Deployen op de Pi via Coolify

Er ligt een `Dockerfile` die alles in één container bouwt en draait.

1. Zet dit project in een Git-repo (GitHub/GitLab).
2. In Coolify: nieuwe **Application** → je Git-bron en repo.
3. Zet de **Build Pack** op **Dockerfile**.
4. Zet **Ports Exposes** op `3000`.
5. (Optioneel) onder **Environment Variables** bijv. `MIN_PLAYERS=4`,
   `DRAW_SECONDS=30`.
6. Deploy. Voeg daarna onder **Domains** je eigen domein toe; Coolify (of een
   reverse proxy / Cloudflare Tunnel) regelt de HTTPS.

Houd het op **één instance** (niet schalen): Socket.IO heeft bij meerdere
instances "sticky sessions" nodig, en dat wil je nu niet.

> Let op: de spelstaat zit in het geheugen. Bij een nieuwe deploy of herstart
> zijn lopende potjes weg — voor een hobby-spel prima.

Rooms ruimen zichzelf op: 5 minuten nadat iedereen weg is (`EMPTY_ROOM_MS`), of na
30 minuten zonder activiteit (`ROOM_TIMEOUT_MS`). Wie langer dan 5 minuten weg was
en terugkomt, keert alleen terug als er in de room nog gespeeld wordt.

## Installeren als app

Het spel is vanuit de browser te installeren (`public/manifest.webmanifest`):

- **Android / Chrome / Edge**: de knop "Installeer als app" op het startscherm.
- **iPhone / iPad**: Deel → "Zet op beginscherm".
- **Mac (Safari)**: Archief → "Voeg toe aan Dock".

Chrome en Edge installeren alleen via HTTPS of `localhost`, dus niet via een
netwerk-IP tijdens het ontwikkelen. Er is bewust geen service worker: zonder
server valt er niets te spelen, en zo heeft iedereen altijd de nieuwste versie.

## Moeilijkheidsgraden

Er zijn twee woordenlijsten, te kiezen in de wachtkamer. De keuze is **gedeeld**:
iedereen in de lobby ziet dezelfde instelling, de leider kiest, en hij blijft
tussen potjes door onthouden.

In hetzelfde venster kiest de leider welke **categorieën** meedoen. Zet je er één aan,
dan speel je een themaronde. Elk niveau onthoudt zijn eigen keuze.

- `data/nl/easy/` — gewone, goed tekenbare woorden.
- `data/nl/advanced/` — samenstellingen en abstracte woorden. Lastiger te
  tekenen, dus meer kans dat de boodschap onderweg hilarisch ontspoort (juist de
  lol van het spel).

## De leider

De eerste speler in een room is de leider (het kroontje): die start het potje en
kiest de moeilijkheid. De leider kan de leiding doorgeven in de wachtkamer. Valt
de leider langer dan 15 seconden weg of verlaat die de room, dan neemt de langst
aanwezige speler het over. Start de leider een minuut lang niet terwijl de rest
klaarzit, dan krijgen de anderen een knop om de leiding over te nemen.

Zit er nog iemand in de boekjes als de leider start, dan begint er een afteller van
20 seconden. Wie nog kijkt, kan één keer 30 seconden extra vragen. Is iedereen eerder
klaar, dan begint het potje meteen.

## Woorden toevoegen

Voeg een regel toe aan het juiste JSON-bestand in
`packages/server/src/data/<taal>/<niveau>/`; elk bestand is een categorie:

```json
{ "word": "kameel", "aliases": ["dromedaris"] }
```

`aliases` is optioneel en wordt gebruikt bij het controleren van een gok. Na een
wijziging even opnieuw bouwen (`npm run build`) of de dev-server herstarten.

Een nieuwe categorie is een nieuw bestand. Zet het ook in de `index.ts` ernaast en geef
het een naam in `packages/shared/src/categories.ts`. Elke taal mag eigen categorieën
hebben. `npm test` (in `packages/server`) let op dubbele woorden en vergeten namen.

## Scoring

Bij de onthulling wordt elke gok vergeleken met het woord dat de getekende
afbeelding moest voorstellen. Is een boekje onderweg afgedwaald en raadt iemand
alsnog het oorspronkelijke startwoord, dan telt dat voor de rader ook als goed;
de tekenaar krijgt dan niets, want zijn woord is niet geraden. De vergelijking is
mild: hoofdletters, accenten en een lidwoord ("de/het/een") tellen niet mee, een
alias geldt als goed, -y en -ie aan het eind zijn gelijk (lolly/lollie), en een kleine tikfout (zoals een omgewisselde of vergeten
letter) telt mee als goed geraden. Bij de onthulling zie je per gok of die goed,
bijna goed of mis was, en wie er welke punten mee verdiende.

Punten worden zo verdeeld:

| Wat                                                      | Punten | Voor wie            |
| -------------------------------------------------------- | ------ | ------------------- |
| Je tekening wordt goed geraden door de speler na je      | 2      | de tekenaar         |
| Je raadt de tekening van je voorganger goed              | 2      | de rader            |
| Je beginwoord klopt nog aan het eind van de keten        | 4      | de eigenaar (start) |

"Goed" betekent exact, via een alias, of met een kleine tikfout ("bijna").
De puntenaantallen staan bij elkaar in `config.ts` (`points`) en de berekening
in `Game.ts` (methode `reveal`), dus makkelijk aan te passen.

De punten tellen door zolang de lobby bestaat: na elk potje wordt de winst
opgeteld bij het lopende totaal. Het scorebord toont het totaal met de winst van
de laatste ronde erbij (in het groen, bijv. `16 pt +8`).

## Volgende bouwstappen

Plannen en ideeën staan in [`TODO.md`](./TODO.md).

## Changelog

Wat er per versie is veranderd staat in [`changelog.txt`](./changelog.txt). Zet
nieuwe wijzigingen bovenaan, in gewone taal voor de spelers: de app toont dit
bestand als je onderaan op het versienummer tikt. Houd daarom de opmaak aan
(versie en datum met streepjes eronder, tussenkopje, regels met `- `).

Alles komt in dat bestand. Wat alleen de server of de code raakt, zet je onder het
kopje "Techniek": dat laat de app weg.

## Licentie

MIT — zie [`LICENSE`](./LICENSE). Vrij te gebruiken, aan te passen en te forken.

Dit is een eigen implementatie van het klassieke doorgeef-tekenprincipe en staat
los van bestaande commerciële spellen.
