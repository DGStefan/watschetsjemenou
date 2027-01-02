<script lang="ts">
  import { categoryLabel, type CategoryOption, type Difficulty } from "@krabbelketen/shared";
  import { actions } from "../connection";
  import CategoryIcon from "./CategoryIcon.svelte";

  // Welke woorden er meedoen. De leider kiest; de anderen kijken mee.
  export let difficulty: Difficulty;
  export let categories: CategoryOption[];
  export let leading: boolean;

  const LEVELS: [Difficulty, string, string][] = [
    ["eenvoudig", "Eenvoudig", "Gewone woorden, goed te tekenen."],
    ["geavanceerd", "Geavanceerd", "Lastig, dus meer kans op misverstanden!"],
  ];

  let dialog: HTMLDialogElement;
  export function open(): void {
    draft = null;
    dialog.showModal();
  }

  // Wat de leider net aantikte. Gaat voor op wat de server terugstuurt, zodat snel
  // achter elkaar tikken goed gaat.
  let draft: Set<string> | null = null;
  $: difficulty, leading, (draft = null);
  $: on = draft ?? new Set(categories.filter((c) => c.on).map((c) => c.key));
  $: words = categories.reduce((sum, c) => sum + (on.has(c.key) ? c.words : 0), 0);

  function choose(keys: string[]) {
    draft = on = new Set(keys);
    actions.setCategories(keys); // niets gekozen = alles, tot je iets kiest
  }
  const toggle = (key: string) =>
    choose(on.has(key) ? [...on].filter((k) => k !== key) : [...on, key]);
</script>

<!-- Klikken naast het venster sluit het; met het toetsenbord doet Escape dat al. -->
<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-noninteractive-element-interactions -->
<dialog
  bind:this={dialog}
  aria-labelledby="words-title"
  on:click={(e) => e.target === dialog && dialog.close()}
>
  <div class="panel">
    <header>
      <h2 id="words-title">Woorden</h2>
      <button class="secondary" on:click={() => dialog.close()}>{leading ? "Klaar" : "Sluiten"}</button>
    </header>

    <div class="content">
      <div class="levels" role="group" aria-label="Niveau">
        {#each LEVELS as [level, label]}
          <button
            class:active={difficulty === level}
            aria-pressed={difficulty === level}
            disabled={!leading}
            on:click={() => difficulty !== level && actions.setDifficulty(level)}
          >
            {label}
          </button>
        {/each}
      </div>
      <p class="hint">{LEVELS.find(([level]) => level === difficulty)?.[2]}</p>

      <div class="bar">
        <h3>Categorieën</h3>
        {#if leading}
          <button
            class="all"
            on:click={() => choose(on.size === categories.length ? [] : categories.map((c) => c.key))}
          >
            {on.size === categories.length ? "Alles uit" : "Alles aan"}
          </button>
        {/if}
      </div>

      <div class="grid" role="group" aria-label="Categorieën">
        {#each categories as { key } (key)}
          <button
            class="tile"
            class:on={on.has(key)}
            aria-pressed={on.has(key)}
            disabled={!leading}
            on:click={() => toggle(key)}
          >
            <span class="pic"><CategoryIcon category={key} /></span>
            {categoryLabel(key)}
            {#if on.has(key)}
              <span class="check">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.5 3.5L13 4.5" /></svg>
              </span>
            {/if}
          </button>
        {/each}
      </div>
    </div>

    <footer aria-live="polite">
      {#if on.size === 0}
        Niets aan? Dan doet alles mee.
      {:else if !leading}
        De leider kiest · {words} woorden
      {:else}
        {on.size} van {categories.length} · {words} woorden
      {/if}
    </footer>
  </div>
</dialog>

<style>
  dialog {
    width: calc(100% - 24px);
    max-width: 640px;
    padding: 0;
    color: var(--ink);
    background: #fff;
    border: 3px solid var(--ink);
    border-radius: 22px;
    box-shadow: 6px 6px 0 var(--ink);
  }
  dialog::backdrop { background: rgba(31, 45, 77, 0.55); }
  .panel { display: flex; flex-direction: column; max-height: min(88dvh, 720px); }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 20px 12px;
    background: #bfe1ff;
    border-bottom: 3px solid var(--ink);
  }
  h2, h3 { margin: 0; font-family: Fredoka, system-ui, sans-serif; font-weight: 600; }
  h2 { font-size: 1.5rem; }
  .content { padding: 16px 16px 20px; overflow-y: auto; overscroll-behavior: contain; }

  .levels { display: flex; padding: 3px; background: #eef2fa; border: 2.5px solid var(--ink); border-radius: 14px; }
  .levels button {
    flex: 1;
    margin: 0;
    padding: 9px 6px;
    font-size: 0.95rem;
    color: var(--ink);
    background: none;
    border: none;
    border-radius: 9px;
    box-shadow: none;
  }
  .levels button:active:not(:disabled) { transform: none; box-shadow: none; }
  .levels .active { color: #fff; background: var(--purple); }
  .levels button:disabled { opacity: 1; }
  .levels button:disabled:not(.active) { opacity: 0.45; }
  .hint { margin: 8px 0 18px; font-size: 0.9rem; text-align: center; color: var(--muted); }

  .bar { display: flex; align-items: center; justify-content: space-between; min-height: 36px; margin-bottom: 14px; }
  h3 {
    padding: 1px 12px 2px;
    font-size: 1.1rem;
    background: #ffd84d;
    border: 2.5px solid var(--ink);
    border-radius: 10px;
    box-shadow: 2px 2px 0 var(--ink);
    transform: rotate(-2deg);
  }
  .all {
    margin: 0;
    padding: 8px 4px;
    font-size: 0.9rem;
    color: #4b3fb0;
    text-decoration: underline;
    text-underline-offset: 3px;
    background: none;
    border: none;
    box-shadow: none;
  }
  .all:active:not(:disabled) { transform: none; box-shadow: none; }

  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px 10px; }
  .tile {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 7px;
    min-width: 0;
    margin: 0;
    padding: 12px 5px 9px;
    font-size: 0.78rem;
    line-height: 1.2;
    color: var(--muted);
    background: #f3f5fa;
    border: 2.5px dashed #b9c4da;
    border-radius: 16px;
    box-shadow: none;
    transition: transform 0.12s ease;
  }
  .tile.on { color: var(--ink); background: #ece8fd; border: 2.5px solid var(--ink); }
  .tile:active:not(:disabled) { transform: scale(0.94); box-shadow: none; }
  .tile:disabled { opacity: 1; cursor: default; }
  .pic { font-size: 2.1rem; color: var(--ink); }
  .tile:not(.on) .pic { opacity: 0.35; filter: grayscale(1); }
  @media (hover: hover) {
    .tile:hover:not(:disabled) { transform: translateY(-2px) rotate(-1deg); }
  }
  .check {
    position: absolute;
    top: -8px;
    right: -6px;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    color: #fff;
    background: var(--purple);
    border: 2.5px solid var(--ink);
    border-radius: 50%;
  }
  .check svg { width: 11px; }

  footer {
    padding: 10px 16px;
    font-size: 0.9rem;
    font-weight: 700;
    text-align: center;
    background: #eef6ff;
    border-top: 3px solid var(--ink);
  }

  @media (min-width: 560px) {
    .content { padding: 20px 24px 24px; }
    .grid { grid-template-columns: repeat(5, 1fr); }
  }
  @media (max-width: 340px) {
    .content { padding-inline: 12px; }
    .grid { gap: 12px 8px; }
    .tile { font-size: 0.72rem; }
  }
  @media (prefers-reduced-motion: reduce) {
    .tile { transition: none; }
  }
</style>
