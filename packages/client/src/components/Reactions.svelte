<script lang="ts">
  import { onMount } from "svelte";
  import type { ReactionPayload } from "@krabbelketen/shared";
  import { socket } from "../socket";
  import { avatarUrl } from "../avatars";
  import Icon from "./Icon.svelte";

  // De tekening die je nu ziet (zie drawingOf in Reveal.svelte). Wie in zijn eigen
  // tempo bladert, krijgt geen reacties op een andere tekening.
  export let drawing: number;
  export let drawingOf: (page: number) => number;

  const MAX_FALLING = 30;

  let falling: (ReactionPayload & { id: number; left: number })[] = [];
  let nextId = 0;

  function show(reaction: ReactionPayload) {
    // In een verborgen tabblad staan animaties stil; die zouden zich opstapelen.
    if (document.hidden || drawingOf(reaction.page) !== drawing) return;
    const left = Math.random(); // 0 = links, 1 = rechts
    falling = [...falling, { ...reaction, id: nextId++, left }].slice(-MAX_FALLING);
  }

  function remove(id: number) {
    falling = falling.filter((f) => f.id !== id);
  }

  onMount(() => {
    socket.on("reaction", show);
    return () => socket.off("reaction", show);
  });
</script>

<div class="sky" aria-hidden="true">
  {#each falling as { id, left, reaction, name, avatar } (id)}
    <div class="reaction" style="left: calc((100% - 130px) * {left})" on:animationend|self={() => remove(id)}>
      <span class="face"><Icon name={reaction} /></span>
      <span class="name"><img src={avatarUrl(avatar)} alt="" /><span>{name}</span></span>
    </div>
  {/each}
</div>

<style>
  .sky {
    position: fixed;
    inset: 0;
    z-index: 5;
    overflow: hidden;
    pointer-events: none; /* je kunt er gewoon doorheen tikken */
  }
  .reaction {
    position: absolute;
    top: 0;
    width: 130px; /* ook gebruikt bij `left`, zodat hij altijd in beeld valt */
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    animation: fall 3s linear both;
  }
  .face { font-size: 3.2rem; line-height: 1; }
  .name {
    display: flex;
    align-items: center;
    gap: 5px;
    max-width: 100%;
    padding: 2px 9px 2px 4px;
    font-size: 0.8rem;
    font-weight: 800;
    white-space: nowrap;
    background: #fff;
    border: 2px solid var(--ink);
    border-radius: 12px;
  }
  .name span { overflow: hidden; text-overflow: ellipsis; }
  .name img { flex: none; width: 18px; height: 18px; }

  @keyframes fall {
    0% { transform: translateY(-110px) rotate(-10deg); }
    25% { transform: translateY(20vh) rotate(8deg); }
    50% { transform: translateY(45vh) rotate(-8deg); }
    75% { transform: translateY(70vh) rotate(6deg); opacity: 1; }
    100% { transform: translateY(95vh) rotate(0deg); opacity: 0; }
  }
  /* Zonder beweging: even in beeld en weer weg. */
  @keyframes blink {
    0%, 100% { opacity: 0; }
    15%, 80% { opacity: 1; }
  }
  @media (prefers-reduced-motion: reduce) {
    .reaction { top: 12vh; animation-name: blink; }
  }
</style>
