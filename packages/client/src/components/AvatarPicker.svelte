<script lang="ts">
  import { AVATAR_SETS, avatarUrl } from "../avatars";

  export let avatar: string;

  let dialog: HTMLDialogElement;

  export function open(): void {
    dialog.showModal();
    // Je huidige avatar in beeld, ook als die in een lagere set zit.
    dialog.querySelector(".selected")?.scrollIntoView({ block: "center" });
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
        <h3>{set.title}</h3>
        <div class="grid" role="group" aria-label={set.title}>
          {#each set.avatars as id}
            <button
              class:selected={avatar === id}
              aria-label="Avatar {id}"
              aria-pressed={avatar === id}
              on:click={() => pick(id)}
            >
              <img src={avatarUrl(id)} alt="" />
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
    max-width: 440px;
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
    padding: 16px 18px 12px;
    border-bottom: 2px dashed rgba(31, 45, 77, 0.18);
  }
  header h2 { margin: 0; }
  .sets { padding: 14px 18px 20px; overflow-y: auto; overscroll-behavior: contain; }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(62px, 1fr));
    gap: 6px;
  }
  .grid + h3 { margin-top: 18px; }
  .grid button {
    margin: 0;
    padding: 5px;
    background: none;
    border: 3px solid transparent;
    border-radius: 18px;
    box-shadow: none;
  }
  .grid button:hover { background: #eef4ff; }
  .grid button:active:not(:disabled) { transform: scale(0.94); box-shadow: none; }
  .grid .selected { background: #e3def9; border-color: var(--purple); }
  img { display: block; width: 100%; }
</style>
