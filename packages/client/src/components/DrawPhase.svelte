<script lang="ts">
  import { game } from "../stores";
  import { actions, keyOf } from "../connection";
  import { loadDraft, saveDraft } from "../draft";
  import { categoryLabel } from "../categories";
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

  <DrawingBoard
    bind:this={board}
    initial={restored}
    locked={submitted}
    on:change={() => saveDraft(phaseKey, board.getDataUrl())}
  />

  <button on:click={submit} disabled={submitted}>Klaar met tekenen</button>

  {#if submitted}
    <p class="status">✅ Klaar! Even wachten op de anderen…</p>
    {#if !timeUp}
      <button class="secondary" on:click={resume}>Toch verder tekenen</button>
    {/if}
  {/if}
</div>
