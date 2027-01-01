<script lang="ts">
  import { releases } from "../changelog";

  let dialog: HTMLDialogElement;

  export function open(): void {
    dialog.showModal();
  }
</script>

<!-- Klikken naast het venster sluit het; met het toetsenbord doet Escape dat al. -->
<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-noninteractive-element-interactions -->
<dialog
  bind:this={dialog}
  aria-labelledby="changelog-title"
  on:click={(e) => e.target === dialog && dialog.close()}
>
  <div class="panel">
    <header>
      <h2 id="changelog-title">Wat is er nieuw?</h2>
      <button class="secondary" on:click={() => dialog.close()}>Sluiten</button>
    </header>
    <!-- svelte-ignore a11y-no-noninteractive-tabindex -->
    <div class="content" tabindex="0" role="region" aria-labelledby="changelog-title">
      {#each releases as release}
        <section>
          <h3>{release.title}</h3>
          {#each release.groups as group}
            <h4>{group.title}</h4>
            <ul>
              {#each group.items as item}
                <li>{item}</li>
              {/each}
            </ul>
          {/each}
        </section>
      {/each}
    </div>
  </div>
</dialog>

<style>
  dialog {
    width: calc(100% - 32px);
    max-width: 560px;
    padding: 0;
    color: var(--ink);
    background: #fff;
    border: 3px solid var(--ink);
    border-radius: 22px;
    box-shadow: 6px 6px 0 var(--ink);
  }
  dialog::backdrop { background: rgba(31, 45, 77, 0.55); }
  .panel {
    display: flex;
    flex-direction: column;
    max-height: min(80vh, 640px);
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 18px 22px 14px;
    border-bottom: 2px dashed rgba(31, 45, 77, 0.18);
  }
  header h2 { margin: 0; }
  .content {
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 18px 22px 22px;
    outline: none;
  }
  .content:focus-visible { box-shadow: inset 0 0 0 3px rgba(108, 92, 231, 0.4); }
  section + section { margin-top: 26px; }
  h3 { font-size: 1.1rem; margin: 0; }
  h4 { font-size: 0.9rem; color: var(--purple); margin: 12px 0 4px; }
  ul { margin: 0; padding-left: 20px; }
  li { font-size: 0.92rem; line-height: 1.45; margin-bottom: 4px; }
</style>
