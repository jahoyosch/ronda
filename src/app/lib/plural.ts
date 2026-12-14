export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
export type Plural = (n: number, forms: PluralForms) => string;

export function makePlural(locale: string): Plural {
  const rules = new Intl.PluralRules(locale);
  return (n, forms) => forms[rules.select(n)] ?? forms.other;
}
