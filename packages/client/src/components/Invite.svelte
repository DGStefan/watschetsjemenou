<script lang="ts">
  import { FULL_NAME } from "../brand";
  import { onDestroy } from "svelte";
  import { inviteLink } from "../invite";

  export let room: string;
  /** Een lege plek tussen de spelers, of een gewone knop. */
  export let seat = false;

  let message = "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  function show(text: string) {
    message = text;
    clearTimeout(timer);
    timer = setTimeout(() => (message = ""), 2500);
  }
  onDestroy(() => clearTimeout(timer));

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      show("Link gekopieerd");
    } catch {
      show("Lukt niet, geef de spelcode door");
    }
  }

  async function invite() {
    const url = inviteLink(room);
    // Deelmenu op telefoon en tablet; op een computer is kopiëren handiger.
    if (!matchMedia("(pointer: coarse)").matches || !navigator.share) return copy(url);
    try {
      await navigator.share({ text: `Doe mee met ${FULL_NAME}!`, url });
    } catch (error) {
      // AbortError: je sloot het deelmenu zelf.
      if ((error as Error).name !== "AbortError") await copy(url);
    }
  }
</script>

<button class="invite" class:cta={!seat} class:seat on:click={invite}>
  {#if seat}
    <span class="plus" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
    </span>
  {/if}
  <span aria-live="polite">{message || "Uitnodigen"}</span>
</button>

<style>
  .cta { width: 100%; margin: 0; }
  .seat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    width: 100%;
    margin: 0;
    padding: 0;
    font-size: 0.9rem;
    line-height: 1.2;
    color: var(--muted);
    background: none;
    border: none;
    box-shadow: none;
  }
  .seat:active:not(:disabled) { transform: scale(0.95); box-shadow: none; }
  .plus {
    display: grid;
    place-items: center;
    width: var(--seat);
    height: var(--seat);
    color: var(--purple);
    border: 3px dashed #a9b6d0;
    border-radius: 21%;
  }
  .plus svg { width: 38%; }
  .seat:hover .plus { background: #f0edff; border-color: var(--purple); }
</style>
