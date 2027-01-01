// Eigen iconenset in de stijl van het app-icoon en de avatars: dikke lijn, ronde
// hoeken en vlakke kleuren uit het palet. Getekend op 24x24; de lijnkleur is die
// van de omringende tekst (zie Icon.svelte).
const YELLOW = "#ffd84d";
const CORAL = "#ff7a59";
const PINK = "#ffd0e0";
const MINT = "#c8f2e2";
const SKIN = "#ffe2c2";

const undo = '<path d="M8 4.5 3.5 9 8 13.5"/><path d="M4 9h10.5a5.25 5.25 0 0 1 0 10.5H9"/>';

export const icons = {
  pencil: `<g transform="rotate(45 12 12)"><path d="M8.5 16 12 23l3.5-7z" fill="${SKIN}"/><path d="M8.5 5.5h7V16h-7z" fill="${CORAL}"/><path d="M8.5 5.5V3A1.5 1.5 0 0 1 10 1.5h4A1.5 1.5 0 0 1 15.5 3v2.5z" fill="${PINK}"/></g>`,
  eraser: `<g transform="rotate(-40 12 11)"><rect x="2.5" y="6.5" width="19" height="9" rx="2" fill="#fff"/><path d="M4.5 6.5H10v9H4.5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2z" fill="${PINK}"/></g><path d="M11 21.5h9.5"/>`,
  undo,
  redo: `<g transform="matrix(-1 0 0 1 24 0)">${undo}</g>`,
  trash: '<path d="M6 7l.9 12.2a1.5 1.5 0 0 0 1.5 1.3h7.2a1.5 1.5 0 0 0 1.5-1.3L18 7"/><path d="M3.5 7h17M9 7V3.5h6V7M10 11.5v4.5M14 11.5v4.5"/>',
  timer: '<circle cx="12" cy="13.5" r="8"/><path d="M12 9v4.5l3 2M9.5 2h5M12 2v3.5"/>',
  done: `<circle cx="12" cy="12" r="9.5" fill="${MINT}"/><path d="m7.5 12.5 3 3 6-6.5"/>`,
  trophy: `<path d="M7 5H3.5v1.5A4 4 0 0 0 7.5 10.5M17 5h3.5v1.5a4 4 0 0 1-4 4M12 14.5v6M8 20.5h8"/><path d="M7 3h10v6.5a5 5 0 0 1-10 0z" fill="${YELLOW}"/>`,
  crown: `<path d="m3 7.5 4.5 4L12 4.5l4.5 7 4.5-4-1.8 11.5H4.8z" fill="${YELLOW}"/>`,
  party: `<path d="M3 21 8 8.5 15.5 16z" fill="${YELLOW}"/><path d="M12.5 8c-.5-2 .5-4 2.5-5M16 11.5c2-1 3.5-1 5 .5"/><circle cx="19.5" cy="5.5" r="2.2" fill="${CORAL}" stroke="none"/>`,
  phone: '<rect x="6.5" y="2" width="11" height="20" rx="2.5" fill="#fff"/><path d="M11 18.5h2"/>',
  install: '<rect x="5.5" y="2" width="13" height="20" rx="2.5" fill="#fff"/><path d="M12 6.5V14M9 11.5l3 3 3-3M11 18.5h2"/>',
  wow: `<circle cx="12" cy="12" r="10" fill="${YELLOW}"/><path d="m8.2 5.2 1.1 2.3 2.5.3-1.8 1.8.45 2.5-2.25-1.2-2.25 1.2.45-2.5-1.8-1.8 2.5-.3z" fill="currentColor" stroke="none"/><path d="m15.8 5.2 1.1 2.3 2.5.3-1.8 1.8.45 2.5-2.25-1.2-2.25 1.2.45-2.5-1.8-1.8 2.5-.3z" fill="currentColor" stroke="none"/><path d="M7 13.8h10a5 5 0 0 1-10 0z" fill="${CORAL}" stroke-width="1.8"/>`,
  sick: `<circle cx="12" cy="12" r="10" fill="#a5d98a"/><path d="m6.5 7 2.8 1.7-2.8 1.7M17.5 7l-2.8 1.7 2.8 1.7"/><path d="M8.5 14h7v7.5a1.75 1.75 0 0 1-3.5 0 1.75 1.75 0 0 1-3.5 1z" fill="#5fae3a" stroke-width="1.8"/>`,
  puzzled: `<circle cx="11" cy="13" r="9" fill="#a9d4ff"/><path d="M7.8 12.2v.5M13.8 12.2v.5M6 9.8l3-.6M8 17.3c1.5-1.4 2.6.3 3.8-.1s1.2-1 2.4-1"/><path d="M17.8 3.5a2.3 2.3 0 1 1 3.4 2c-.8.5-1.1.9-1.1 1.8M20.1 10.4v.1" stroke="#fff" stroke-width="5"/><path d="M17.8 3.5a2.3 2.3 0 1 1 3.4 2c-.8.5-1.1.9-1.1 1.8M20.1 10.4v.1"/>`,
  share: '<path d="M8 9.5H5v11h14v-11h-3M12 15V3M8 6.5l4-4 4 4"/>',
  exact: '<path d="m4.5 12.5 5 5 10-11"/>',
  close: '<path d="M4 9.5c2.7-3 5.3-3 8 0s5.3 3 8 0M4 16c2.7-3 5.3-3 8 0s5.3 3 8 0"/>',
  wrong: '<path d="m6 6 12 12M18 6 6 18"/>',
};

export type IconName = keyof typeof icons;
