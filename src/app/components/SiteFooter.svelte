<script lang="ts">
  import { i18n } from '../lib/i18n.svelte';
  import { navigate } from '../lib/router.svelte';
  import { LEGAL, LEGAL_PATHS } from '../lib/legal';
  import Logo from './Logo.svelte';

  const t = $derived(i18n.t);
</script>

<footer class="site-footer">
  <div class="brand-col">
    <span class="brand"><Logo size={22} /> Ronda</span>
    <p>{t.footerPrivacy}</p>
  </div>
  <nav aria-label={t.footerLegal}>
    <ul>
      <li><a href={LEGAL_PATHS.terms} onclick={navigate}>{t.termsLink}</a></li>
      <li><a href={LEGAL_PATHS.privacy} onclick={navigate}>{t.privacyLink}</a></li>
      <li><a href={`mailto:${LEGAL.email}`}>{t.footerContact}</a></li>
    </ul>
  </nav>
  <p class="copy">© {new Date().getFullYear()} Ronda · {t.footerMade}</p>
</footer>

<style>
  .site-footer {
    display: grid;
    gap: 16px 32px;
    margin-top: 56px;
    padding: 24px 0 8px;
    border-top: 1px solid var(--line);
    color: var(--ink-soft);
    font-size: 14px;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--ink);
    font-weight: 750;
    font-size: 16px;
  }
  .brand-col p {
    margin: 8px 0 0;
    max-width: 44ch;
  }
  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 0 20px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    color: var(--ink);
  }
  .copy {
    margin: 0;
  }
  @media (min-width: 720px) {
    .site-footer {
      grid-template-columns: 1fr auto;
      align-items: start;
    }
    .copy {
      grid-column: 1 / -1;
    }
  }
</style>
