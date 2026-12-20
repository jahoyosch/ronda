// Un texto es un párrafo; una lista de textos es una lista con viñetas.
export type LegalBlock = string | string[];
export type LegalDoc = { title: string; intro: string; sections: { h: string; body: LegalBlock[] }[] };
export type LegalSet = {
  draft: string;
  updated: string;
  back: string;
  other: { terms: string; privacy: string };
  terms: LegalDoc;
  privacy: LegalDoc;
};
