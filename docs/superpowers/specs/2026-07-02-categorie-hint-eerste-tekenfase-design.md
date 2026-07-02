# Ontwerp: categorie tonen bij de eerste tekenfase

Datum: 2026-07-02

## Probleem

Elk woord heeft al een `category` (afgeleid van de bestandsnaam, zie
`data/tag.ts` en `WordEntry.category`), maar die wordt nergens getoond. Bij de
allereerste tekenfase kan het helpen om de categorie te tonen: als de tekenaar
het woord niet (helemaal) kent, geeft de categorie net genoeg houvast om er iets
van te maken.

## Doel

- Toon de categorie **alleen** in de tekenfase waarin het originele startwoord
  getekend wordt.
- Alle latere fases (relay, raden, en tekenen-van-een-gok) blijven ongewijzigd —
  daar hoort de drift/lol thuis en zou een categorie niets kloppends toevoegen.

## Niet-doelen

- Geen categorie in de raadfase (zou de gok verklappen).
- Geen speler-keuze van categorie/taal (blijft toekomstig, zie het
  woorddata-ontwerp).
- Geen volledig i18n-framework; er komt alleen een kleine NL-labelmap bij.

## Waarom "alleen de eerste tekenfase" ook technisch schoon is

De categorie hoort bij het **startwoord** van een keten (`entries[0]`). Alleen in
de eerste tekenfase is de prompt dat startwoord; daar klopt de categorie dus
altijd 100%. In latere tekenfases teken je een *gok* (vrije tekst, niet uit onze
data) — daar is geen betrouwbare categorie voor. Door alleen de startwoord-prompt
te labelen vermijden we elke misleiding.

Herkenning op de server in `Game.phaseFor()`:
`type === "draw"` **én** `last.type === "word"`. Dat is bij een even aantal
spelers fase 0 en bij oneven aantal fase 1 (na de relay), zonder dat we dat
expliciet hoeven uit te rekenen.

## Wijzigingen

### Server — reverse-lookup op `Dictionary`

Analoog aan `aliasesFor`, zonder `category` door `Deck`/`Game.start()` te sleuren:

- Nieuwe `Map<genormaliseerd woord, string>` (`categoryByWord`), gevuld in de
  constructor uit de bestaande `WordEntry.category`.
- Nieuwe methode `categoryFor(word: string): string | undefined`.

In `Game.phaseFor()`: als `type === "draw"` én `last.type === "word"`, zet
`category: dictionary.categoryFor(last.value)` op de `PhasePayload`. Anders geen
`category`.

### Shared — type

`category?: string` (optioneel) toevoegen aan `PhasePayload`. Dit is de **ruwe
sleutel** (bijv. `"food-drink"`), niet het label.

### Client — NL-labelmap + weergave

Nieuw bestandje (bijv. `client/src/categories.ts`): map van sleutel → NL-label,
met fallback op de ruwe sleutel bij een onbekende waarde.

| sleutel | label |
|---|---|
| animals | Dieren |
| food-drink | Eten & drinken |
| vehicles | Voertuigen |
| body | Lichaam |
| nature | Natuur |
| clothing | Kleding |
| household | Huishouden |
| sports-games-music | Sport, spel & muziek |
| buildings-places | Gebouwen & plekken |
| characters | Personages |
| fantasy-holidays | Fantasie & feest |
| abstract | Abstract |

Weergave in `DrawPhase.svelte`, boven het promptwoord, alleen als
`phase.category` gezet is: een compacte **chip/badge** met het label (zonder
"Categorie:"-prefix). `GuessPhase.svelte` blijft ongewijzigd.

## Testen

- `Dictionary.categoryFor()`: bekende woorden geven de juiste categorie; een
  onbekend woord geeft `undefined`; hoofdletter/normalisatie werkt als bij
  `aliasesFor`.
- `Game.phaseFor()` (of via bestaande Game-tests, indien aanwezig): de eerste
  tekenfase levert een payload mét `category`; een latere teken-fase (tekenen van
  een gok) en de raadfase leveren géén `category`.
- Handmatige check in de client: chip verschijnt alleen bij de eerste tekenfase.
