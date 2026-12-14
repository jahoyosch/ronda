<script lang="ts">
  import { LIMITS } from '../../shared/protocol';
  import { i18n } from '../lib/i18n.svelte';
  import { lastName } from '../lib/store';
  import Sheet from './Sheet.svelte';

  let { open = $bindable(false), onJoin }: { open: boolean; onJoin: (name: string | null) => void } = $props();
  const t = $derived(i18n.t);

  function randomName() {
    const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
    const animal = pick(t.animals);
    const color = pick(t.colors);
    return i18n.lang === 'en' ? `${color} ${animal}` : `${animal} ${color}`;
  }

  let name = $state(lastName() ?? randomName());

  function submit(e: SubmitEvent) {
    e.preventDefault();
    onJoin(name.trim() || randomName());
  }
</script>

<Sheet bind:open title={t.joinTitle} dismissible={false}>
  <form onsubmit={submit} class="join">
    <div class="field">
      <label for="join-name">{t.joinNameLabel}</label>
      <input id="join-name" class="input" maxlength={LIMITS.participantName} bind:value={name} autocomplete="nickname" />
    </div>
    <button type="submit" class="btn btn-primary">{t.joinEnter}</button>
    <button type="button" class="btn btn-ghost link" onclick={() => onJoin(null)}>{t.joinAnonymous}</button>
  </form>
</Sheet>

<style>
  .join {
    display: grid;
    gap: 16px;
  }
  .link {
    text-decoration: underline;
    text-underline-offset: 3px;
    font-weight: 400;
  }
</style>
