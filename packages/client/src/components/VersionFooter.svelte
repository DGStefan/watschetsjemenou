<script lang="ts">
  import Changelog from "./Changelog.svelte";

  let changelog: Changelog;

  // Toont "v0.3.0 · a1b2c3d", of alleen "v0.3.0" als er geen commit-hash is.
  const label = __GIT_SHA__
    ? `v${__APP_VERSION__} · ${__GIT_SHA__}`
    : `v${__APP_VERSION__}`;
</script>

<footer>
  <button class="version" title="Bekijk wat er nieuw is" on:click={() => changelog.open()}>
    {label} · <span class="link">Wat is er nieuw?</span>
  </button>
</footer>

<Changelog bind:this={changelog} />

<style>
  footer {
    margin-top: auto;
    padding-top: 16px;
  }
  .version {
    margin: 0;
    padding: 8px 12px;
    background: none;
    border: none;
    box-shadow: none;
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--muted);
    opacity: 0.7;
    letter-spacing: 0.02em;
  }
  .version:hover { opacity: 1; }
  .version:active:not(:disabled) { transform: none; box-shadow: none; }
  .link { text-decoration: underline; }
</style>
