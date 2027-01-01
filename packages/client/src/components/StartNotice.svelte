<script lang="ts">
  import { game } from "../stores";
  import { actions } from "../connection";
  import Seconds from "./Seconds.svelte";

  // De leider wil beginnen terwijl jij nog in de boekjes zit.
  $: waiting = $game.waiting;
  $: leader = waiting?.scores.find((s) => s.nr === waiting?.leader)?.name ?? "De leider";
  $: extended = waiting?.scores.find((s) => s.nr === $game.me)?.extended ?? false;
</script>

{#if waiting?.startAt}
  <div class="notice" role="status">
    <p>
      <strong>{leader}</strong> wil beginnen. Nog
      <strong aria-hidden="true"><Seconds until={waiting.startAt} /></strong>
    </p>
    <div class="buttons">
      <button on:click={actions.backToLobby}>Ik ben klaar</button>
      {#if !extended}
        <button class="secondary" on:click={actions.extendStart}>Nog even</button>
      {/if}
    </div>
  </div>
{/if}

<style>
  .notice {
    position: fixed;
    top: 8px;
    left: 50%;
    z-index: 5;
    box-sizing: border-box;
    width: min(440px, 100vw - 16px);
    padding: 10px 14px 12px;
    text-align: center;
    background: #ffd84d;
    border: 3px solid var(--ink);
    border-radius: 18px;
    box-shadow: 4px 4px 0 var(--ink);
    transform: translateX(-50%);
    animation: drop 0.35s ease-out;
  }
  p { margin: 0 0 8px; overflow-wrap: anywhere; }
  .buttons { display: flex; justify-content: center; gap: 10px; }
  button { margin: 0; padding: 8px 16px; font-size: 0.95rem; }
  @keyframes drop { from { transform: translate(-50%, -120%); } }
  @media (prefers-reduced-motion: reduce) { .notice { animation: none; } }
</style>
