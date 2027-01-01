<script lang="ts">
  import { icons, type IconName } from "../icons";

  // Schaalt mee met de tekst; maak hem groter met font-size op de ouder.
  export let name: IconName;
</script>

<!-- Altijd decoratief: de betekenis staat in de tekst of het aria-label ernaast. -->
<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">{@html icons[name]}</svg>

<style>
  .icon {
    flex: none;
    width: 1.25em;
    height: 1.25em;
    vertical-align: -0.28em;
    overflow: visible;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
