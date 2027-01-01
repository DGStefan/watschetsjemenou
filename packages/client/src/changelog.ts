// De changelog wordt bij het bouwen uit de root ingelezen: changelog.txt is de
// enige bron, voor zowel de repo als de app.
import text from "../../../changelog.txt?raw";

export interface Release {
  title: string; // versie en/of datum
  groups: { title: string; items: string[] }[]; // Nieuw / Gewijzigd / Opgelost …
}

/**
 * Leest de vaste opmaak van changelog.txt: een kop (versie/datum) onderstreept met streepjes,
 * daaronder tussenkopjes met "- "-regels (afgebroken regels springen in). Alles
 * vóór de eerste kop is toelichting voor de repo en slaan we over.
 */
function parse(source: string): Release[] {
  const releases: Release[] = [];
  const lines = source.split(/\r?\n/);

  lines.forEach((line, i) => {
    if (/^-{3,}$/.test(lines[i + 1] ?? "")) {
      releases.push({ title: line.trim(), groups: [] });
      return;
    }
    const groups = releases[releases.length - 1]?.groups;
    if (!groups || !line.trim() || /^-{3,}$/.test(line)) return;

    const items = groups[groups.length - 1]?.items;
    if (line.startsWith("- ")) items?.push(line.slice(2).trim());
    else if (/^\s/.test(line) && items?.length) items[items.length - 1] += ` ${line.trim()}`;
    else groups.push({ title: line.trim(), items: [] });
  });
  return releases;
}

export const releases = parse(text);
