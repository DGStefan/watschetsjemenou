<script lang="ts">
  import { onDestroy } from "svelte";
  import { game } from "../stores";
  import { actions } from "../connection";
  import { avatarUrl } from "../avatars";
  import { ranksOf } from "../ranks";
  import Icon from "./Icon.svelte";
  import Invite from "./Invite.svelte";

  $: waiting = $game.waiting;
  // De moeilijkheid is gedeeld: iedereen in de lobby ziet dezelfde keuze.
  $: difficulty = waiting?.difficulty ?? "eenvoudig";
  $: scores = waiting?.scores ?? [];
  $: anyPoints = scores.some((s) => s.points > 0);
  // Voor het eerste potje zijn er nog geen plaatsen; dan is het gewoon een telling.
  $: ranks = anyPoints ? ranksOf(scores) : scores.map((_, i) => i + 1);

  $: leader = scores.find((s) => s.nr === waiting?.leader);
  $: leading = leader !== undefined && leader.nr === $game.me;
  $: present = scores.filter((s) => !s.away);
  $: readers = present.filter((s) => s.reading && s.nr !== $game.me).map((s) => s.name);

  const list = (names: string[]) =>
    names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} en ${names[names.length - 1]}`;

  // Starten haalt iedereen bij de boekjes weg; vraag dat dus eerst na.
  let confirming = false;
  $: if (readers.length === 0) confirming = false;
  function start() {
    if (readers.length > 0 && !confirming) confirming = true;
    else actions.start();
  }

  // De speler aan wie je de leiding wilt geven.
  let chosen: number | null = null;
  $: if (!leading || !present.some((s) => s.nr === chosen)) chosen = null;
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
  <h2>Wachtkamer</h2>

  <div class="scores">
    {#each scores as row, i}
      <div class="score-row">
        <span class="rank">{#if anyPoints && ranks[i] === 1}<Icon name="trophy" />{:else}{ranks[i]}.{/if}</span>
        <img class="pavatar" src={avatarUrl(row.avatar)} alt="" />
        <span class="pname">
          {row.name}
          {#if row.nr === leader?.nr}
            <span class="crown" role="img" aria-label="Leider" title="Leider"><Icon name="crown" /></span>
          {/if}
          {#if row.away}
            <span class="where">even weg</span>
          {:else if row.reading}
            <span class="where">bij de boekjes</span>
          {/if}
        </span>
        {#if leading && row.nr !== $game.me && !row.away}
          <button
            class="give"
            aria-label="Maak {row.name} leider"
            title="Maak {row.name} leider"
            aria-expanded={chosen === row.nr}
            on:click={() => (chosen = chosen === row.nr ? null : row.nr)}
          >
            <Icon name="crown" />
          </button>
        {/if}
        <span class="pscore">{row.points}<span class="pt">pt</span></span>
      </div>
      {#if chosen === row.nr}
        <div class="confirm">
          <span>{row.name} de leider maken?</span>
          <button on:click={() => handOver(row.nr)}>Ja</button>
          <button class="no" on:click={() => (chosen = null)}>Nee</button>
        </div>
      {/if}
    {/each}
  </div>

  <p class="status" class:ready={waiting?.canStart && readers.length === 0} aria-live="polite">
    {#if leader?.away}
      {leader.name} is even weg. Duurt dat te lang, dan krijgt iemand anders de leiding.
    {:else if news}
      <strong>{news}</strong>
    {:else if waiting?.canStart && readers.length > 0}
      {list(readers)} {readers.length === 1 ? "bladert" : "bladeren"} nog door de boekjes.
    {:else if waiting?.canStart && leading}
      {present.length} spelers in de lobby — klaar om te starten!
    {:else if waiting?.canStart}
      Wachten tot {leader?.name} start…
    {:else}
      Wachten op spelers… (minimaal {waiting?.minPlayers ?? 2})
    {/if}
  </p>

  <div class="settings">
    <span class="settings-title">Instellingen</span>
    <span class="settings-note">
      {leading ? "Geldt voor iedereen in de lobby." : `${leader?.name ?? "De leider"} kiest voor iedereen.`}
    </span>

    <span class="field-label diff-label">Moeilijkheid</span>
    <div class="diff-toggle">
      <button
        class:active={difficulty === "eenvoudig"}
        aria-pressed={difficulty === "eenvoudig"}
        disabled={!leading}
        on:click={() => actions.setDifficulty("eenvoudig")}
      >
        Eenvoudig
      </button>
      <button
        class:active={difficulty === "geavanceerd"}
        aria-pressed={difficulty === "geavanceerd"}
        disabled={!leading}
        on:click={() => actions.setDifficulty("geavanceerd")}
      >
        Geavanceerd
      </button>
    </div>
    <p class="diff-hint">
      {#if difficulty === "eenvoudig"}
        Gewone, goed tekenbare woorden.
      {:else}
        Samenstellingen en abstracte woorden — meer kans op hilarische
        misverstanden!
      {/if}
    </p>
  </div>

  <div class="actions">
    {#if leading}
      <button class="cta" on:click={start} disabled={!waiting?.canStart}>
        {confirming ? "Toch starten" : "Start het potje"}
      </button>
    {:else if canTakeLead}
      <button class="cta" on:click={actions.takeLead}>Leiding overnemen</button>
    {/if}
    <button class="leave" on:click={actions.leave}>Verlaten</button>
  </div>
</div>

<p class="room-hint">spelcode <strong>{$game.room}</strong> · <Invite room={$game.room} /></p>

<style>
  .scores {
    margin: 14px 0 4px;
  }
  .score-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 4px;
    border-top: 2px dashed #edece4;
  }
  .score-row:first-child {
    border-top: none;
    padding-top: 4px;
  }
  .rank {
    width: 22px;
    text-align: center;
    font-weight: 800;
    color: #888780;
  }
  .pavatar {
    flex: none;
    width: 44px;
    height: 44px;
    border-radius: 12px;
    border: 2.5px solid #1f2d4d;
    display: block;
  }
  .pname {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
    font-size: 1.3rem;
    font-weight: 800;
    color: #1f2d4d;
  }
  .crown { font-size: 1.05rem; }
  .where {
    display: block;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--muted);
  }
  .give {
    flex: none;
    margin: 0;
    padding: 8px;
    font-size: 1rem;
    line-height: 1;
    color: var(--ink);
    background: none;
    border: none;
    box-shadow: none;
  }
  /* Een lege kroon: deze speler kan de leider worden. */
  .give :global(.icon) { opacity: 0.4; filter: grayscale(1); }
  .give:hover :global(.icon),
  .give[aria-expanded="true"] :global(.icon) { opacity: 1; filter: none; }
  .confirm {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    padding: 0 4px 12px;
    font-weight: 700;
  }
  .confirm span { overflow-wrap: anywhere; }
  .confirm button { margin: 0; padding: 7px 16px; font-size: 0.95rem; box-shadow: none; }
  .confirm .no { background: #fff; color: var(--ink); }
  .pscore {
    font-size: 1.5rem;
    font-weight: 800;
    color: #6c5ce7;
  }
  .pscore .pt {
    font-size: 0.8rem;
    font-weight: 700;
    margin-left: 3px;
    color: #8a8fb0;
  }
  .status.ready {
    color: #0f6e56;
    font-weight: 700;
  }
  .settings {
    margin-top: 20px;
    padding: 18px 18px 20px;
    background: #f6faff;
    border: 2px solid #e5edfa;
    border-radius: 18px;
  }
  .settings-title {
    display: block;
    font-size: 1rem;
    font-weight: 800;
    color: var(--ink);
  }
  .settings-note {
    display: block;
    font-size: 0.9rem;
    color: #8a8fb0;
    margin-top: 3px;
  }
  .diff-label {
    /* alleen de spacing wijkt af; look komt van .field-label in app.css */
    margin: 18px 0 14px;
  }
  .diff-toggle {
    display: flex;
    flex-wrap: wrap; /* past het niet naast elkaar, dan onder elkaar */
    gap: 10px;
  }
  .diff-toggle button {
    flex: 1 0 auto;
    margin-top: 0;
    padding-inline: 12px;
    background: #fff;
    color: #1f2d4d;
    box-shadow: 3px 3px 0 #1f2d4d;
  }
  .diff-toggle button.active {
    background: #6c5ce7;
    color: #fff;
  }
  /* Alleen de leider kiest; de anderen zien wel wat er gekozen is. */
  .diff-toggle button:disabled {
    border-color: #b9c4da;
    color: #8a97b3;
    box-shadow: none;
  }
  .diff-toggle button.active:disabled { background: #e3def9; color: #4b3fb0; border-color: #a79df0; }
  .diff-hint {
    font-size: 0.95rem;
    color: #51607d;
    margin: 16px 0 0;
    min-height: 1.2em;
    line-height: 1.45;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: stretch;
    gap: 10px;
    margin-top: 22px;
  }
  .actions button {
    margin-top: 0;
    white-space: nowrap;
  }
  .leave {
    background: #fff;
    color: #b23b3b;
    box-shadow: 3px 3px 0 #b23b3b;
    white-space: nowrap;
  }
  .room-hint {
    text-align: center;
    font-size: 0.85rem;
    color: #7c89a3;
    margin: 4px 0 0;
  }
  .room-hint strong {
    letter-spacing: 1px;
  }

  @media (max-width: 600px) {
    .score-row { padding: 8px 0; }
    .settings {
      margin-top: 14px;
      padding: 14px 12px;
    }
    .diff-label { margin: 12px 0 8px; }
    .diff-hint { margin-top: 12px; }
    .actions { margin-top: 16px; }
    .actions .cta { flex: 1 0 auto; }
  }
</style>
