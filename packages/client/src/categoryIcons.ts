// Een icoon per woordcategorie, in dezelfde stijl als icons.ts. De sleutels zijn
// die van de categorieën (zie categories.ts in shared).
const YELLOW = "#ffd84d";
const CORAL = "#ff7a59";
const PINK = "#ffd0e0";
const MINT = "#c8f2e2";
const GREEN = "#8fd08a";
const BLUE = "#a9d4ff";
const PURPLE = "#b9aef5";
const SKIN = "#ffe2c2";
const BROWN = "#c98b5a";
const FACE = 'fill="currentColor" stroke="none"';

export const categoryIcons: Record<string, string> = {
  animals: `<ellipse cx="12" cy="16" rx="5.2" ry="4.5" fill="${BROWN}"/><ellipse cx="4.8" cy="11.3" rx="2" ry="2.6" fill="${BROWN}"/><ellipse cx="9.3" cy="6.3" rx="2" ry="2.8" fill="${BROWN}"/><ellipse cx="14.7" cy="6.3" rx="2" ry="2.8" fill="${BROWN}"/><ellipse cx="19.2" cy="11.3" rx="2" ry="2.6" fill="${BROWN}"/>`,
  body: `<path d="M7.5 21.5v-3.8L4 13.2a1.6 1.6 0 0 1 2.5-2L8 12.8V5a1.6 1.6 0 0 1 3.2 0V3.6a1.6 1.6 0 0 1 3.2 0V5a1.6 1.6 0 0 1 3.2 0v2.5a1.5 1.5 0 0 1 3 0V15c0 2-1 3.200-2 4.300v2.200z" fill="${SKIN}"/><path d="M11.200 5v5.500M14.400 5v5.500M17.600 7.500v3.500" stroke-width="1.700"/>`,
  "food-drink": `<path d="M12 7.500C9.500 5.500 3.500 6 3.500 12.500c0 5 3.500 9 6 9 1 0 1.500-.5 2.500-.5s1.500.5 2.500.5c2.500 0 6-4 6-9C20.500 6 14.500 5.500 12 7.500z" fill="${CORAL}"/><path d="M12 7.500c0-2 .3-3.500 1.300-5"/><path d="M13.500 4.800c1.200-2 3.200-2.500 5-2.100-.3 2-2.300 3.300-5 2.100z" fill="${GREEN}" stroke-width="1.700"/>`,
  nature: `<path d="M10 15h4v6.500h-4z" fill="${BROWN}"/><path d="M12 2a5 5 0 0 1 4.900 4.200A4.800 4.800 0 0 1 16 15.700H8A4.800 4.800 0 0 1 7.100 6.200 5 5 0 0 1 12 2z" fill="${GREEN}"/>`,
  clothing: `<path d="M8.500 3 2 6.500l2 5 3-1.200V21h10V10.300l3 1.200 2-5L15.500 3a3.500 3.500 0 0 1-7 0z" fill="${BLUE}"/>`,
  vehicles: `<path d="M2 17v-4.500l3-1.200L7.300 6h8.200l3 5 3.500 1.300V17z" fill="${CORAL}"/><path d="M8.300 8.300h6l1.500 3H7z" fill="#fff" stroke-width="1.700"/><circle cx="7" cy="17.500" r="2.500" fill="#fff"/><circle cx="17" cy="17.500" r="2.500" fill="#fff"/>`,
  sports: `<circle cx="12" cy="12" r="9.800" fill="#fff"/><path d="m12 7.800 4 2.900-1.500 4.700h-5L8 10.700z" fill="currentColor"/><path d="M12 7.800V2.500M16 10.700l5-1.700M14.500 15.400l3.200 4.300M9.500 15.400l-3.200 4.300M8 10.700 3 9"/>`,
  "games-toys": `<rect x="3.500" y="3.500" width="17" height="17" rx="4" fill="${PURPLE}"/><g ${FACE}><circle cx="8.300" cy="8.300" r="1.700"/><circle cx="15.700" cy="8.300" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="8.300" cy="15.700" r="1.700"/><circle cx="15.700" cy="15.700" r="1.700"/></g>`,
  music: `<path d="M9 17.500V5l11-2.500v12.500"/><path d="M9 9l11-2.500"/><ellipse cx="6" cy="17.800" rx="3.200" ry="2.700" fill="${YELLOW}"/><ellipse cx="17" cy="15.300" rx="3.200" ry="2.700" fill="${YELLOW}"/>`,
  objects: `<path d="M9 17.500c0-3-3.500-4.300-3.500-8.800a6.500 6.500 0 0 1 13 0c0 4.500-3.500 5.800-3.500 8.800z" fill="${YELLOW}"/><path d="M9 17.500h6v2a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z" fill="#fff"/><path d="M10 10.500l2 2 2-2M12 12.500v5" stroke-width="1.700"/>`,
  "buildings-places": `<path d="M4.500 11v10.500h15V11" fill="${SKIN}"/><path d="M2 12 12 3l10 9z" fill="${CORAL}"/><path d="M10 21.500V16h4v5.500z" fill="${BLUE}"/>`,
  countries: `<circle cx="12" cy="12" r="9.800" fill="${BLUE}"/><path d="M6 4.500c2 .5 4.500 0 5 2s-2.500 2-2.500 4-2 2.500-3.500 1.500L2.500 11" fill="${GREEN}" stroke-width="1.700"/><path d="M21.500 10c-2-.5-5-.5-6 1.500s1 3 1 4.500.5 2.500 1.500 3.500" fill="${GREEN}" stroke-width="1.700"/>`,
  jobs: `<path d="M3.500 17a8.500 8.500 0 0 1 17 0z" fill="${YELLOW}"/><path d="M9.500 9V6h5v3l-.5 4h-4z" fill="${YELLOW}"/><path d="M2 17h20v2.500H2z" fill="${YELLOW}"/>`,
  "actions-feelings": `<circle cx="15.500" cy="4.200" r="2.500" fill="${SKIN}"/><path d="M4.500 11.500 8 7.500l5 1-3 6 4.500 2.500-1 5M10 14.500 8 18.500H3.500M13 8.500l2.500 3.500h4"/>`,
  characters: `<path d="M12 2.500 20.500 5v6.500c0 5-3.500 8.300-8.500 10.200-5-1.900-8.500-5.200-8.500-10.200V5z" fill="${CORAL}"/><path d="m12 6.500 1.600 3.300 3.600.5-2.600 2.500.6 3.600-3.200-1.700-3.200 1.700.6-3.600-2.600-2.500 3.600-.5z" fill="${YELLOW}" stroke-width="1.500"/>`,
  celebrities: `<path d="m12 2 3 6.300 6.800.9-5 4.800 1.300 6.800L12 17.500l-6.100 3.300 1.300-6.800-5-4.800L9 8.300z" fill="${YELLOW}"/><path d="M9.700 10.700v.6M14.300 10.700v.6M9.500 13.500c1.300 1.500 3.700 1.500 5 0" stroke-width="1.800"/>`,
  "fantasy-holidays": `<path d="M4 21.500 12 2l8 19.500z" fill="${PURPLE}"/><path d="M7.200 13.800c3 1.500 6.600 1.500 9.600 0M5.500 18c4 1.800 9 1.800 13 0" stroke-width="1.800"/><circle cx="12" cy="3.200" r="2" fill="${YELLOW}"/>`,
  abstract: `<path d="M7 16.500a5 5 0 0 1-.5-9.900 6 6 0 0 1 11.300 1.200 4.400 4.400 0 0 1-.8 8.700z" fill="${PINK}"/><circle cx="7.500" cy="19.500" r="1.600" fill="${PINK}"/><circle cx="4" cy="22" r=".7"/>`,
  sayings: `<path d="M4.500 3h15A2.500 2.500 0 0 1 22 5.500v8a2.500 2.500 0 0 1-2.500 2.500H12l-5.500 5V16h-2A2.500 2.500 0 0 1 2 13.500v-8A2.500 2.500 0 0 1 4.500 3z" fill="${MINT}"/><path d="M7 7.500h10M7 11.500h6"/>`,
};
