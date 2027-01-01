<script lang="ts">
  import { game } from "./stores";
  import { keyOf } from "./connection";
  import Lobby from "./components/Lobby.svelte";
  import InstallApp from "./components/InstallApp.svelte";
  import Waiting from "./components/Waiting.svelte";
  import DrawPhase from "./components/DrawPhase.svelte";
  import GuessPhase from "./components/GuessPhase.svelte";
  import RelayPhase from "./components/RelayPhase.svelte";
  import Passing from "./components/Passing.svelte";
  import Reveal from "./components/Reveal.svelte";
  import Logo from "./components/Logo.svelte";
  import RotateHint from "./components/RotateHint.svelte";
  import VersionFooter from "./components/VersionFooter.svelte";

  // Tijdens het spelen laten we op een telefoon de titel en footer weg (app.css).
  $: document.body.classList.toggle(
    "playing",
    $game.screen === "phase" || $game.screen === "passing",
  );
  $: if ($game.screen !== "reveal") document.body.classList.remove("reading");
</script>

<!-- In de wachtkamer staat Krabbel zelf tussen de spelers. -->
<Logo big={$game.screen === "lobby"} mascot={$game.screen !== "waiting"} />

{#if $game.screen === "lobby"}
  <Lobby />
  <InstallApp />
{:else if $game.screen === "waiting"}
  <Waiting />
{:else if $game.screen === "phase"}
  {#key $game.phase && keyOf($game.phase)}
    {#if $game.phase?.type === "draw"}
      <DrawPhase />
    {:else if $game.phase?.type === "guess"}
      <GuessPhase />
    {:else}
      <RelayPhase />
    {/if}
  {/key}
{:else if $game.screen === "passing"}
  <Passing />
{:else if $game.screen === "reveal"}
  {#key $game.reveal?.gameId}
    <Reveal />
  {/key}
{/if}

<RotateHint />
<VersionFooter />
