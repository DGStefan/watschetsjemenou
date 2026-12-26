<script lang="ts">
  import { install, installMode } from "../install";
</script>

{#if $installMode === "button"}
  <button class="secondary" on:click={install}>📲 Installeer als app</button>
{:else if $installMode === "ios"}
  <p class="status hint">
    📲 Als app op je beginscherm? Tik op <strong>Deel</strong> en kies
    <strong>Zet op beginscherm</strong>.
  </p>
{/if}

<style>
  .hint { text-align: center; max-width: 360px; }
</style>
