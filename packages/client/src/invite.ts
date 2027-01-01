// Uitnodigen met een link: "https://…/?room=ABCDE" opent het beginscherm met de
// spelcode al ingevuld.

const PARAM = "room";

export const inviteLink = (room: string): string =>
  `${location.origin}/?${PARAM}=${encodeURIComponent(room)}`;

/** De spelcode uit de link waarmee de app is geopend, of null. */
export const invitedRoom = readInvite();

function readInvite(): string | null {
  const url = new URL(location.href);
  const room = (url.searchParams.get(PARAM) ?? "").trim().toUpperCase().slice(0, 8);
  if (url.searchParams.has(PARAM)) {
    // Uit de adresbalk, anders begint elke refresh weer bij de uitnodiging.
    url.searchParams.delete(PARAM);
    history.replaceState(history.state, "", url);
  }
  return room || null;
}

let used = false;

/** Eenmalig: kom je later terug op het beginscherm, dan krijg je een nieuwe code. */
export function takeInvite(): string | null {
  if (used) return null;
  used = true;
  return invitedRoom;
}
