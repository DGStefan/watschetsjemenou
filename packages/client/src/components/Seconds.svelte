<script lang="ts">
  import { onDestroy } from "svelte";

  // Telt af tot een tijdstip op de klok van dit apparaat.
  export let until: number;

  let now = Date.now();
  const timer = setInterval(() => (now = Date.now()), 250);
  onDestroy(() => clearInterval(timer));

  $: left = Math.max(0, Math.ceil((until - now) / 1000));
</script>

<span class="seconds">{left} {left === 1 ? "seconde" : "seconden"}</span>

<style>
  .seconds { white-space: nowrap; font-variant-numeric: tabular-nums; }
</style>
