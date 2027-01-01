<script lang="ts">
  import { onDestroy } from "svelte";
  import type { Reaction } from "@krabbelketen/shared";
  import { game } from "../stores";
  import { actions } from "../connection";
  import { avatarUrl } from "../avatars";
  import Reactions from "./Reactions.svelte";
  import BookPage from "./BookPage.svelte";
  import ShareBook from "./ShareBook.svelte";
  import Scoreboard from "./Scoreboard.svelte";

  // Zo kort na het omslaan telt een tik niet: waarschijnlijk was iemand anders
  // je net voor en had je de nieuwe bladzijde nog niet gezien.
  const SETTLE_MS = 400;
  // Even naar de tekening kijken; daarna verschijnt de gok vanzelf.
  const GUESS_AFTER_MS = 1500;
  // De server laat één reactie per 3 seconden door (zie Room.ts). Iets langer
  // wachten, zodat een tik door wisselende vertraging nooit stilletjes wegvalt.
  const REACTION_PAUSE_MS = 3200;

  $: chains = $game.reveal?.chains ?? [];
  $: groupPage = $game.reveal?.page ?? 0;
  // Elke bladzijde is een stap (tekening of gok) in een boekje; daarna volgt het
  // scorebord. Zie RevealPayload.page.
  $: pages = chains.flatMap((chain, book) =>
    chain.entries.slice(1).map((_, i) => ({ book, step: i + 1 })),
  );
  $: last = pages.length;

  // De groep bladert samen. Spring je vooruit naar de punten, of is de groep al
  // klaar, dan blader je in je eigen tempo (null = met de groep mee).
  let own: number | null = null;
  $: finished = groupPage === last;
  $: page = own ?? groupPage;
  $: current = pages[page];

  let turnedAt = 0;
  $: page, (turnedAt = Date.now());

  function turn(to: number) {
    if (to < 0 || to > last || Date.now() - turnedAt < SETTLE_MS) return;
    if (own !== null || finished) own = to;
    else actions.turnPage(page, to);
  }

  // Samen bladerend pas delen als het boekje uit is; bij het teruglezen altijd.
  $: bookDone = current !== undefined && current.step === chains[current.book].entries.length - 1;
  $: canShare = bookDone || own !== null || finished;

  const isGuess = (p: number) => {
    const at = pages[p];
    return at !== undefined && chains[at.book].entries[at.step].type === "guess";
  };

  // Tekening en gok zijn twee bladzijden, maar reageren doe je op de tekening.
  const drawingOf = (p: number) => (isGuess(p) ? p - 1 : p);

  // De gok hoort bij de tekening, dus terug is meteen naar de vorige tekening.
  $: previous = isGuess(page) ? page - 2 : page - 1;

  let timer: ReturnType<typeof setTimeout> | undefined;
  $: {
    clearTimeout(timer);
    if (current && !isGuess(page)) timer = setTimeout(() => turn(page + 1), GUESS_AFTER_MS);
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

  onDestroy(() => {
    clearTimeout(timer);
    clearTimeout(reactionTimer);
  });

  function openBook(book: number) {
    own = pages.findIndex((p) => p.book === book);
  }

  function onKeydown(e: KeyboardEvent) {
    if (document.querySelector("dialog[open]")) return;
    if (e.key === "ArrowRight") turn(page + 1);
    else if (e.key === "ArrowLeft") turn(previous);
  }

  // Op een telefoon krijgt een bladzijde het hele scherm (zie app.css); App.svelte
  // haalt de class weg zodra je de onthulling verlaat.
  $: document.body.classList.toggle("reading", current !== undefined);
</script>

<svelte:window on:keydown={onKeydown} />

<Reactions drawing={drawingOf(page)} {drawingOf} />

{#if current}
  <div class="card play book">
    <nav class="books" aria-label="Boekjes">
      {#each chains as chain, i}
        <button
          class:active={i === current.book}
          class:read={i < current.book}
          disabled={own === null && !finished}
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
      wait={GUESS_AFTER_MS}
      canReact={!reacted}
      on:react={(e) => react(e.detail)}
    />

    <div class="turn">
      <button class="secondary" disabled={previous < 0} on:click={() => turn(previous)}>
        Vorige
      </button>
      <button class="next" on:click={() => turn(page + 1)}>
        {#if !isGuess(page)}
          Laat de gok zien
        {:else if page + 1 === last}
          Naar de punten
        {:else if pages[page + 1].book !== current.book}
          Volgend boekje
        {:else}
          Volgende tekening
        {/if}
      </button>
    </div>

    <div class="pace" class:sharing={canShare}>
      {#if canShare}<ShareBook chain={chains[current.book]} />{/if}
      {#if own === null && !finished}
        {#if !canShare}<span>Tikt iemand, dan bladert iedereen mee.</span>{/if}
        <button class="link" on:click={() => (own = last)}>Ik wil alleen de punten zien</button>
      {:else}
        {#if finished}
          <button class="link" on:click={() => (own = last)}>Naar de punten</button>
        {:else}
          <button class="link" on:click={() => (own = null)}>Kijk weer mee</button>
        {/if}
      {/if}
    </div>
  </div>
{:else}
  <div class="card">
    <Scoreboard scores={$game.reveal?.scores ?? []} />
    <div class="end">
      <button on:click={actions.backToLobby}>Terug naar de lobby</button>
      {#if finished}
        <button class="secondary" on:click={() => (own = 0)}>Boekjes teruglezen</button>
      {:else}
        <button class="secondary" on:click={() => (own = null)}>Kijk weer mee</button>
      {/if}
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
