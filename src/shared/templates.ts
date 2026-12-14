import type { PaperColor, TemplateId } from './protocol';

export type Lang = 'es' | 'en' | 'pt';
export const LANGS: Lang[] = ['es', 'en', 'pt'];

interface TemplateColumn {
  title: Record<Lang, string>;
  color: PaperColor;
  actions?: boolean;
}

const ACTIONS: TemplateColumn = {
  title: { es: 'Acciones', en: 'Actions', pt: 'Ações' },
  color: 'yellow',
  actions: true
};

export const TEMPLATES: Record<TemplateId, TemplateColumn[]> = {
  retro: [
    { title: { es: 'Qué fue bien', en: 'What went well', pt: 'O que foi bem' }, color: 'mint' },
    { title: { es: 'Qué mejorar', en: 'What to improve', pt: 'O que melhorar' }, color: 'pink' },
    { title: { es: 'Ideas', en: 'Ideas', pt: 'Ideias' }, color: 'sky' },
    ACTIONS
  ],
  starfish: [
    { title: { es: 'Empezar', en: 'Start', pt: 'Começar' }, color: 'mint' },
    { title: { es: 'Dejar de hacer', en: 'Stop', pt: 'Parar' }, color: 'pink' },
    { title: { es: 'Seguir', en: 'Keep', pt: 'Continuar' }, color: 'sky' },
    { title: { es: 'Más de', en: 'More of', pt: 'Mais de' }, color: 'peach' },
    { title: { es: 'Menos de', en: 'Less of', pt: 'Menos de' }, color: 'lavender' },
    ACTIONS
  ],
  ssc: [
    { title: { es: 'Empezar', en: 'Start', pt: 'Começar' }, color: 'mint' },
    { title: { es: 'Parar', en: 'Stop', pt: 'Parar' }, color: 'pink' },
    { title: { es: 'Seguir', en: 'Continue', pt: 'Continuar' }, color: 'sky' },
    ACTIONS
  ],
  proscons: [
    { title: { es: 'Pros', en: 'Pros', pt: 'Prós' }, color: 'mint' },
    { title: { es: 'Contras', en: 'Cons', pt: 'Contras' }, color: 'pink' },
    { title: { es: 'Dudas', en: 'Questions', pt: 'Dúvidas' }, color: 'lavender' }
  ],
  fourL: [
    { title: { es: 'Me gustó', en: 'Liked', pt: 'Gostei' }, color: 'mint' },
    { title: { es: 'Aprendí', en: 'Learned', pt: 'Aprendi' }, color: 'sky' },
    { title: { es: 'Me faltó', en: 'Lacked', pt: 'Faltou' }, color: 'pink' },
    { title: { es: 'Deseo', en: 'Longed for', pt: 'Desejo' }, color: 'lavender' },
    ACTIONS
  ],
  blank: [{ title: { es: 'Ideas', en: 'Ideas', pt: 'Ideias' }, color: 'yellow' }]
};

export function pickLang(input: string | null | undefined): Lang {
  const base = (input ?? '').toLowerCase().slice(0, 2);
  return (LANGS as string[]).includes(base) ? (base as Lang) : 'en';
}
