<script lang="ts">
  import { createEventDispatcher, onMount, tick } from "svelte";
  import type {
    MatchResult,
    PointReason,
    Reaction,
    ReactionPayload,
    RevealChain,
  } from "@krabbelketen/shared";
  import { avatarUrl } from "../avatars";
  import Icon from "./Icon.svelte";

  // Eén boekje als strook: elke tekening met de gok eronder, de nieuwste onderaan.
  export let chain: RevealChain;
  export let steps: number; // zoveel stappen (tekeningen en gokken) zijn er te zien
  export let firstPage: number; // de bladzijde van de eerste tekening
  export let tint: number;
  export let following: boolean; // schuif mee met wat er onderaan bijkomt
  export let reactions: ReactionPayload[];
  export let me: number | undefined;
  export let cooling: number[]; // tekeningen waar je net op reageerde

  const dispatch = createEventDispatcher<{
    react: { reaction: Reaction; page: number };
    leave: void; // je scrolt zelf terug
    arrive: void; // je bent weer onderaan
  }>();

  const REACTIONS: [Reaction, string][] = [
    ["wow", "Wow, super gedaan!"],
    ["sick", "Echt lelijk"],
    ["puzzled", "Wat is dit nou weer?"],
  ];
  const MATCHES: Record<MatchResult, string> = {
    exact: "goed",
    close: "bijna goed",
    wrong: "mis",
  };
  const REASONS: Record<PointReason, string> = {
    guessed: "goed geraden",
    drawn: "goed getekend",
    survived: "startwoord klopt nog",
  };

  // Tekening en gok horen bij elkaar; `guess` is null zolang die nog moet komen.
  $: panels = Array.from({ length: Math.ceil(steps / 2) }, (_, i) => ({
    page: firstPage + i * 2,
    word: chain.entries[i * 2].value, // het startwoord of de vorige gok
    drawing: chain.entries[i * 2 + 1],
    guess: steps >= i * 2 + 2 ? chain.entries[i * 2 + 2] : null,
  }));
  const given = (all: ReactionPayload[], page: number, reaction: Reaction) =>
    all.filter((r) => r.page === page && r.reaction === reaction);

  let strip: HTMLElement;
  let lastTop = 0;

  async function toEnd(behavior: ScrollBehavior) {
    await tick();
    strip?.scrollTo({ top: strip.scrollHeight, behavior });
  }
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  $: if (strip && following) steps, toEnd(calm ? "auto" : "smooth");

  onMount(() => {
    if (following) toEnd("auto");
    // Verandert de hoogte, houd dan het nieuwste in beeld.
    const resize = new ResizeObserver(() => following && toEnd("auto"));
    resize.observe(strip);
    return () => resize.disconnect();
  });

  function onScroll() {
    const top = strip.scrollTop;
    if (strip.scrollHeight - strip.clientHeight - top < 40) dispatch("arrive");
    else if (top < lastTop - 2) dispatch("leave"); // vanzelf gaat het alleen omlaag
    lastTop = top;
  }

  /** Staat deze tekening (grotendeels) in beeld? */
  export function shows(page: number): boolean {
    const sheet = strip?.querySelector(`[data-page="${page}"]`)?.getBoundingClientRect();
    if (!sheet) return false;
    const view = strip.getBoundingClientRect();
    const seen = Math.min(sheet.bottom, view.bottom) - Math.max(sheet.top, view.top);
    return seen > sheet.height / 2;
  }
</script>

<!-- svelte-ignore a11y-no-noninteractive-tabindex (zo scrolt het ook met de pijltjes) -->
<div class="strip c{tint}" bind:this={strip} on:scroll={onScroll} role="region" aria-label="Boekje van {chain.owner}" tabindex="0">
  <h2>Boekje van {chain.owner}</h2>
  <p class="task">Startwoord: <strong>{chain.entries[0].value || "niets ingevuld"}</strong></p>

  {#each panels as { page, word, drawing, guess } (page)}
    <section class="panel">
      <p class="by">
        <img src={avatarUrl(drawing.avatar ?? "")} alt="" />
        <span>{drawing.by} tekende <strong>{word || "niets ingevuld"}</strong></span>
      </p>
      {#if drawing.value}
        <img class="drawing" data-page={page} src={drawing.value} alt="Tekening van {drawing.by}" />
      {:else}
        <div class="drawing no-drawing" data-page={page}>Geen tekening ingestuurd</div>
      {/if}

      <div class="reactions" role="group" aria-label="Reageer op de tekening van {drawing.by}">
        {#each REACTIONS as [reaction, label]}
          {@const from = given(reactions, page, reaction)}
          {@const names = from.map((r) => r.name).join(", ")}
          <button
            class:mine={from.some((r) => r.nr === me)}
            aria-label={names ? `${label} Van ${names}` : label}
            title={names ? `${label} (${names})` : label}
            disabled={cooling.includes(page)}
            on:click={() => dispatch("react", { reaction, page })}
          >
            <Icon name={reaction} />
            {#if from.length}
              <span class="from">
                {#each from as r (r.nr)}<img src={avatarUrl(r.avatar)} alt="" />{/each}
              </span>
            {/if}
          </button>
        {/each}
      </div>

      <div class="answer" aria-live="polite">
        {#if guess}
          <div class="guess pop">
            <img src={avatarUrl(guess.avatar ?? "")} alt="" />
            <span class="text">
              <span class="who">{guess.by} {guess.value ? "raadde" : "vulde niets in"}</span>
              {#if guess.value}<strong>{guess.value}</strong>{/if}
            </span>
            {#if guess.match}
              <span class="match {guess.match}"><Icon name={guess.match} /> {MATCHES[guess.match]}</span>
            {/if}
          </div>
          {#if guess.awards?.length}
            <ul class="awards">
              {#each guess.awards as award, i}
                <li class="pop" style="animation-delay: {250 + i * 150}ms">
                  <b>+{award.points}</b>
                  {award.name}, {REASONS[award.reason]}
                </li>
              {/each}
            </ul>
          {/if}
        {/if}
      </div>
    </section>
  {/each}
</div>

<style>
  .strip {
    flex: 1;
    min-height: 0;
    padding: 4px 6px 0 2px;
    overflow: hidden auto;
    overscroll-behavior: contain;
    container-type: size;
    outline-offset: 2px;
  }
  h2 { margin: 0 0 8px; text-align: center; overflow-wrap: anywhere; }
  .task {
    margin: 0 0 14px;
    padding: 6px 12px;
    text-align: center;
    color: #7a4b00;
    background: #ffd84d;
    border: 2.5px solid var(--ink);
    border-radius: 14px;
  }
  .task strong { font-size: 1.15rem; overflow-wrap: anywhere; }

  /* Een tekening met alles wat erbij hoort past samen in beeld. */
  .panel {
    width: min(100%, max(170px, 100cqh - 204px));
    margin: 0 auto;
    padding-bottom: 10px;
  }
  .by {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0 0 4px;
    font-size: 0.85rem;
    color: var(--muted);
  }
  .by img { flex: none; width: 22px; height: 22px; }
  .by span { min-width: 0; overflow-wrap: anywhere; }
  .by strong {
    padding: 1px 8px;
    font-size: 1rem;
    color: #7a4b00;
    background: #ffd84d;
    border-radius: 8px;
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
  }
  .drawing {
    display: flex;
    box-sizing: border-box;
    width: 100%;
    aspect-ratio: 1;
    object-fit: contain;
    background: #fff;
    border: 2.5px solid var(--ink);
    border-radius: 16px;
  }

  /* Wie iets gaf, staat in de knop zelf. */
  .reactions { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 6px 0; }
  .reactions button {
    display: flex;
    align-items: center;
    gap: 4px;
    margin: 0;
    padding: 3px 9px;
    font-size: 1.5rem;
    line-height: 1;
    color: var(--ink);
    background: #fff;
    border: 2px solid #b9c4da;
    border-radius: 99px;
    box-shadow: none;
  }
  .reactions button:active:not(:disabled) { transform: scale(0.9); box-shadow: none; }
  .reactions button.mine { background: #ece8fd; border-color: var(--purple); }
  .from { display: flex; padding-left: 7px; }
  .from img { width: 22px; height: 22px; margin-left: -7px; animation: pop 0.3s ease-out; }

  /* Vaste hoogte, zodat er weinig verschuift als de gok verschijnt. */
  .answer { min-height: 110px; }
  .guess {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
    border: 2.5px solid var(--ink);
    border-radius: 14px;
  }
  .guess > img { flex: none; width: 36px; height: 36px; }
  .c0 .guess { background: #ffeef4; }
  .c1 .guess { background: #e9f9f1; }
  .c2 .guess { background: #efeafe; }
  .c3 .guess { background: #fff1e2; }
  .text { flex: 1; min-width: 0; overflow-wrap: anywhere; line-height: 1.2; }
  .text strong { display: block; font-size: 1.15rem; }
  .who { font-size: 0.8rem; color: var(--muted); }
  .match {
    flex: none;
    padding: 3px 9px;
    font-size: 0.8rem;
    font-weight: 800;
    border: 2px solid var(--ink);
    border-radius: 10px;
  }
  .exact { background: #c0dd97; color: #27500a; }
  .close { background: #fac775; color: #633806; }
  .wrong { background: #f7c1c1; color: #791f1f; }

  .awards {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 6px;
    margin: 6px 0 0;
    padding: 0;
    list-style: none;
  }
  .awards li {
    padding: 2px 9px;
    font-size: 0.78rem;
    font-weight: 600;
    background: #e6f7ec;
    border-radius: 9px;
  }
  .awards b { color: #14713f; }

  .pop { animation: pop 0.3s ease-out backwards; }
  @keyframes pop { from { opacity: 0; transform: scale(0.85); } }
  @media (prefers-reduced-motion: reduce) {
    .pop, .from img { animation: none; }
  }
</style>
