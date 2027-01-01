<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import type { MatchResult, PointReason, Reaction, RevealChain } from "@krabbelketen/shared";
  import { avatarUrl } from "../avatars";
  import Icon from "./Icon.svelte";

  export let chain: RevealChain;
  export let step: number; // de stap in chain.entries: een tekening of een gok
  export let tint: number;
  export let wait: number; // zo lang duurt het (ms) tot de gok verschijnt
  export let canReact: boolean; // even niet, vlak na een reactie

  const dispatch = createEventDispatcher<{ react: Reaction }>();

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

  // Bij een gok blijft de tekening waar hij over gaat gewoon staan.
  $: guess = chain.entries[step].type === "guess" ? chain.entries[step] : null;
  $: drawnAt = guess ? step - 1 : step;
  $: drawing = chain.entries[drawnAt];
  $: task = chain.entries[drawnAt - 1];
  $: soFar = chain.entries.slice(0, step + 1);
</script>

<div class="page c{tint}">
  <div class="main">
    <div class="head">
      <h2>Boekje van {chain.owner}</h2>
      <span class="count">Tekening {(drawnAt + 1) / 2} van {(chain.entries.length - 1) / 2}</span>
    </div>

    <p class="task">
      {drawnAt === 1 ? "Startwoord" : `${drawing.by} moest tekenen`}:
      <strong>{task.value || "niets ingevuld"}</strong>
    </p>

    <div class="sheet">
      {#key drawing}
        {#if drawing.value}
          <img class="drawing" src={drawing.value} alt="Tekening van {drawing.by}" />
        {:else}
          <div class="drawing no-drawing">Geen tekening ingestuurd</div>
        {/if}
      {/key}
    </div>

    <div class="below">
      <p class="by">
        <img src={avatarUrl(drawing.avatar ?? "")} alt="" />
        <span>Getekend door {drawing.by}</span>
      </p>
      <div class="reactions" role="group" aria-label="Reageer op de tekening">
        {#each REACTIONS as [reaction, label]}
          <button
            aria-label={label}
            title={label}
            disabled={!canReact}
            on:click={() => dispatch("react", reaction)}
          >
            <Icon name={reaction} />
          </button>
        {/each}
      </div>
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
            <span class="match {guess.match}"
              ><Icon name={guess.match} /> {MATCHES[guess.match]}</span
            >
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
      {:else}
        <p class="tease">Wat zou {chain.entries[step + 1]?.by ?? "de volgende"} hierin zien?</p>
        <div class="wait"><i style="animation-duration: {wait}ms"></i></div>
      {/if}
    </div>
  </div>

  <!-- Alleen op een breed scherm: hoe het woord tot hier veranderde. -->
  <div class="trail"><ol aria-label="Verloop tot nu toe">
    {#each soFar as entry, i}
      <li class:now={i === step}>
        {#if entry.type === "drawing"}
          {#if entry.value}<img src={entry.value} alt="Tekening van {entry.by}" />{:else}geen
            tekening{/if}
        {:else}
          <strong>{entry.value || "niets ingevuld"}</strong>
        {/if}
      </li>
    {/each}
  </ol></div>
</div>

<style>
  .page { margin: 12px 0 16px; }
  .head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .head h2 { min-width: 0; margin: 0; overflow-wrap: anywhere; }
  .count { flex: none; font-size: 0.85rem; font-weight: 700; color: var(--muted); }

  .task {
    margin: 10px 0;
    padding: 6px 12px;
    text-align: center;
    color: #7a4b00;
    background: #ffd84d;
    border: 2.5px solid var(--ink);
    border-radius: 14px;
  }
  .task strong { font-size: 1.15rem; overflow-wrap: anywhere; }

  .drawing {
    display: flex;
    width: min(100%, max(280px, 100dvh - 520px));
    aspect-ratio: 1;
    margin-inline: auto;
    object-fit: contain;
    background: #fff;
    border: 2.5px solid var(--ink);
    border-radius: 16px;
    animation: slide 0.3s ease-out;
  }
  .by {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    margin: 0;
    font-size: 0.85rem;
    color: var(--muted);
  }
  .by img { flex: none; width: 22px; height: 22px; }
  .by span { overflow-wrap: anywhere; }
  .below {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin: 6px 0;
  }
  .reactions { display: flex; flex: none; gap: 2px; }
  .reactions button {
    margin: 0;
    padding: 5px 7px;
    font-size: 1.6rem;
    line-height: 1;
    color: var(--ink);
    background: none;
    border: none;
    border-radius: 12px;
    box-shadow: none;
    transition: transform 0.12s ease, opacity 0.2s ease;
  }
  .reactions button:disabled { opacity: 0.35; filter: grayscale(1); }
  .reactions button:hover:not(:disabled) { transform: scale(1.12); }
  .reactions button:active:not(:disabled) { transform: scale(0.85); box-shadow: none; }

  /* Vaste hoogte, zodat de tekening niet verspringt als de gok verschijnt. */
  .answer { min-height: 104px; }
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
  .tease { margin: 0; padding-top: 14px; text-align: center; color: var(--muted); }

  .wait {
    width: 120px;
    height: 8px;
    margin: 12px auto 0;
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

  .trail { display: none; }

  .pop { animation: pop 0.3s ease-out backwards; }
  @keyframes pop { from { opacity: 0; transform: scale(0.85); } }
  @keyframes slide { from { opacity: 0; transform: translateX(24px); } }
  @media (prefers-reduced-motion: reduce) {
    .pop, .drawing { animation: none; }
  }

  @media (min-width: 900px) {
    .page { display: flex; gap: 20px; }
    .main { flex: 1; min-width: 0; }
    .trail {
      position: relative;
      display: block;
      flex: 0 0 170px;
      border-left: 2px dashed rgba(31, 45, 77, 0.18);
    }
    /* Scrollt zelf; bepaalt niet hoe hoog de bladzijde wordt. */
    .trail ol {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin: 0;
      padding: 0 4px 0 20px;
      overflow-y: auto;
      list-style: none;
    }
    .trail li { text-align: center; overflow-wrap: anywhere; color: var(--muted); }
    .trail li.now strong,
    .trail li.now { color: var(--purple); }
    .trail img {
      display: block;
      width: 84px;
      margin: 0 auto;
      background: #fff;
      border: 2px solid var(--ink);
      border-radius: 10px;
    }
  }

  @media (max-width: 600px) {
    .page { flex: 1; min-height: 0; margin: 6px 0 8px; }
    .main { display: flex; flex-direction: column; height: 100%; }
    .head h2 {
      overflow: hidden;
      font-size: 1.1rem;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .task { margin: 6px 0; padding: 3px 12px; }
    .sheet {
      flex: 0 1 calc(100vw - 16px);
      min-height: 120px;
      container-type: size;
    }
    .drawing {
      width: 100%;
      width: min(100cqw, 100cqh);
    }
    .below { margin: 3px 0; }
    .answer { flex: none; }
    .guess { padding: 5px 10px; }
  }

  /* Hogere telefoon: de ruimte die over is, gaat naar lucht tussen de regels. */
  @media (max-width: 600px) and (min-height: 760px) {
    .page { margin: 12px 0 16px; }
    .task { margin: 10px 0; padding-block: 5px; }
    .below { margin: 8px 0 10px; }
    .awards { gap: 8px; margin-top: 12px; }
    .awards li { padding-block: 4px; }
    .answer { min-height: 126px; }
  }
</style>
