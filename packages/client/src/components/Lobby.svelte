<script lang="ts">
  import { tick } from "svelte";
  import { game } from "../stores";
  import { actions } from "../connection";
  import { loadProfile, saveProfile } from "../identity";
  import { takeInvite } from "../invite";
  import { AVATARS, avatarUrl, randomAvatar } from "../avatars";
  import AvatarPicker from "./AvatarPicker.svelte";
  import HomeHero from "./HomeHero.svelte";
  import Icon from "./Icon.svelte";

  // Naam en avatar van de vorige keer staan al klaar.
  const profile = loadProfile();
  let name = profile?.name ?? "";
  let avatar = profile && AVATARS.includes(profile.avatar) ? profile.avatar : randomAvatar();

  // Meteen bewaren, ook de willekeurige avatar: die blijft dan van jou.
  $: saveProfile(name.trim(), avatar);

  let invite = takeInvite();
  let withCode = false; // het veld voor een spelcode is open
  let code = "";

  let picker: AvatarPicker;
  let nameInput: HTMLInputElement;
  let codeInput: HTMLInputElement;
  let missing: "name" | "code" | null = null;

  $: entered = code.trim();
  $: unknown = withCode && entered !== "" && $game.unknownRoom === entered;

  /** Alles ingevuld? Zo niet, wijs dan aan wat er nog mist. */
  function ready(): boolean {
    missing = !name.trim() ? "name" : withCode && !invite && !entered ? "code" : null;
    if (missing) (missing === "name" ? nameInput : codeInput).focus();
    return missing === null;
  }

  async function askCode() {
    withCode = true;
    await tick();
    codeInput.focus();
  }

  // Enter in een veld doet hetzelfde als de grote knop.
  function submit() {
    if (!ready()) return;
    // Een uitnodiging werkt ook als iedereen net even weg is; een zelf ingetypte
    // code controleren we, want die kan een tikfout zijn.
    if (invite) actions.join(name.trim(), avatar, invite);
    else if (withCode) actions.join(name.trim(), avatar, entered, true);
    else actions.create(name.trim(), avatar);
  }

  /** De code bestaat nog niet en dat is de bedoeling: begin er een spel mee. */
  function startWithCode() {
    if (ready()) actions.join(name.trim(), avatar, entered);
  }
</script>

<HomeHero />

<form class="card" novalidate on:submit|preventDefault={submit}>
  {#if $game.info}
    <p class="error" role="status">{$game.info}</p>
  {/if}

  <div class="you">
    <button
      type="button"
      class="avatar"
      aria-label="Kies een andere avatar"
      title="Kies een andere avatar"
      on:click={() => picker.open()}
    >
      <img src={avatarUrl(avatar)} alt="" />
      <span class="edit"><Icon name="pencil" /></span>
    </button>
    <div class="name">
      <label for="name">Jouw naam</label>
      <input
        id="name"
        type="text"
        bind:this={nameInput}
        bind:value={name}
        on:input={() => (missing = null)}
        maxlength="20"
        placeholder="Hoe heet je?"
        autocomplete="nickname"
        aria-invalid={missing === "name"}
      />
    </div>
  </div>
  {#if missing === "name"}<p class="missing" role="alert">Vul eerst je naam in.</p>{/if}

  {#if invite}
    <button class="cta main">Meedoen met {invite}</button>
    <button type="button" class="link" on:click={() => (invite = null)}>Liever een ander spel</button>
  {:else if withCode}
    <label for="room">Spelcode</label>
    <input
      id="room"
      class="code"
      type="text"
      bind:this={codeInput}
      bind:value={code}
      on:input={() => {
        code = code.toUpperCase();
        missing = null;
      }}
      maxlength="8"
      placeholder="bijv. AB3KP"
      autocapitalize="characters"
      autocomplete="off"
      spellcheck="false"
      aria-invalid={missing === "code"}
    />
    {#if missing === "code"}<p class="missing" role="alert">Vul de spelcode in.</p>{/if}
    {#if unknown}
      <p class="missing" role="alert">Er is geen spel met de code {entered}. Klopt de code?</p>
    {/if}
    <button class="cta main">Meedoen</button>
    {#if unknown}
      <button type="button" class="main other" on:click={startWithCode}>
        Nieuw spel met {entered}
      </button>
    {/if}
    <button type="button" class="link" on:click={() => (withCode = false)}>Terug</button>
  {:else}
    <button class="cta main">Nieuw spel</button>
    <button type="button" class="main other" on:click={askCode}>Ik heb een code</button>
  {/if}
</form>

<AvatarPicker bind:this={picker} bind:avatar />

<style>
  .card { max-width: 440px; }
  .error { margin: 0 0 16px; }

  .you { display: flex; align-items: center; gap: 16px; }
  .avatar {
    position: relative;
    flex: none;
    width: 84px;
    margin: 0;
    padding: 0;
    background: none;
    border: none;
    box-shadow: none;
  }
  .avatar:active:not(:disabled) { transform: scale(0.95); box-shadow: none; }
  .avatar img { display: block; width: 100%; }
  .edit {
    position: absolute;
    right: -7px;
    bottom: -5px;
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    font-size: 0.95rem;
    color: var(--ink);
    background: #ffd84d;
    border: 2.5px solid var(--ink);
    border-radius: 50%;
  }
  .edit :global(.icon) { vertical-align: 0; }
  .name { flex: 1; min-width: 0; }
  .name label { margin-top: 0; }
  .missing { margin: 10px 0 0; font-size: 0.9rem; font-weight: 700; color: #a32d2d; }
  input[aria-invalid="true"] { border-color: #a32d2d; }

  .code { font-weight: 800; letter-spacing: 3px; text-transform: uppercase; }
  .code::placeholder { font-weight: 400; letter-spacing: 0; text-transform: none; }

  .main { width: 100%; margin-top: 20px; padding: 15px 20px; font-size: 1.1rem; }
  .main.other { margin-top: 14px; color: var(--ink); background: #fff; }
  .link {
    display: block;
    margin: 14px auto 0;
    padding: 6px;
    font-size: 0.9rem;
    color: var(--muted);
    text-decoration: underline;
    background: none;
    border: none;
    box-shadow: none;
  }
  .link:active:not(:disabled) { transform: none; box-shadow: none; }
</style>
