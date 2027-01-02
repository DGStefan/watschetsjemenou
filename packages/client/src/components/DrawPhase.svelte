<script lang="ts">
  import { game } from "../stores";
  import { actions, keyOf } from "../connection";
  import { loadDraft, saveDraft } from "../draft";
  import { categoryLabel } from "@krabbelketen/shared";
  import Icon from "./Icon.svelte";
  import Timer from "./Timer.svelte";
  import DrawingBoard from "./DrawingBoard.svelte";

  let board: DrawingBoard;
  // Na een refresh krijg je je eigen tekening terug: wat je al had ingestuurd,
  // of anders wat tussentijds op dit apparaat is bewaard.
  const phaseKey = keyOf($game.phase!);
  const submission = $game.phase!.submission;
  const restored = submission ?? loadDraft(phaseKey);
  let submitted = submission !== undefined;
  let timeUp = false; // na de tijd kun je je tekening niet meer terugpakken

  $: phase = $game.phase!;

  function submit() {
    if (submitted) return;
    submitted = true;
    actions.submit(board.getDataUrl());
  }

  function resume() {
    submitted = false;
    actions.unsubmit();
  }

  function onTimeUp() {
    timeUp = true;
    submit();
  }
</script>

<div class="card play draw">
  <div class="phase-head">
    <span class="tag">Fase {phase.index + 1}/{phase.total} · Tekenen</span>
    <Timer endsAt={phase.endsAt} on:timeup={onTimeUp} />
  </div>

  <div class="prompt-row">
    {#if phase.category}
      <span class="category-chip">{categoryLabel(phase.category)}</span>
    {/if}
    {#if phase.prompt.kind === "word"}
      <div class="prompt-word">{phase.prompt.text}</div>
    {/if}
  </div>

  <DrawingBoard
    bind:this={board}
    initial={restored}
    locked={submitted}
    on:change={() => saveDraft(phaseKey, board.getDataUrl())}
  />

  {#if submitted}
    <div class="done">
      <p class="status"><Icon name="done" /> Klaar! Even wachten op de anderen…</p>
      {#if !timeUp}
        <button class="secondary" on:click={resume}>Toch verder tekenen</button>
      {/if}
    </div>
  {:else}
    <button class="main-action" on:click={submit}>Klaar met tekenen</button>
  {/if}
</div>

<style>
  /* Neemt de plek van de knop "Klaar met tekenen" in. */
  .done {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 50px;
    margin-top: 16px;
  }
  .done .status { margin: 0; }
  .done button { flex: none; }

  /* Weinig ruimte: woord en categorie naast elkaar op één regel. */
  @media (max-width: 600px), (max-height: 900px) {
    .prompt-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 8px 0 10px;
    }
    .prompt-word {
      flex: 1 1 auto;
      min-width: min-content; /* alleen afbreken tussen woorden */
      margin: 0;
      padding: 5px 12px;
      font-size: 1.25rem;
      overflow-wrap: break-word;
    }
    .category-chip {
      order: 1;
      width: auto;
      min-width: min-content;
      margin: 0;
      text-align: center;
    }
  }

  /* Telefoon: nooit hoger dan één scherm; het tekenvlak (.sheet in DrawingBoard)
     krimpt mee als er minder hoogte is. Het logo telt niet mee: liever dat even
     wegscrollen dan kleiner tekenen. */
  @media (max-width: 600px) {
    .draw {
      display: flex;
      flex-direction: column;
      max-height: calc(100dvh - 16px);
    }
    .prompt-row { margin: 0 0 8px; }
    .done { margin-top: 10px; }
  }
</style>
