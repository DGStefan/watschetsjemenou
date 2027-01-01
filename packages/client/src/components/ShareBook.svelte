<script lang="ts">
  import { onDestroy } from "svelte";
  import type { RevealChain } from "@krabbelketen/shared";
  import { bookImage } from "../bookImage";
  import Icon from "./Icon.svelte";

  export let chain: RevealChain;

  // Vooraf maken: een browser opent het deelmenu alleen vlak na een tik.
  let file: Promise<File>;
  $: prepare(chain);
  function prepare(book: RevealChain) {
    file = bookImage(book);
    file.catch(() => {}); // de melding volgt pas als je op de knop tikt
  }

  let message = "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  function show(text: string) {
    message = text;
    clearTimeout(timer);
    timer = setTimeout(() => (message = ""), 2500);
  }
  onDestroy(() => clearTimeout(timer));

  function download(image: File) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(image);
    link.download = image.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    show("Opgeslagen");
  }

  async function share() {
    let image: File;
    try {
      image = await file;
    } catch {
      prepare(chain); // volgende tik een nieuwe kans
      return show("Lukt niet, probeer opnieuw");
    }
    // Deelmenu op telefoon en tablet; op een computer is een bestand handiger.
    const touch = matchMedia("(pointer: coarse)").matches;
    if (!touch || !navigator.canShare?.({ files: [image] })) return download(image);
    try {
      await navigator.share({ files: [image] });
    } catch (error) {
      // AbortError: je sloot het deelmenu zelf.
      if ((error as Error).name !== "AbortError") download(image);
    }
  }
</script>

<button class="share" on:click={share}>
  <Icon name="share" /> <span aria-live="polite">{message || "Deel dit boekje"}</span>
</button>

<style>
  .share {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    padding: 5px 12px;
    font-size: inherit;
    font-weight: 700;
    color: var(--ink);
    white-space: nowrap;
    background: #fff;
    border: 2px solid var(--ink);
    border-radius: 999px;
    box-shadow: none;
  }
  .share:active:not(:disabled) { transform: scale(0.96); box-shadow: none; }
</style>
