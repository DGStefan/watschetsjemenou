// Instellingen, overschrijfbaar via environment variables (handig in Coolify).
// Voor testen ruim gezet; zet drawSeconds later op 30 en minPlayers op 4.

export const config = {
  port: Number(process.env.PORT) || 3000,
  minPlayers: Number(process.env.MIN_PLAYERS) || 2,
  // Langs hoeveel spelers een boekje hooguit gaat, zodat een potje met een grote
  // groep niet te lang duurt.
  maxPhases: Number(process.env.MAX_PHASES) || 6,
  drawSeconds: Number(process.env.DRAW_SECONDS) || 60,
  guessSeconds: Number(process.env.GUESS_SECONDS) || 45,
  relaySeconds: Number(process.env.RELAY_SECONDS) || 12, // 'kijk & geef door' (oneven spelers)
  passMs: 3500, // duur van het doorgeef-tussenscherm
  graceMs: 2000, // extra marge voordat de server een fase forceert

  // De onthulling bladert vanzelf: zo lang kijk je naar een tekening tot de gok
  // verschijnt, daarna tot de volgende tekening, en na een heel boekje iets langer.
  guessAfterMs: Number(process.env.GUESS_AFTER_MS) || 1000,
  nextDrawingMs: Number(process.env.NEXT_DRAWING_MS) || 4000,
  nextBookMs: Number(process.env.NEXT_BOOK_MS) || 7000,
  // Start de leider terwijl er nog iemand in de boekjes zit: de afteller, en wat
  // "nog even" daar per speler bij doet.
  startDelayMs: Number(process.env.START_DELAY_MS) || 20 * 1000,
  startExtraMs: Number(process.env.START_EXTRA_MS) || 30 * 1000,

  // Wie in de wachtkamer wegvalt (refresh, scherm op slot) houdt zo lang zijn plek.
  lobbyGraceMs: Number(process.env.LOBBY_GRACE_MS) || 15 * 1000,
  // Start de leider zo lang niet, dan mag een ander de leiding overnemen.
  takeoverMs: Number(process.env.TAKEOVER_MS) || 60 * 1000,

  // Room-opruiming: sluit een room na deze tijd zonder activiteit, of eerder als
  // iedereen weg is; en hoe vaak we daarop controleren.
  roomTimeoutMs: Number(process.env.ROOM_TIMEOUT_MS) || 30 * 60 * 1000,
  emptyRoomMs: Number(process.env.EMPTY_ROOM_MS) || 5 * 60 * 1000,
  sweepIntervalMs: Number(process.env.SWEEP_INTERVAL_MS) || 60 * 1000,

  // Puntentelling (een kleine tikfout "bijna" telt mee als goed geraden).
  points: {
    correctGuessDrawer: 2, // jouw tekening goed geraden -> jij (tekenaar)
    correctGuessGuesser: 2, // jij raadt de vorige tekening goed -> jij (rader)
    wordSurvived: 4, // jouw beginwoord klopt nog aan het eind -> jij (eigenaar)
  },
} as const;
