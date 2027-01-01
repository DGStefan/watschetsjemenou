<script lang="ts">
  import { game } from "../stores";
  import { actions } from "../connection";
  import { categoryLabel } from "../categories";
  import Timer from "./Timer.svelte";
  import DrawingBoard from "./DrawingBoard.svelte";

  let board: DrawingBoard;
  // Na een refresh: was je al klaar, dan krijg je je eigen tekening terug.
  const restored = $game.phase!.submission;
  let submitted = restored !== undefined;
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

<div class="card">
  <div class="phase-head">
    <span class="tag">Fase {phase.index + 1}/{phase.total} · Tekenen</span>
    <Timer endsAt={phase.endsAt} on:timeup={onTimeUp} />
  </div>

  {#if phase.category}
    <span class="category-chip">{categoryLabel(phase.category)}</span>
  {/if}

  {#if phase.prompt.kind === "word"}
    <div class="prompt-word">{phase.prompt.text}</div>
  {/if}

  <DrawingBoard bind:this={board} initial={restored} locked={submitted} />

  <button on:click={submit} disabled={submitted}>Klaar met tekenen</button>

  {#if submitted}
    <p class="status">✅ Klaar! Even wachten op de anderen…</p>
    {#if !timeUp}
      <button class="secondary" on:click={resume}>Toch verder tekenen</button>
    {/if}
  {/if}
</div>
