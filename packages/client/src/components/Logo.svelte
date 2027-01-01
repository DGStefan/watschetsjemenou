<script lang="ts">
  import { FULL_NAME, MASCOT, NAME } from "../brand";

  export let big = false;
  export let mascot = true;

  // Elke letter een tikje scheef; het patroon past op elk woord.
  const TILT = [-4, 3, -2, 4, -3, 2];
  const SHIFT = [0, -0.03, 0.02, 0.03, -0.02];
  const wobble = (i: number) =>
    `transform: translateY(${SHIFT[i % SHIFT.length]}em) rotate(${TILT[i % TILT.length]}deg)`;
</script>

<h1 class:big aria-label={FULL_NAME}>
  {#if mascot}<img src={MASCOT} alt="" />{/if}
  <span aria-hidden="true">{#each NAME[0] as letter, i}<i style={wobble(i)}>{letter}</i>{/each}</span>
  <span class="paper" aria-hidden="true">{#each NAME[1] as letter, i}<i style={wobble(i + 3)}>{letter}</i>{/each}</span>
</h1>

<style>
  h1 {
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: Fredoka, system-ui, sans-serif;
    font-size: min(2rem, 9vw);
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: 0;
    white-space: nowrap;
  }
  .big { font-size: min(3.3rem, 10.4vw); margin: 2px 0 8px; }
  img { height: 1.7em; margin-right: 0.14em; }
  .big img { height: 2em; }
  i { display: inline-block; font-style: normal; }
  .paper {
    margin-left: 0.1em;
    padding: 0 0.2em 0.04em;
    background: #ffd84d;
    border: max(2px, 0.06em) solid var(--ink);
    border-radius: 0.26em;
    box-shadow: 0.07em 0.07em 0 var(--ink);
    transform: rotate(-2deg);
  }
</style>
