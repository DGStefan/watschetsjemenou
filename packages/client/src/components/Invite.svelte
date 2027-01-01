<script lang="ts">
  import { FULL_NAME } from "../brand";
  import { onDestroy } from "svelte";
  import { inviteLink } from "../invite";

  export let room: string;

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

<button on:click={invite}><span aria-live="polite">{message || "Uitnodigen"}</span></button>

<style>
  button {
    margin: 0;
    padding: 8px 4px;
    font-size: inherit;
    font-weight: 700;
    color: var(--muted);
    text-decoration: underline;
    background: none;
    border: none;
    box-shadow: none;
  }
  button:active:not(:disabled) { transform: none; box-shadow: none; }
</style>
