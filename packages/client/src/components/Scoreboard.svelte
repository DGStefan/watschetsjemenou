<script lang="ts">
  import type { PointReason, ScoreRow } from "@krabbelketen/shared";
  import { avatarUrl } from "../avatars";
  import { ranksOf } from "../ranks";
  import Icon from "./Icon.svelte";

  export let scores: ScoreRow[];

  const REASONS: [PointReason, string][] = [
    ["guessed", "goed geraden"],
    ["drawn", "goed getekend"],
    ["survived", "startwoord klopt nog"],
  ];

  $: ranks = ranksOf(scores);

  // Waar de punten van deze ronde vandaan komen.
  const explain = (row: ScoreRow): string[] =>
    REASONS.filter(([reason]) => row.reasons[reason]).map(
      ([reason, label]) => `+${row.reasons[reason]} ${label}`,
    );
</script>

<h2>Scorebord <Icon name="party" /></h2>

<ol>
  {#each scores as row, i}
    <li>
      <span class="rank">
        {#if ranks[i] === 1 && row.points > 0}<Icon name="trophy" />{:else}{ranks[i]}.{/if}
      </span>
      <img src={avatarUrl(row.avatar)} alt="" />
      <span class="who">
        <strong>{row.name}</strong>
        <span class="why">
          {#each explain(row) as part}<span>{part}</span>{:else}Deze ronde geen punten{/each}
        </span>
      </span>
      {#if row.roundPoints > 0}<span class="delta">+{row.roundPoints}</span>{/if}
      <span class="total">{row.points} pt</span>
    </li>
  {/each}
</ol>

<style>
  ol { margin: 0; padding: 0; list-style: none; }
  li {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 0;
    border-top: 2px dashed rgba(31, 45, 77, 0.14);
  }
  li:first-child { border-top: none; }
  .rank { flex: none; width: 1.5em; font-weight: 800; text-align: center; }
  li img { flex: none; width: 40px; height: 40px; }
  .who { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .who strong { display: block; }
  .why { display: flex; flex-wrap: wrap; column-gap: 10px; font-size: 0.78rem; color: var(--muted); }
  .delta { flex: none; font-weight: 800; color: #14713f; }
  .total {
    flex: none;
    padding: 2px 10px;
    font-size: 0.9rem;
    font-weight: 800;
    color: #fff;
    background: var(--purple);
    border: 2px solid var(--ink);
    border-radius: 10px;
  }
</style>
