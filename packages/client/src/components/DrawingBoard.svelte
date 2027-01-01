<script lang="ts">
  import { createEventDispatcher, onMount } from "svelte";

  // Diktes in canvas-pixels; de gum is iets dikker dan de pen. `dot` is de grootte van het bolletje op de knop.
  const SIZES = [
    { label: "Dun", width: 4, eraser: 8, dot: 5 },
    { label: "Normaal", width: 10, eraser: 16, dot: 11 },
    { label: "Dik", width: 24, eraser: 36, dot: 20 },
  ];

  // Zoveel stappen kun je terug (elke stap is ~2,5 MB beeldgeheugen).
  const MAX_UNDO = 20;

  // Vergrendeld zolang de tekening is ingestuurd.
  export let locked = false;
  // Eerder gemaakte tekening (data-URL) om mee verder te gaan.
  export let initial: string | undefined = undefined;

  // Na elke afgeronde streek, undo of wisactie.
  const dispatch = createEventDispatcher<{ change: void }>();

  let canvas: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D;
  let color = "#222222";
  let size = SIZES[1];
  let erasing = false;
  let drawing = false;
  let last: { x: number; y: number } | null = null;
  let history: ImageData[] = []; // het beeld van vóór elke streek of wisactie

  onMount(() => {
    ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (initial) {
      const image = new Image();
      image.onload = () => ctx.drawImage(image, 0, 0);
      image.src = initial;
    }
  });

  // Door de parent aangeroepen bij het insturen.
  export function getDataUrl(): string {
    return canvas.toDataURL("image/png");
  }

  function remember(): void {
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    history = [...history, image].slice(-MAX_UNDO);
  }

  function undo(): void {
    const image = history[history.length - 1];
    if (locked || !image) return;
    end();
    ctx.putImageData(image, 0, 0);
    history = history.slice(0, -1);
    dispatch("change");
  }

  function onKeydown(e: KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== "z") return;
    e.preventDefault();
    undo();
  }

  function clear(): void {
    remember();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    erasing = false; // op een leeg vel wil je weer tekenen
    dispatch("change");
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
    if (locked) return;
    remember();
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
    ctx.lineWidth = erasing ? size.eraser : size.width;
  }

  // Een lijn zonder lengte wordt niet getekend, vandaar een los rondje.
  function dot(at: { x: number; y: number }) {
    applyTool();
    ctx.beginPath();
    ctx.arc(at.x, at.y, ctx.lineWidth / 2, 0, Math.PI * 2);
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
    if (locked || !drawing || !last) return;
    const p = pos(e);
    stroke(last, p);
    last = p;
  }

  function end() {
    if (!drawing) return;
    drawing = false;
    last = null;
    dispatch("change");
  }
</script>

<svelte:window on:keydown={onKeydown} />

<div class="sheet">
  <canvas
    class:locked
    bind:this={canvas}
    width="800"
    height="800"
    on:mousedown={start}
    on:mousemove={move}
    on:mouseup={end}
    on:mouseleave={end}
    on:touchstart|preventDefault={start}
    on:touchmove|preventDefault={move}
    on:touchend={end}
    on:touchcancel={end}
  ></canvas>
</div>

<fieldset class="toolbar" disabled={locked}>
  <!-- Een kleur kiezen betekent: weer tekenen. -->
  <input
    type="color"
    bind:value={color}
    on:click={() => (erasing = false)}
    aria-label="Kleur"
  />
  <div class="sizes" role="group" aria-label="Lijndikte">
    {#each SIZES as option}
      <button
        class="tool"
        class:active={size === option}
        aria-label={option.label}
        aria-pressed={size === option}
        title={option.label}
        on:click={() => (size = option)}
      >
        <span class="dot" style="width: {option.dot}px; height: {option.dot}px"></span>
      </button>
    {/each}
  </div>
  <button
    class="tool gum"
    class:active={erasing}
    aria-pressed={erasing}
    on:click={() => (erasing = !erasing)}>Gum</button
  >
  <button
    class="secondary undo"
    disabled={history.length === 0}
    aria-label="Ongedaan maken"
    title="Ongedaan maken"
    on:click={undo}>↶<span class="wide">&nbsp;Undo</span></button
  >
  <button class="secondary" aria-label="Alles wissen" on:click={clear}
    ><span class="wide">Alles&nbsp;</span><span class="clear-label">wissen</span></button
  >
</fieldset>

<style>
  .toolbar {
    flex-wrap: wrap;
    min-width: 0;
    margin: 12px 0 0;
    padding: 0;
    border: none;
  }
  .toolbar:disabled { opacity: 0.45; }
  /* Computer: past zich aan de schermhoogte aan, maar wordt niet te klein; en
     nooit hoger dan het scherm zelf (liggende telefoon). */
  canvas {
    width: min(100%, 100dvh - 24px, max(440px, 100dvh - 450px));
    margin-inline: auto;
  }
  .locked { cursor: default; }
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
  .dot { flex: none; border-radius: 50%; background: currentColor; }
  .undo { margin-left: auto; }
  .undo:disabled { background: #fff; color: #8a97b3; box-shadow: 3px 3px 0 #8a97b3; }

  @media (max-width: 600px) {
    /* Zo hoog als breed, maar krimpt als het scherm daar te laag voor is; het
       canvas is het grootste vierkant dat erin past. */
    .sheet {
      flex: 0 1 calc(100vw - 16px);
      min-height: 200px;
      container-type: size;
    }
    canvas {
      width: 100%;
      width: min(100cqw, 100cqh);
    }

    /* Alles op één rij; de dikteknoppen vullen wat er overblijft. */
    .toolbar {
      flex: none;
      flex-wrap: nowrap;
      gap: 6px;
      margin-top: 8px;
    }
    .toolbar > * { flex: none; }
    .toolbar input[type="color"] { flex: 0 1 44px; min-width: 34px; height: 42px; }
    .tool,
    .toolbar .secondary { min-width: 0; height: 42px; padding: 0 8px; }
    .sizes { flex: 1; }
    .sizes .tool { flex: 1; width: auto; padding: 0; }
    .undo { margin-left: 0; }
    .wide { display: none; }
    .clear-label { display: inline-block; }
    .clear-label::first-letter { text-transform: uppercase; }
  }

  @media (max-width: 350px) {
    .toolbar { gap: 5px; }
    .sizes { gap: 4px; }
    .toolbar input[type="color"] { flex-basis: 34px; }
    .tool.gum,
    .toolbar .secondary { padding: 0 5px; font-size: 0.8rem; }
  }
</style>
