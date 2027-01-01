<script lang="ts">
  import Icon from "./Icon.svelte";
</script>

<!-- Ligt over het spel heen in plaats van het te vervangen, zodat je tekening en
     antwoord gewoon blijven staan. Alleen zichtbaar tijdens het spelen. -->
<div class="rotate" role="alert">
  <div class="picture"><Icon name="phone" /></div>
  <strong>Draai je telefoon rechtop</strong>
  <span>Dan heb je de meeste ruimte. De tijd loopt door!</span>
</div>

<style>
  .rotate { display: none; }

  /* Alleen een telefoon op zijn kant. De minimale breedte sluit een rechtop
     gehouden telefoon uit waarvan het toetsenbord het scherm laag maakt. */
  @media (orientation: landscape) and (max-height: 500px) and (min-width: 500px) and (pointer: coarse) {
    :global(body.playing) .rotate {
      position: fixed;
      inset: 0;
      z-index: 10;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 20px;
      text-align: center;
      background: var(--bg);
    }
  }
  .picture { font-size: 3rem; }
  strong { font-size: 1.4rem; }
  span { color: var(--muted); }
</style>
