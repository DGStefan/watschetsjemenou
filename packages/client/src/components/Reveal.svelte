<script lang="ts">
  import { onDestroy } from "svelte";
  import type { Reaction } from "@krabbelketen/shared";
  import { game } from "../stores";
  import { actions } from "../connection";
  import { avatarUrl } from "../avatars";
  import Reactions from "./Reactions.svelte";
  import BookPage from "./BookPage.svelte";
  import ShareBook from "./ShareBook.svelte";
  import StartNotice from "./StartNotice.svelte";
  import Scoreboard from "./Scoreboard.svelte";

  // Zo kort na het omslaan telt een tik niet: dat is een dubbele tik, of de
  // bladzijde sloeg net vanzelf om.
  const SETTLE_MS = 700;
  // De server laat één reactie per 3 seconden door (zie Room.ts). Iets langer
  // wachten, zodat een tik door wisselende vertraging nooit stilletjes wegvalt.
  const REACTION_PAUSE_MS = 3200;

  $: reveal = $game.reveal;
  $: chains = reveal?.chains ?? [];
  $: groupPage = reveal?.page ?? 0;
  // Elke bladzijde is een stap (tekening of gok) in een boekje; daarna volgt het
  // scorebord. Zie PagePayload.page.
  $: pages = chains.flatMap((chain, book) =>
    chain.entries.slice(1).map((_, i) => ({ book, step: i + 1 })),
  );
  $: last = pages.length;

  // Iedereen kijkt samen: de server bladert, en de leider kan versnellen of
  // pauzeren. Na het scorebord leest ieder terug in zijn eigen tempo (`own`).
  $: finished = groupPage === last;
  let own: number | null = null;
  $: page = finished && own !== null ? own : groupPage;
  $: current = pages[page];
  $: paused = reveal?.paused ?? false;
  $: turner = reveal?.turner ?? null;
  $: turning = turner?.nr === $game.me;

  let turnedAt = 0;
  $: page, (turnedAt = Date.now());
  const tooSoon = () => Date.now() - turnedAt < SETTLE_MS;

  const isGuess = (p: number) => {
    const at = pages[p];
    return at !== undefined && chains[at.book].entries[at.step].type === "guess";
  };

  // Tekening en gok zijn twee bladzijden, maar reageren doe je op de tekening.
  const drawingOf = (p: number) => (isGuess(p) ? p - 1 : p);

  // Bij het teruglezen staat de gok er meteen bij: van gok naar gok.
  function next() {
    if (tooSoon()) return;
    if (finished) own = Math.min(last, page + 2);
    else if (turning) actions.nextPage(page);
  }
  $: if (own !== null && own > last) own = last;
  function previous() {
    if (finished && page >= 2) own = page - 2;
  }

  // Staat hier en niet in BookPage, zodat omslaan de wachttijd niet wist.
  let reacted = false;
  let reactionTimer: ReturnType<typeof setTimeout> | undefined;
  function react(reaction: Reaction) {
    if (reacted) return;
    actions.react(reaction, page);
    reacted = true;
    reactionTimer = setTimeout(() => (reacted = false), REACTION_PAUSE_MS);
  }

  onDestroy(() => clearTimeout(reactionTimer));

  /** Lees een boekje terug, vanaf de eerste tekening met gok. */
  function openBook(book: number) {
    own = pages.findIndex((p) => p.book === book) + 1;
  }

  function onKeydown(e: KeyboardEvent) {
    if (document.querySelector("dialog[open]")) return;
    if (!current) return;
    if (e.key === "ArrowRight") next();
    else if (e.key === "ArrowLeft") previous();
  }

  // Op een telefoon krijgt een bladzijde het hele scherm (zie app.css); App.svelte
  // haalt de class weg zodra je de onthulling verlaat.
  $: document.body.classList.toggle("reading", current !== undefined);
</script>

<svelte:window on:keydown={onKeydown} />

<StartNotice />
<Reactions drawing={drawingOf(page)} {drawingOf} />

{#if current}
  <div class="card play book">
    <nav class="books" aria-label="Boekjes">
      {#each chains as chain, i}
        <button
          class:active={i === current.book}
          class:read={i < current.book}
          disabled={!finished}
          aria-label="Boekje van {chain.owner}"
          aria-current={i === current.book}
          title="Boekje van {chain.owner}"
          on:click={() => openBook(i)}
        >
          <img src={avatarUrl(chain.avatar)} alt="" />
        </button>
      {/each}
    </nav>

    <BookPage
      chain={chains[current.book]}
      step={current.step}
      tint={current.book % 4}
      canReact={!reacted}
      on:react={(e) => react(e.detail)}
    />

    <div class="turn">
      {#if finished}
        <button class="secondary" disabled={page < 2} on:click={previous}>Vorige</button>
        <button class="next" on:click={next}>
          {#if page + 1 === last}
            Naar de punten
          {:else if pages[page + 1].book !== current.book}
            Volgend boekje
          {:else}
            Volgende tekening
          {/if}
        </button>
      {:else if turning}
        <button class="secondary" on:click={() => actions.pause(!paused)}>
          {paused ? "Verder" : "Pauze"}
        </button>
        <!-- Het gaat vanzelf; de gok eerder tonen kan, maar is niet de grote knop. -->
        <button class="next" class:secondary={!isGuess(page)} on:click={next}>
          {#if !isGuess(page)}
            Gok nu al tonen
          {:else if page + 1 === last}
            Naar de punten
          {:else if pages[page + 1].book !== current.book}
            Volgend boekje
          {:else}
            Volgende tekening
          {/if}
        </button>
      {:else}
        <p class="led">{paused ? `${turner?.name ?? "De leider"} heeft op pauze gezet` : "Jullie kijken samen"}</p>
      {/if}
    </div>

    <div class="pace" class:sharing={finished}>
      {#if finished}
        <ShareBook chain={chains[current.book]} />
        <button class="link" on:click={() => (own = last)}>Naar de punten</button>
      {:else if paused}
        <span>Op pauze</span>
      {:else}
        <span>{isGuess(page) ? "Zo gaat het verder" : "Zo komt de gok"}</span>
        {#key page}
          <div class="wait" aria-hidden="true"><i style="animation-duration: {reveal?.nextInMs ?? 0}ms"></i></div>
        {/key}
      {/if}
    </div>
  </div>
{:else}
  <div class="card">
    <Scoreboard scores={$game.reveal?.scores ?? []} />
    <div class="end">
      <button on:click={actions.backToLobby}>Terug naar de lobby</button>
      <button class="secondary" on:click={() => openBook(0)}>Boekjes teruglezen of delen</button>
    </div>
    <p class="linger">De anderen blijven rustig kijken tot ze zelf teruggaan.</p>
  </div>
{/if}

<style>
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
  .led {
    flex: 1;
    align-self: center;
    min-width: 0;
    margin: 0;
    font-weight: 700;
    text-align: center;
    overflow-wrap: anywhere;
  }
  /* Even hoog voor wie knoppen heeft en wie niet. */
  .turn { min-height: 46px; }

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
    margin: 18px 0 0;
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

  /* Computer: ruimte voor het verloop naast de bladzijde. */
  @media (min-width: 900px) {
    .book { max-width: 820px; }
  }

  /* Telefoon: precies één scherm, met de knoppen altijd op dezelfde plek. */
  @media (max-width: 600px) {
    .book {
      display: flex;
      flex-direction: column;
      height: calc(100dvh - 16px - var(--logo, 0px));
    }
    .books button { flex-basis: 36px; }
    .pace { flex-direction: column; gap: 4px; min-height: 42px; margin: 14px 0 4px; }
    /* Even hoog als de twee regels hierboven, zodat de tekening niet verspringt. */
    .pace.sharing { flex-flow: row wrap; gap: 4px 10px; }
  }
  @media (max-width: 600px) and (min-height: 760px) {
    .pace { gap: 8px; min-height: 46px; margin: 20px 0 10px; }
  }
</style>
