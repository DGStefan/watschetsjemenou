<script lang="ts">
  // Laat in één oogopslag zien wat voor spel het is: een woord dat onderweg
  // verandert. Getekend op 400x400, in de losse lijn van een echte tekening.
  const STEPS = [
    {
      word: "kasteel",
      path: "M82 322 80 150l24 2-1-26 25 1v25l26-2 1 52 92-3 1-50 24 1v-25l26 1-1 27 25-1-3 171zM176 320c-2-78 52-80 50 1M118 190v32M286 188v34M130 126l1-56 46 18-45 19",
    },
    {
      word: "taart",
      path: "M78 318c-3-60-1-92 1-118 70-22 170-20 240 2 2 50 1 84-2 117-80 20-170 18-239-1zM80 236c20 28 38 26 50 2 18 30 42 26 56 0 16 30 44 26 56 0 16 28 52 28 76-2M140 190l-2-62M200 184v-64M262 190l2-62M138 104c-10 12 12 14 2-8M200 96c-10 12 12 14 2-8M264 104c-10 12 12 14 2-8",
    },
    {
      word: "feesthoed",
      path: "M60 290c80 34 200 36 282-2M118 300c-6-60 0-130 20-176 40-18 90-16 124 2 16 50 22 110 20 172M116 252c50 20 110 20 166 0M200 110c-18-26-50-20-40-46M200 110c6-30 40-30 34-54",
    },
  ];
</script>

<div class="hero">
  <p class="tagline"><span>Hoe slechter je tekent,</span> <span>hoe leuker het wordt.</span></p>
  <div class="strip" role="img" aria-label="Een kasteel wordt een taart en eindigt als feesthoed">
    {#each STEPS as { word, path }, i}
      {#if i > 0}
        <svg class="arrow" viewBox="0 0 24 24"><path d="M3 13c5-3 10-3 17-1M14.5 7l6 5-6 5" /></svg>
      {/if}
      <div class="sheet" style="--i: {i}">
        <svg viewBox="40 30 320 320"><path d={path} /></svg>
        <span>{word}</span>
      </div>
    {/each}
  </div>
</div>

<style>
  .hero { width: 100%; max-width: 480px; margin-bottom: 22px; text-align: center; }
  .tagline { margin: 0 0 16px; font-size: 1.05rem; font-weight: 700; }
  .tagline span { display: inline-block; } /* breekt alleen af bij de komma */
  .strip { display: flex; align-items: center; justify-content: center; gap: 4px; }
  svg {
    display: block;
    fill: none;
    stroke: var(--ink);
    stroke-width: 11;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .sheet {
    flex: 0 1 124px;
    min-width: 0;
    padding: 6px 6px 7px;
    background: #fff;
    border: 2.5px solid var(--ink);
    border-radius: 14px;
    box-shadow: 3px 3px 0 var(--ink);
    transform: rotate(-3deg);
    animation: drop 0.45s calc(var(--i) * 0.28s) cubic-bezier(0.3, 1.5, 0.6, 1) backwards;
  }
  .sheet:nth-of-type(2) { transform: rotate(2deg); }
  .sheet:nth-of-type(3) { transform: rotate(-2deg); }
  .sheet span {
    display: block;
    margin-top: 2px;
    font-size: 0.8rem;
    font-weight: 800;
    background: #ffd84d;
    border-radius: 7px;
  }
  .arrow { flex: none; width: 22px; stroke-width: 2.6; }

  @keyframes drop {
    from { opacity: 0; transform: translateY(-18px) rotate(5deg); }
  }
  @media (prefers-reduced-motion: reduce) {
    .sheet { animation: none; }
  }
</style>
