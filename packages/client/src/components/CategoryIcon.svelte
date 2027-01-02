<script lang="ts">
  import { categoryIcons } from "../categoryIcons";

  // Schaalt mee met de tekst, net als Icon.svelte.
  export let category: string;
</script>

<svg viewBox="0 0 24 24" aria-hidden="true">{@html categoryIcons[category] ?? ""}</svg>

<style>
  svg {
    display: block;
    flex: none;
    width: 1em;
    height: 1em;
    overflow: visible;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
