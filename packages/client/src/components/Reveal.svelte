<script lang="ts">
  import { onDestroy } from "svelte";
  import type { Reaction } from "@krabbelketen/shared";
  import { game } from "../stores";
  import { actions } from "../connection";
  import { avatarUrl } from "../avatars";
  import Reactions from "./Reactions.svelte";
  import BookStrip from "./BookStrip.svelte";
  import ShareBook from "./ShareBook.svelte";
  import StartNotice from "./StartNotice.svelte";
  import Scoreboard from "./Scoreboard.svelte";

  // Zo kort na het omslaan telt een tik niet: dat is een dubbele tik, of de
  // volgende stap kwam net vanzelf.
  const SETTLE_MS = 700;
  // De server laat je per tekening eens per 3 seconden reageren (zie Room.ts). Iets
  // langer wachten, zodat een tik nooit stilletjes wegvalt.
  const REACTION_PAUSE_MS = 3200;

  $: reveal = $game.reveal;
  $: chains = reveal?.chains ?? [];
  $: page = reveal?.page ?? 0;
  // Elk boekje telt evenveel bladzijden; na het laatste volgt het scorebord. Zie
  // PagePayload.page.
  $: perBook = Math.max(1, (chains[0]?.entries.length ?? 1) - 1);
  $: last = chains.length * perBook;
  $: finished = page === last;
  $: live = Math.floor(page / perBook); // het boekje waar de groep is
  $: guessShown = page % 2 === 1;
  $: answerPage = guessShown ? page : page + 1; // de gok komt vlak na de tekening

  // Iedereen krijgt tegelijk iets nieuws te zien: de server gaat vanzelf verder, en
  // de leider kan versnellen of pauzeren. Scrol je terug, dan blijf je in dat
  // boekje (`own`) tot je weer onderaan bent; null = met de groep mee.
  let own: number | null = null;
  $: book = own ?? live;
  $: steps = book < live ? perBook : (page % perBook) + 1;
  $: paused = reveal?.paused ?? false;
  $: turner = reveal?.turner ?? null;
  $: turning = turner?.nr === $game.me;

  // Kwam er iets bij terwijl je terugkeek?
  let leftAt = 0;
  $: if (own === null) leftAt = page;
  $: isNew = page > leftAt;

  function arrive() {
    if (!finished && book === live) own = null;
  }

  let turnedAt = 0;
  $: page, (turnedAt = Date.now());
  function next() {
    if (!turning || finished || Date.now() - turnedAt < SETTLE_MS) return;
    own = null;
    actions.nextPage(page);
  }

  let strip: BookStrip | undefined;
  const inView = (drawing: number) => strip?.shows(drawing) ?? false;

  let cooling: number[] = [];
  const timers = new Set<ReturnType<typeof setTimeout>>();
  function react(reaction: Reaction, drawing: number) {
    actions.react(reaction, drawing);
    cooling = [...cooling, drawing];
    const timer = setTimeout(() => {
      timers.delete(timer);
      cooling = cooling.filter((p) => p !== drawing);
    }, REACTION_PAUSE_MS);
    timers.add(timer);
  }
  onDestroy(() => timers.forEach(clearTimeout));

  function onKeydown(e: KeyboardEvent) {
    if (e.key === "ArrowRight" && !document.querySelector("dialog[open]")) next();
  }

  // Op een telefoon krijgt een boekje het hele scherm (zie app.css); App.svelte
  // haalt de class weg zodra je de onthulling verlaat.
  $: document.body.classList.toggle("reading", book < chains.length);
</script>

<svelte:window on:keydown={onKeydown} />

<StartNotice />
<Reactions {inView} />

{#if book < chains.length}
  <div class="card play book">
    <nav class="books" aria-label="Boekjes">
      {#each chains as chain, i}
        <button
          class:active={i === book}
          class:read={i < live}
          disabled={i > live}
          aria-label="Boekje van {chain.owner}"
          aria-current={i === book}
          title="Boekje van {chain.owner}"
          on:click={() => (own = i === live ? null : i)}
        >
          <img src={avatarUrl(chain.avatar)} alt="" />
        </button>
      {/each}
    </nav>

    <div class="view">
      {#key book}
        <BookStrip
          bind:this={strip}
          chain={chains[book]}
          {steps}
          firstPage={book * perBook}
          tint={book % 4}
          following={own === null}
          reactions={reveal?.reactions ?? []}
          me={$game.me}
          {cooling}
          on:react={(e) => react(e.detail.reaction, e.detail.page)}
          on:leave={() => (own = book)}
          on:arrive={arrive}
        />
      {/key}
      {#if own !== null && !finished}
        <button class="back" class:fresh={isNew} on:click={() => (own = null)}>
          {isNew ? "Er is iets nieuws" : "Terug naar de groep"} ↓
        </button>
      {/if}
    </div>

    {#if finished}
      <div class="turn">
        <button class="secondary" disabled={book === 0} on:click={() => (own = book - 1)}>Vorige</button>
        <button class="next" on:click={() => (own = book + 1 < chains.length ? book + 1 : null)}>
          {book + 1 < chains.length ? "Volgend boekje" : "Naar de punten"}
        </button>
      </div>
      <div class="pace sharing">
        <ShareBook chain={chains[book]} />
        <button class="link" on:click={() => (own = null)}>Naar de punten</button>
      </div>
    {:else}
      {#if turning}
        <div class="turn">
          <button class="secondary" on:click={() => actions.pause(!paused)}>
            {paused ? "Verder" : "Pauze"}
          </button>
          <button class="next" on:click={next}>
            {#if answerPage + 1 === last}
              Naar de punten
            {:else if (answerPage + 1) % perBook === 0}
              Volgend boekje
            {:else}
              Volgende tekening
            {/if}
          </button>
        </div>
      {/if}
      <div class="pace">
        {#if paused}
          <span>{turning ? "Op pauze" : `${turner?.name ?? "De leider"} heeft op pauze gezet`}</span>
        {:else}
          <span>Zo gaat het verder</span>
          {#key page}
            <div class="wait" aria-hidden="true">
              {#if guessShown}<i style="animation-duration: {reveal?.nextInMs ?? 0}ms"></i>{/if}
            </div>
          {/key}
        {/if}
      </div>
    {/if}
  </div>
{:else}
  <div class="card">
    <Scoreboard scores={reveal?.scores ?? []} />
    <div class="end">
      <button on:click={actions.backToLobby}>Terug naar de lobby</button>
      <button class="secondary" on:click={() => (own = 0)}>Boekjes teruglezen of delen</button>
    </div>
    <p class="linger">De anderen blijven rustig kijken tot ze zelf teruggaan.</p>
  </div>
{/if}

<style>
  .book { display: flex; flex-direction: column; height: max(420px, 100dvh - 150px); box-sizing: border-box; }
  .view { position: relative; display: flex; flex: 1; min-height: 0; margin: 10px 0; }
  .view > :global(.strip) { width: 100%; }
  .back {
    position: absolute;
    bottom: 8px;
    left: 50%;
    margin: 0;
    padding: 8px 16px;
    font-size: 0.9rem;
    white-space: nowrap;
    color: var(--ink);
    background: #fff;
    transform: translateX(-50%);
  }
  .back:active:not(:disabled) { transform: translateX(-50%) scale(0.96); }
  .back.fresh { background: #ffd84d; }
  .books {
    display: flex;
    justify-content: center;
    gap: 6px;
  }
  .books button {
    flex: 0 1 40px;
    min-width: 0;
    margin: 0;
    padding: 0;
    background: none;
    border: 3px solid transparent;
    border-radius: 13px;
    box-shadow: none;
    opacity: 0.45;
  }
  .books button.read { opacity: 0.75; }
  .books button.active { opacity: 1; border-color: var(--purple); }
  .books button:active:not(:disabled) { transform: none; box-shadow: none; }
  .books img { display: block; width: 100%; }

  .turn { display: flex; gap: 10px; }
  .turn button { margin: 0; padding: 12px 16px; font-size: 1rem; }
  .turn .secondary:disabled { background: #fff; }
  .next { flex: 1; }
  .wait {
    width: 120px;
    height: 8px;
    overflow: hidden;
    background: #fff;
    border: 2px solid var(--ink);
    border-radius: 6px;
  }
  .wait i {
    display: block;
    height: 100%;
    background: var(--purple);
    transform-origin: left;
    animation: fill linear both;
  }
  @keyframes fill { from { transform: scaleX(0); } }

  .pace {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
  }
  .pace,
  .linger {
    margin: 12px 0 0;
    font-size: 0.8rem;
    color: var(--muted);
    text-align: center;
  }
  .link {
    margin: 0;
    padding: 4px;
    font-size: inherit;
    font-weight: 700;
    color: var(--ink);
    text-decoration: underline;
    background: none;
    border: none;
    border-radius: 6px;
    box-shadow: none;
  }
  .link:active:not(:disabled) { transform: none; box-shadow: none; }

  .end { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 18px; }
  .end button { flex: 1 0 auto; margin: 0; padding: 13px 16px; font-size: 1rem; }

  /* Telefoon: precies één scherm, met de knoppen altijd op dezelfde plek. */
  @media (max-width: 600px) {
    .book { height: calc(100dvh - 16px - var(--logo, 0px)); }
    .books button { flex-basis: 36px; }
    .view { margin: 6px 0; }
    .pace { min-height: 30px; margin: 8px 0 0; }
  }
</style>
