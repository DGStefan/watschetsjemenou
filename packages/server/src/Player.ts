/** Eén speler in een room. */
export class Player {
  private goneAt: number | null = null; // tijdstip waarop de verbinding wegviel
  reading = false; // bladert nog door de boekjes van het vorige potje
  extended = false; // vroeg al eens om extra kijktijd

  constructor(
    public readonly id: string, // stabiele client-id (overleeft een refresh); geheim
    public readonly nr: number, // volgnummer in de room; dit mogen anderen zien
    public socketId: string, // huidige verbinding; verandert bij (her)verbinden
    public name: string,
    public avatar: string, // id van de gekozen avatar
  ) {}

  /** Markeer de speler als weggevallen (verbinding verbroken). */
  markGone(now: number): void {
    this.goneAt = now;
  }

  /** De speler is teruggekomen op een nieuwe verbinding. */
  reconnect(socketId: string): void {
    this.socketId = socketId;
    this.goneAt = null;
  }

  get isGone(): boolean {
    return this.goneAt !== null;
  }

  /** Al zo lang weg dat we niet meer op hem wachten. */
  isGoneFor(ms: number, now: number): boolean {
    return this.goneAt !== null && now - this.goneAt >= ms;
  }

  /** Naam zoals getoond aan anderen; een weggevallen speler krijgt "(weg)". */
  get displayName(): string {
    return this.isGone ? `${this.name} (weg)` : this.name;
  }
}
