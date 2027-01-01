<script lang="ts">
  import { createEventDispatcher, onMount } from "svelte";
  import Icon from "./Icon.svelte";

  // Voor iedereen dezelfde kleuren, in plaats van de kleurkiezer van het toestel.
  const COLORS = [
    { label: "Zwart", value: "#222222" },
    { label: "Grijs", value: "#9aa1ab" },
    { label: "Bruin", value: "#8b5a2b" },
    { label: "Beige", value: "#f6c49b" },
    { label: "Rood", value: "#e5342b" },
    { label: "Oranje", value: "#ff8c1a" },
    { label: "Geel", value: "#ffd21f" },
    { label: "Groen", value: "#3aa83f" },
    { label: "Lichtblauw", value: "#5bc0f5" },
    { label: "Blauw", value: "#2456d6" },
    { label: "Paars", value: "#8a3fd1" },
    { label: "Roze", value: "#ff7ab8" },
  ];

  // Diktes in canvas-pixels; de gum is ruim twee keer zo dik als de pen. `dot` is de grootte van het bolletje op de knop.
  const SIZES = [
    { label: "Dun", width: 8, eraser: 20, dot: 6 },
    { label: "Normaal", width: 18, eraser: 44, dot: 12 },
    { label: "Dik", width: 44, eraser: 90, dot: 24 },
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
  let color = COLORS[0].value;
  let size = SIZES[1];
  let erasing = false;
  let drawing = false;
  let last: { x: number; y: number } | null = null;
  let ring: { x: number; y: number; size: number } | null = null; // waar de gum nu is
  let history: ImageData[] = []; // het beeld van vóór elke streek of wisactie
  let undone: ImageData[] = []; // wat je met redo kunt terughalen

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

  // Door de parent aangeroepen bij het insturen. Een leeg vel geeft "", zodat de
  // anderen "geen tekening" zien in plaats van een wit vlak.
  export function getDataUrl(): string {
    if (!snapshot().data.some((value) => value !== 0)) return "";
    return canvas.toDataURL("image/png");
  }

  function snapshot(): ImageData {
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  }

  function remember(): void {
    history = [...history, snapshot()].slice(-MAX_UNDO);
    undone = []; // na iets nieuws valt er niets meer opnieuw te doen
  }

  function undo(): void {
    const image = history[history.length - 1];
    if (locked || !image) return;
    end();
    undone = [...undone, snapshot()];
    ctx.putImageData(image, 0, 0);
    history = history.slice(0, -1);
    dispatch("change");
  }

  function redo(): void {
    const image = undone[undone.length - 1];
    if (locked || !image) return;
    history = [...history, snapshot()];
    ctx.putImageData(image, 0, 0);
    undone = undone.slice(0, -1);
    dispatch("change");
  }

  function onKeydown(e: KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    if (key === "z" && !e.shiftKey) undo();
    else if (key === "z" || (key === "y" && e.ctrlKey)) redo();
    else return;
    e.preventDefault();
  }

  function clear(): void {
    remember();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    erasing = false; // op een leeg vel wil je weer tekenen
    dispatch("change");
  }

  function pickColor(value: string): void {
    color = value;
    erasing = false; // een kleur kiezen betekent: weer tekenen
  }

  function pos(e: MouseEvent | TouchEvent) {
    const rect = canvas.getBoundingClientRect();
    const point = "touches" in e ? e.touches[0] : e;
    return {
      x: ((point.clientX - rect.left) / rect.width) * canvas.width,
      y: ((point.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  /** Laat de ring van de gum je vinger of muis volgen, zolang die op het vel is. */
  function moveRing(e: MouseEvent | TouchEvent) {
    const point = "touches" in e ? e.touches[0] : e;
    const sheet = canvas.parentElement!.getBoundingClientRect();
    const rect = canvas.getBoundingClientRect();
    const { x, y } = pos(e);
    const inside = x >= 0 && y >= 0 && x <= canvas.width && y <= canvas.height;
    ring = inside
      ? {
          x: point.clientX - sheet.left,
          y: point.clientY - sheet.top,
          size: (size.eraser * rect.width) / canvas.width,
        }
      : null;
  }

  function start(e: MouseEvent | TouchEvent) {
    if (locked) return;
    moveRing(e);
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
    if (locked) return;
    moveRing(e);
    if (!drawing || !last) return;
    const p = pos(e);
    stroke(last, p);
    last = p;
  }

  // Je vinger of muis is van het vel af.
  function leave() {
    ring = null;
    end();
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
    on:mouseleave={leave}
    on:touchstart|preventDefault={start}
    on:touchmove|preventDefault={move}
    on:touchend={leave}
    on:touchcancel={leave}
  ></canvas>
  {#if ring && erasing && !locked}
    <div
      class="ring"
      style="left: {ring.x}px; top: {ring.y}px; width: {ring.size}px; height: {ring.size}px"
    ></div>
  {/if}
</div>

<fieldset class="palette" disabled={locked} aria-label="Kleur">
  {#each COLORS as { label, value }}
    <button
      class:active={color === value && !erasing}
      aria-label={label}
      aria-pressed={color === value && !erasing}
      title={label}
      on:click={() => pickColor(value)}
    >
      <span style="background: {value}"></span>
    </button>
  {/each}
</fieldset>

<fieldset class="toolbar" disabled={locked}>
  <div class="row">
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
      class="tool"
      class:active={erasing}
      aria-label="Gum"
      aria-pressed={erasing}
      title="Gum"
      on:click={() => (erasing = !erasing)}
    >
      <Icon name="eraser" /><span class="label">Gum</span>
    </button>
  </div>
  <div class="row">
    <button
      class="tool"
      disabled={history.length === 0}
      aria-label="Ongedaan maken"
      title="Ongedaan maken"
      on:click={undo}
    >
      <Icon name="undo" /><span class="label">Undo</span>
    </button>
    <button
      class="tool"
      disabled={undone.length === 0}
      aria-label="Opnieuw"
      title="Opnieuw"
      on:click={redo}
    >
      <Icon name="redo" /><span class="label">Redo</span>
    </button>
    <button class="tool" aria-label="Alles wissen" title="Alles wissen" on:click={clear}>
      <Icon name="trash" /><span class="label">Wissen</span>
    </button>
  </div>
</fieldset>

<style>
  /* Computer: past zich aan de schermhoogte aan, maar wordt niet te klein; en
     nooit hoger dan het scherm zelf (liggende telefoon). */
  canvas {
    width: min(100%, 100dvh - 24px, max(300px, min(440px, 100dvh - 310px), 100dvh - 540px));
    margin-inline: auto;
  }
  .locked { cursor: default; }
  .sheet { position: relative; }
  .ring {
    position: absolute;
    background: rgba(255, 255, 255, 0.45);
    border: 2px solid var(--ink);
    border-radius: 50%;
    transform: translate(-50%, -50%);
    pointer-events: none;
  }

  /* De knoppen sluiten op elkaar aan, zodat je niet tussen twee kleuren tikt. */
  .palette {
    display: grid;
    grid-template-columns: repeat(12, 1fr);
    min-width: 0;
    margin: 10px 0 0;
    padding: 0;
    border: none;
  }
  .palette button {
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    height: 34px;
    margin: 0;
    padding: 0;
    background: none;
    border: none;
    border-radius: 12px;
    box-shadow: none;
  }
  .palette button:active:not(:disabled) { transform: none; box-shadow: none; }
  .palette span {
    width: 24px;
    height: 24px;
    border: 2px solid var(--ink);
    border-radius: 50%;
  }
  .palette .active span {
    border-color: #fff;
    box-shadow: 0 0 0 3px var(--purple);
  }

  /* Twee regels: waarmee je tekent, en daaronder wat je ermee doet. */
  .toolbar {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
    min-width: 0;
    margin: 8px 0 0;
    padding: 0;
    border: none;
  }
  .palette:disabled,
  .toolbar:disabled { opacity: 0.45; }
  .row,
  .sizes { display: flex; gap: 6px; }
  .sizes { flex: 3; }
  .tool {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 0;
    height: 42px;
    margin: 0;
    padding: 0;
    font-size: 0.9rem;
    color: var(--ink);
    background: #fff;
    border-radius: 12px;
    box-shadow: none;
  }
  .tool:active:not(:disabled) { transform: none; box-shadow: none; }
  .tool.active { background: var(--purple); color: #fff; }
  /* De gum heeft lichte vlakken; een witte lijn zou daarin wegvallen. */
  .tool.active :global(.icon) { color: var(--ink); }
  .tool:disabled { background: #fff; color: #8a97b3; box-shadow: none; }
  .dot { flex: none; border-radius: 50%; background: currentColor; }

  /* Te laag voor twee regels: alles op één rij, met alleen iconen. */
  @media (min-width: 350px) and (max-width: 600px) and (max-height: 600px),
    (min-width: 601px) and (max-height: 900px) {
    .toolbar { flex-direction: row; gap: 6px; }
    .row { flex: 3; }
    .row:first-child { flex: 4; }
    .label { display: none; }
    .tool { font-size: 1.1rem; }
  }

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
    .palette { flex-shrink: 0; margin-top: 6px; }
    .toolbar { flex-shrink: 0; gap: 6px; margin-top: 6px; }
  }
  /* Genoeg hoogte: twee rijen, dus bredere knoppen voor je vinger. */
  @media (max-width: 600px) and (min-height: 660px) {
    .palette { grid-template-columns: repeat(6, 1fr); }
    .palette span { width: 42px; border-radius: 13px; }
  }

  @media (max-width: 350px) {
    .palette span { width: 21px; height: 21px; }
    .sizes { flex: 2.3; } /* ruimte voor het woord "Gum" */
  }
</style>
