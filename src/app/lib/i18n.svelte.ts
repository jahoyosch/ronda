import { LANGS, pickLang, type Lang } from '../../shared/templates';
import { makePlural } from './plural';
import es from './messages/es';
import en from './messages/en';
import pt from './messages/pt';

export type Messages = ReturnType<typeof es>;
const LOCALES: Record<Lang, string> = { es: 'es', en: 'en', pt: 'pt-BR' };
const factories: Record<Lang, (p: ReturnType<typeof makePlural>) => Messages> = { es, en, pt };

function initial(): Lang {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('ronda:lang') : null;
  if (saved && (LANGS as string[]).includes(saved)) return saved as Lang;
  for (const l of navigator.languages ?? [navigator.language]) {
    const base = l.slice(0, 2).toLowerCase();
    if ((LANGS as string[]).includes(base)) return base as Lang;
  }
  return pickLang(navigator.language);
}

class I18n {
  lang = $state<Lang>(initial());
  t = $derived(factories[this.lang](makePlural(LOCALES[this.lang])));
  locale = $derived(LOCALES[this.lang]);

  set(l: Lang) {
    this.lang = l;
    localStorage.setItem('ronda:lang', l);
    document.documentElement.lang = LOCALES[l];
  }
}

export const i18n = new I18n();
document.documentElement.lang = i18n.locale;
export const LANG_OPTIONS = LANGS.map((l) => ({ id: l, name: factories[l](makePlural(LOCALES[l])).langName }));
