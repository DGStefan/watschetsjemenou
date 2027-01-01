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
  trophy: `<path d="M7 5H3.5v1.5A4 4 0 0 0 7.5 10.500M17 5h3.5v1.500a4 4 0 0 1-4 4M12 14.500v6M8 20.500h8"/><path d="M7 3h10v6.500a5 5 0 0 1-10 0z" fill="${YELLOW}"/>`,
  party: `<path d="M3 21 8 8.5 15.5 16z" fill="${YELLOW}"/><path d="M12.5 8c-.5-2 .5-4 2.5-5M16 11.500c2-1 3.5-1 5 .5"/><circle cx="19.5" cy="5.5" r="2.2" fill="${CORAL}" stroke="none"/>`,
  phone: '<rect x="6.5" y="2" width="11" height="20" rx="2.5" fill="#fff"/><path d="M11 18.500h2"/>',
  install: '<rect x="5.5" y="2" width="13" height="20" rx="2.5" fill="#fff"/><path d="M12 6.500V14M9 11.500l3 3 3-3M11 18.500h2"/>',
  happy: `<circle cx="12" cy="12" r="10" fill="${YELLOW}"/><path d="M8.5 9v.6M15.5 9v.6M7 13.8a5.5 5.5 0 0 0 10 0"/>`,
  sad: `<circle cx="12" cy="12" r="10" fill="#a9d4ff"/><path d="M8.5 9.5v.6M15.5 9.5v.6M7.8 17a5 5 0 0 1 8.4 0"/>`,
  angry: `<circle cx="12" cy="12" r="10" fill="${CORAL}"/><path d="m6.5 7.8 3.6 2M17.5 7.800l-3.6 2M9 12.200v.1M15 12.200v.1M8 17.200a4.8 4.8 0 0 1 8 0"/>`,
  exact: '<path d="m4.5 12.5 5 5 10-11"/>',
  close: '<path d="M4 9.500c2.7-3 5.3-3 8 0s5.3 3 8 0M4 16c2.7-3 5.3-3 8 0s5.3 3 8 0"/>',
  wrong: '<path d="m6 6 12 12M18 6 6 18"/>',
};

export type IconName = keyof typeof icons;
