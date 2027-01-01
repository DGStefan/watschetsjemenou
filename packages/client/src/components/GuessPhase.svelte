<script lang="ts">
  import { game } from "../stores";
  import { actions } from "../connection";
  import Icon from "./Icon.svelte";
  import Timer from "./Timer.svelte";

  // Na een refresh: was je al klaar, dan krijg je je eigen antwoord terug.
  const restored = $game.phase!.submission;
  let guess = restored ?? "";
  let submitted = restored !== undefined;
  let timeUp = false; // na de tijd kun je je antwoord niet meer aanpassen

  $: phase = $game.phase!;

  function submit() {
    if (submitted) return;
    submitted = true;
    actions.submit(guess.trim());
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

<div class="card play">
  <div class="phase-head">
    <span class="tag">Fase {phase.index + 1}/{phase.total} · Raden</span>
    <Timer endsAt={phase.endsAt} on:timeup={onTimeUp} />
  </div>

  {#if phase.prompt.kind === "image"}
    {#if phase.prompt.dataUrl}
      <img class="prompt-img" src={phase.prompt.dataUrl} alt="tekening van je voorganger" />
    {:else}
      <div class="prompt-img no-drawing">Je voorganger stuurde geen tekening in. Doe een gok!</div>
    {/if}
  {/if}

  <input
    type="text"
    bind:value={guess}
    readonly={submitted}
    maxlength="40"
    placeholder="Wat zie je hier? Typ je antwoord…"
    on:keydown={(e) => e.key === "Enter" && submit()}
  />

  <button class="main-action" on:click={submit} disabled={submitted}>Antwoord versturen</button>

  {#if submitted}
    <p class="status"><Icon name="done" /> Verstuurd! Even wachten op de anderen…</p>
    {#if !timeUp}
      <button class="secondary" on:click={resume}>Antwoord aanpassen</button>
    {/if}
  {/if}
</div>
