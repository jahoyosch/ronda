import type { Lang } from '../../../shared/templates';
import type { LegalSet } from './types';
import es from './es';
import en from './en';
import pt from './pt';

export const LEGAL_TEXTS: Record<Lang, LegalSet> = { es, en, pt };
export { LEGAL } from './config';

/** Rutas de las páginas legales. Las de otros idiomas llevan al mismo sitio. */
export const LEGAL_PATHS = { terms: '/terminos', privacy: '/privacidad' } as const;
const ALIASES: Record<string, 'terms' | 'privacy'> = {
  '/terminos': 'terms',
  '/terms': 'terms',
  '/termos': 'terms',
  '/privacidad': 'privacy',
  '/privacy': 'privacy',
  '/privacidade': 'privacy'
};
export const legalPage = (path: string) => ALIASES[path.replace(/\/$/, '')] ?? null;
