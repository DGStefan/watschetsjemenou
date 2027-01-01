// Tussentijdse tekening, bewaard op het apparaat. Zo ben je niets kwijt als de
// pagina ververst vóór je klaar bent; telefoons doen dat soms zelf wanneer de
// app even op de achtergrond staat. Er is er altijd maar één: die van de fase
// waarin je het laatst tekende.

const DRAFT_KEY = "krabbelketen:draft";

interface Draft {
  phase: string; // zie keyOf in connection.ts
  image: string; // data-URL
}

export function saveDraft(phase: string, image: string): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ phase, image } satisfies Draft));
  } catch {
    /* negeren: zonder opslag ben je na een refresh alleen je tekening kwijt */
  }
}

/** De bewaarde tekening, maar alleen als die bij deze fase hoort. */
export function loadDraft(phase: string): string | undefined {
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as Draft | null;
    return draft?.phase === phase ? draft.image : undefined;
  } catch {
    return undefined;
  }
}
