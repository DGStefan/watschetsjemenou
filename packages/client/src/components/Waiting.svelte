<script lang="ts">
  import { onDestroy, tick } from "svelte";
  import { game } from "../stores";
  import { actions } from "../connection";
  import { avatarUrl } from "../avatars";
  import { MASCOT } from "../brand";
  import { ranksOf } from "../ranks";
  import { categoryLabel } from "@krabbelketen/shared";
  import CategoryIcon from "./CategoryIcon.svelte";
  import Icon from "./Icon.svelte";
  import Invite from "./Invite.svelte";
  import Seconds from "./Seconds.svelte";
  import WordSettings from "./WordSettings.svelte";

  $: waiting = $game.waiting;
  // De woorden zijn gedeeld: iedereen in de lobby ziet dezelfde keuze.
  let settings: WordSettings;
  $: difficulty = waiting?.difficulty ?? "eenvoudig";
  $: categories = waiting?.categories ?? [];
  $: picked = categories.filter((c) => c.on);
  $: summary = summarize(
    picked.map((c) => categoryLabel(c.key)),
    categories.filter((c) => !c.on).map((c) => categoryLabel(c.key)),
  );
  function summarize(on: string[], off: string[]): string {
    if (off.length === 0) return "Alle categorieën";
    if (on.length <= 3) return list(on);
    if (off.length <= 2) return `Alles behalve ${list(off)}`;
    return `${on.length} van de ${on.length + off.length} categorieën`;
  }
  $: scores = waiting?.scores ?? [];
  $: anyPoints = scores.some((s) => s.points > 0);
  $: ranks = ranksOf(scores);

  $: leader = scores.find((s) => s.nr === waiting?.leader);
  $: leading = leader !== undefined && leader.nr === $game.me;
  $: present = scores.filter((s) => !s.away);
  $: missing = Math.max(0, (waiting?.minPlayers ?? 2) - present.length);
  $: readers = present.filter((s) => s.reading && s.nr !== $game.me).map((s) => s.name);

  const list = (names: string[]) =>
    names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} en ${names[names.length - 1]}`;

  const GROUP = ["", "", "tweeën", "drieën", "vieren", "vijven", "zessen", "zevenen", "achten"];
  const together = (n: number) => (GROUP[n] ? `Met z'n ${GROUP[n]}` : `Met ${n} spelers`);

  // De speler aan wie je de leiding wilt geven.
  let chosen: number | null = null;
  $: candidate = scores.find((s) => s.nr === chosen);
  $: if (!leading || !present.some((s) => s.nr === chosen)) chosen = null;
  let host: HTMLElement;
  async function choose(nr: number) {
    chosen = chosen === nr ? null : nr;
    await tick();
    if (chosen !== null) host.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function handOver(nr: number) {
    actions.makeLeader(nr);
    chosen = null;
  }

  // Meld het even als de leiding wisselt.
  let news = "";
  let newsTimer: ReturnType<typeof setTimeout> | undefined;
  let previous: number | undefined;
  $: announce(leader?.nr, leading, leader?.name);
  function announce(nr: number | undefined, you: boolean, name: string | undefined) {
    if (nr === previous) return;
    if (previous !== undefined && nr !== undefined) {
      news = you ? "Jij bent nu de leider" : `${name} is nu de leider`;
      clearTimeout(newsTimer);
      newsTimer = setTimeout(() => (news = ""), 5000);
    }
    previous = nr;
  }

  // Wacht iedereen te lang op de leider, dan mag je het overnemen.
  let canTakeLead = false;
  let takeTimer: ReturnType<typeof setTimeout> | undefined;
  $: watchTakeover(leading ? null : (waiting?.takeoverAt ?? null));
  function watchTakeover(at: number | null) {
    clearTimeout(takeTimer);
    canTakeLead = at !== null && at <= Date.now();
    if (at !== null && !canTakeLead) {
      takeTimer = setTimeout(() => (canTakeLead = true), at - Date.now());
    }
  }

  onDestroy(() => {
    clearTimeout(newsTimer);
    clearTimeout(takeTimer);
  });
</script>

<div class="card">
  <header>
    <h2>Wachtkamer</h2>
    <button class="secondary leave" on:click={actions.leave}>Verlaten</button>
  </header>

  <div class="host" bind:this={host}>
    <img src={MASCOT} alt="" class:happy={waiting?.canStart && !leader?.away} />
    <div class="bubble" aria-live="polite">
      {#if candidate}
        {candidate.name} de leider maken?
        <div class="answer">
          <button on:click={() => candidate && handOver(candidate.nr)}>Ja</button>
          <button class="no" on:click={() => (chosen = null)}>Nee</button>
        </div>
      {:else if waiting?.startAt}
        We beginnen over <span aria-hidden="true"><Seconds until={waiting.startAt} /></span>.
        {#if readers.length > 0}{list(readers)} {readers.length === 1 ? "kijkt" : "kijken"} nog even.{/if}
      {:else if leader?.away}
        {leader.name} is even weg. Duurt dat te lang, dan krijgt iemand anders de leiding.
      {:else if news}
        <strong>{news}</strong>
      {:else if missing > 0}
        Nog {missing} {missing === 1 ? "speler" : "spelers"} nodig. Wie nodig je uit?
      {:else if readers.length > 0}
        {list(readers)} {readers.length === 1 ? "bladert" : "bladeren"} nog door de boekjes.
      {:else if leading}
        {together(present.length)}! Is iedereen er? Start maar.
      {:else}
        {together(present.length)}! Nog even wachten tot {leader?.name} start…
      {/if}
    </div>
  </div>

  <ul class="players">
    {#each scores as row, i (row.nr)}
      <li class="player" class:away={row.away}>
        <span class="face">
          <img class="pavatar" src={avatarUrl(row.avatar)} alt="" />
          {#if row.nr === leader?.nr}
            <span class="crown" role="img" aria-label="Leider" title="Leider"><Icon name="crown" /></span>
          {:else if leading && !row.away}
            <button
              class="give"
              aria-label="Maak {row.name} leider"
              title="Maak {row.name} leider"
              aria-expanded={chosen === row.nr}
              on:click={() => choose(row.nr)}
            >
              <Icon name="crown" />
            </button>
          {/if}
        </span>
        <span class="pname">{row.name}</span>
        {#if row.away}
          <span class="where">even weg</span>
        {:else if row.reading}
          <span class="where">bij de boekjes</span>
        {:else if row.nr === $game.me && !anyPoints}
          <span class="where">dat ben jij</span>
        {/if}
        {#if anyPoints}
          <span class="pscore" class:first={ranks[i] === 1}>
            {#if ranks[i] === 1}<Icon name="trophy" />{:else}{ranks[i]}e ·{/if}
            {row.points} pt
          </span>
        {/if}
      </li>
    {/each}
    {#if missing === 0}
      <li class="player"><Invite room={$game.room} seat /></li>
    {/if}
  </ul>

  {#if missing > 0}
    <div class="ticket">
      <span>Spelcode</span>
      <strong>{$game.room}</strong>
      <Invite room={$game.room} />
    </div>
  {/if}

  <!-- Iedereen ziet met welke woorden je speelt; alleen de leider past het aan. -->
  <button class="words" on:click={() => settings.open()}>
    <span class="what">
      <strong>{difficulty === "eenvoudig" ? "Eenvoudig" : "Geavanceerd"}</strong>
      <span>{summary}</span>
    </span>
    <span class="edit">
      <span>{leading ? "Aanpassen" : "Bekijken"}</span>
      {#if leading}<Icon name="pencil" />{/if}
    </span>
    <!-- Bij (bijna) alles zegt de tekst al genoeg. -->
    {#if categories.length - picked.length > 2}
      <span class="pics" aria-hidden="true">
        {#each picked as { key } (key)}<CategoryIcon category={key} />{/each}
      </span>
    {/if}
  </button>
  <WordSettings bind:this={settings} {difficulty} {categories} {leading} />

  {#if leading && waiting?.canStart}
    <div class="actions">
      {#if waiting.startAt}
        <button class="cta" on:click={actions.cancelStart}>Toch nog wachten</button>
      {:else}
        <button class="cta" on:click={actions.start}>Start het potje</button>
      {/if}
    </div>
  {:else if canTakeLead}
    <div class="actions"><button class="cta" on:click={actions.takeLead}>Leiding overnemen</button></div>
  {/if}
</div>

{#if missing === 0}
  <p class="room-hint">spelcode <strong>{$game.room}</strong></p>
{/if}

<style>
  header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  h2 { margin: 0; font-family: Fredoka, system-ui, sans-serif; font-size: 1.6rem; font-weight: 600; }
  .leave { color: #b23b3b; }

  /* Krabbel vertelt hoe het ervoor staat. */
  .host { display: flex; align-items: center; gap: 16px; margin: 14px 0 22px; }
  .host img { flex: none; width: 62px; }
  .host img.happy { animation: hop 2.6s ease-in-out infinite; }
  .bubble {
    position: relative;
    margin: 0;
    padding: 10px 14px;
    font-weight: 700;
    line-height: 1.4;
    overflow-wrap: anywhere;
    background: #eef6ff;
    border: 2.5px solid var(--ink);
    border-radius: 16px;
  }
  .bubble::before {
    content: "";
    position: absolute;
    left: -9px;
    top: 50%;
    width: 13px;
    height: 13px;
    margin-top: -8px;
    background: inherit;
    border: solid var(--ink);
    border-width: 0 0 2.5px 2.5px;
    transform: rotate(45deg);
  }

  .players {
    --seat: 84px;
    --across: 4;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 20px 10px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .player {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: calc((100% - (var(--across) - 1) * 10px) / var(--across));
    text-align: center;
    animation: plop 0.4s cubic-bezier(0.3, 1.6, 0.6, 1) backwards;
  }
  .face { position: relative; width: var(--seat); height: var(--seat); margin-bottom: 6px; }
  .pavatar { display: block; width: 100%; height: 100%; }
  .away .pavatar { opacity: 0.45; filter: grayscale(1); }
  .pname { max-width: 100%; font-weight: 800; line-height: 1.2; overflow-wrap: anywhere; }
  .where { font-size: 0.8rem; font-weight: 600; color: var(--muted); }

  .crown {
    position: absolute;
    top: -19px;
    left: 50%;
    font-size: 1.9rem;
    line-height: 1;
    transform: translateX(-50%) rotate(-7deg);
  }
  /* Een grijze kroon: deze speler kan de leider worden. */
  .give {
    position: absolute;
    top: -10px;
    right: -10px;
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    margin: 0;
    padding: 0;
    font-size: 1rem;
    color: var(--ink);
    background: #fff;
    border: 2px solid #b9c4da;
    border-radius: 50%;
    box-shadow: none;
  }
  .give:active:not(:disabled) { transform: scale(0.9); box-shadow: none; }
  .give :global(.icon) { opacity: 0.45; filter: grayscale(1); }
  .give:hover, .give[aria-expanded="true"] { border-color: var(--ink); }
  .give:hover :global(.icon),
  .give[aria-expanded="true"] :global(.icon) { opacity: 1; filter: none; }

  .pscore {
    margin-top: 4px;
    padding: 1px 10px;
    font-size: 0.9rem;
    font-weight: 800;
    color: #4b3fb0;
    white-space: nowrap;
    background: #ece8fd;
    border-radius: 99px;
  }
  .pscore.first { color: var(--ink); background: #ffd84d; }

  .answer { display: flex; gap: 10px; margin: 8px 0 2px; }
  .answer button { margin: 0; padding: 6px 18px; font-size: 0.95rem; box-shadow: none; }
  .answer .no { color: var(--ink); background: #fff; }

  /* Nog te weinig spelers: de code groot op een papiertje. */
  .ticket {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: 24px;
    padding: 12px 18px 18px;
    background: #ffd84d;
    border: 3px solid var(--ink);
    border-radius: 18px;
    box-shadow: 4px 4px 0 var(--ink);
    transform: rotate(-1deg);
  }
  .ticket span { font-size: 0.9rem; font-weight: 700; }
  .ticket strong {
    margin-bottom: 10px;
    font-family: Fredoka, system-ui, sans-serif;
    font-size: 2.6rem;
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: 0.12em;
    text-indent: 0.12em;
  }

  .words {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 12px;
    width: 100%;
    margin: 24px 0 0;
    padding: 10px 14px;
    text-align: left;
    color: var(--ink);
    background: #f5f3ff;
    border: 2.5px solid var(--ink);
    border-radius: 16px;
    box-shadow: none;
  }
  .words:active:not(:disabled) { transform: scale(0.98); box-shadow: none; }
  .pics { display: flex; flex-basis: 100%; flex-wrap: wrap; gap: 8px 9px; font-size: 1.35rem; }
  .what { flex: 1; min-width: 0; line-height: 1.25; }
  .what strong { display: block; }
  .what span { font-size: 0.85rem; font-weight: 600; color: var(--muted); overflow-wrap: anywhere; }
  .edit { flex: none; font-size: 1.1rem; }
  .edit span { font-size: 0.85rem; color: #4b3fb0; text-decoration: underline; text-underline-offset: 3px; }

  /* Ook met veel spelers blijft de startknop in beeld. */
  .actions {
    position: sticky;
    bottom: 0;
    z-index: 1;
    margin: 6px 0 -12px;
    padding: 14px 4px 14px 0;
    background: linear-gradient(transparent, #fff 12px);
  }
  .actions .cta { width: 100%; margin: 0; padding-block: 15px; font-size: 1.1rem; }

  .room-hint { margin: 4px 0 0; font-size: 0.9rem; text-align: center; color: var(--muted); }
  .room-hint strong { letter-spacing: 1px; }

  @media (max-width: 600px) {
    .host { margin: 10px 0 20px; gap: 14px; }
    .host img { width: 54px; }
    .players { --seat: 76px; --across: 3; }
    /* Te smal voor het woord erbij; het potloodje zegt genoeg. */
    .edit span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  }
  @media (max-width: 340px) {
    .players { --seat: 66px; }
  }
  @keyframes hop {
    0%, 70%, 100% { transform: none; }
    78% { transform: translateY(-7px) rotate(-5deg); }
    86% { transform: none; }
    93% { transform: translateY(-4px) rotate(4deg); }
  }
  @keyframes plop {
    from { opacity: 0; transform: scale(0.4) rotate(-12deg); }
  }
  @media (prefers-reduced-motion: reduce) {
    .player, .host img.happy { animation: none; }
  }
</style>
