<script lang="ts">
  import { onMount } from "svelte";

  // Lijndiktes in canvas-pixels; `dot` is de grootte van het bolletje op de knop.
  const SIZES = [
    { label: "Dun", width: 4, dot: 5 },
    { label: "Normaal", width: 10, dot: 11 },
    { label: "Dik", width: 24, dot: 20 },
  ];

  let canvas: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D;
  let color = "#222222";
  let lineWidth = SIZES[1].width;
  let erasing = false; // de gum gebruikt dezelfde dikte als de pen
  let drawing = false;
  let last: { x: number; y: number } | null = null;

  onMount(() => {
    ctx = canvas.getContext("2d")!;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  });

  // Door de parent aangeroepen bij het insturen.
  export function getDataUrl(): string {
    return canvas.toDataURL("image/png");
  }

  export function clear(): void {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    erasing = false; // op een leeg vel wil je weer tekenen
  }

  function pos(e: MouseEvent | TouchEvent) {
    const rect = canvas.getBoundingClientRect();
    const point = "touches" in e ? e.touches[0] : e;
    return {
      x: ((point.clientX - rect.left) / rect.width) * canvas.width,
      y: ((point.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function start(e: MouseEvent | TouchEvent) {
    drawing = true;
    last = pos(e);
    dot(last); // één tik zet (of gumt) meteen een stip
  }

  /** Zet kleur, dikte en pen/gum klaar op het canvas. */
  function applyTool() {
    // Gummen maakt pixels weer transparant, zodat elke achtergrond klopt.
    ctx.globalCompositeOperation = erasing ? "destination-out" : "source-over";
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth;
  }

  // Een lijn zonder lengte wordt niet getekend, vandaar een los rondje.
  function dot(at: { x: number; y: number }) {
    applyTool();
    ctx.beginPath();
    ctx.arc(at.x, at.y, lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  function stroke(from: { x: number; y: number }, to: { x: number; y: number }) {
    applyTool();
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  }

  function move(e: MouseEvent | TouchEvent) {
    if (!drawing || !last) return;
    const p = pos(e);
    stroke(last, p);
    last = p;
  }

  function end() {
    drawing = false;
    last = null;
  }
</script>

<canvas
  bind:this={canvas}
  width="800"
  height="600"
  on:mousedown={start}
  on:mousemove={move}
  on:mouseup={end}
  on:mouseleave={end}
  on:touchstart|preventDefault={start}
  on:touchmove|preventDefault={move}
  on:touchend={end}
></canvas>

<div class="toolbar">
  <!-- Een kleur kiezen betekent: weer tekenen. -->
  <input
    type="color"
    bind:value={color}
    on:click={() => (erasing = false)}
    aria-label="Kleur"
  />
  <div class="sizes" role="group" aria-label="Lijndikte">
    {#each SIZES as size}
      <button
        class="tool"
        class:active={lineWidth === size.width}
        aria-label={size.label}
        aria-pressed={lineWidth === size.width}
        title={size.label}
        on:click={() => (lineWidth = size.width)}
      >
        <span class="dot" style="width: {size.dot}px; height: {size.dot}px"></span>
      </button>
    {/each}
  </div>
  <button
    class="tool gum"
    class:active={erasing}
    aria-pressed={erasing}
    on:click={() => (erasing = !erasing)}>Gum</button
  >
  <button class="secondary clear" on:click={clear}>Alles wissen</button>
</div>

<style>
  .toolbar { flex-wrap: wrap; }
  .sizes { display: flex; gap: 6px; }
  .tool {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 38px;
    margin: 0;
    padding: 0;
    font-size: 0.9rem;
    color: var(--ink);
    background: #fff;
    border-radius: 12px;
    box-shadow: none;
  }
  .tool:active:not(:disabled) { transform: none; box-shadow: none; }
  .tool.gum { width: auto; padding: 0 12px; }
  .tool.active { background: var(--purple); color: #fff; }
  .dot { border-radius: 50%; background: currentColor; }
  .clear { margin-left: auto; }
</style>
