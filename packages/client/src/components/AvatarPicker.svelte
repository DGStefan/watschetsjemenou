<script lang="ts">
  import { AVATAR_SETS, avatarUrl } from "../avatars";

  export let avatar: string;

  let dialog: HTMLDialogElement;

  export function open(): void {
    dialog.showModal();
  }

  function pick(id: string) {
    avatar = id;
    dialog.close();
  }
</script>

<!-- Klikken naast het venster sluit het; met het toetsenbord doet Escape dat al. -->
<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-noninteractive-element-interactions -->
<dialog
  bind:this={dialog}
  aria-labelledby="avatar-title"
  on:click={(e) => e.target === dialog && dialog.close()}
>
  <div class="panel">
    <header>
      <h2 id="avatar-title">Kies je avatar</h2>
      <button class="secondary" on:click={() => dialog.close()}>Sluiten</button>
    </header>
    <div class="sets">
      {#each AVATAR_SETS as set}
        <h3><span>{set.title}</span></h3>
        <div class="grid" role="group" aria-label={set.title}>
          {#each set.avatars as id}
            <button
              class:selected={avatar === id}
              aria-label="Avatar {id}"
              aria-pressed={avatar === id}
              on:click={() => pick(id)}
            >
              <img src={avatarUrl(id)} alt="" />
              {#if avatar === id}
                <span class="check">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.5 3.5L13 4.5" /></svg>
                </span>
              {/if}
            </button>
          {/each}
        </div>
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
  .panel { display: flex; flex-direction: column; max-height: min(80vh, 640px); }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 20px 14px;
    border-bottom: 3px solid var(--ink);
    background: #bfe1ff;
  }
  h2, h3 { font-family: Fredoka, system-ui, sans-serif; font-weight: 600; }
  h2 { margin: 0; font-size: 1.5rem; }

  .sets { padding: 20px 20px 24px; overflow-y: auto; overscroll-behavior: contain; }

  /* Kopje op een papiertje, zoals in het logo, met een stippellijn erachter. */
  h3 {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 0 0 14px;
    font-size: 1.1rem;
    line-height: 1.3;
  }
  h3::after { content: ""; flex: 1; border-top: 3px dotted rgba(31, 45, 77, 0.25); }
  h3 span {
    padding: 1px 12px 2px;
    background: #ffd84d;
    border: 2.5px solid var(--ink);
    border-radius: 10px;
    box-shadow: 2px 2px 0 var(--ink);
    transform: rotate(-2deg);
  }
  h3:nth-of-type(2) span { background: #ffb9ad; transform: rotate(1.5deg); }
  h3:nth-of-type(3) span { background: #c8f2e2; }
  .grid + h3 { margin-top: 28px; }

  .grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px;
  }
  .grid button {
    position: relative;
    margin: 0;
    padding: 0;
    background: none;
    border: none;
    border-radius: 21%;
    box-shadow: none;
    transition: transform 0.12s ease;
  }
  .grid button:active:not(:disabled) { transform: scale(0.92); box-shadow: none; }
  @media (hover: hover) {
    .grid button:hover { transform: rotate(-4deg) scale(1.06); }
  }
  .grid .selected { box-shadow: 0 0 0 4px var(--purple); }
  .grid .selected:active:not(:disabled) { box-shadow: 0 0 0 4px var(--purple); }
  .check {
    position: absolute;
    right: -9px;
    bottom: -9px;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    color: #fff;
    background: var(--purple);
    border: 2.5px solid var(--ink);
    border-radius: 50%;
  }
  .check svg { width: 14px; }
  img { display: block; width: 100%; }

  @media (min-width: 601px) {
    .grid { grid-template-columns: repeat(6, 1fr); }
  }
</style>
