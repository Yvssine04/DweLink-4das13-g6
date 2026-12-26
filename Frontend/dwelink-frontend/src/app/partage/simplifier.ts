/** Minuscules sans accents, pour comparer une recherche. */
export function simplifier(texte: string): string {
  return texte.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}
