/**
 * Copie de la liste, du plus récent au plus ancien selon le champ de date donné.
 * Sans champ de date, ou à date égale ou absente, le plus grand identifiant passe en premier.
 */
export function plusRecentsDabord<T extends { id: number | string }>(liste: readonly T[], champDate?: keyof T): T[] {
  return [...liste].sort((a, b) => (champDate ? comparer(b[champDate], a[champDate]) : 0) || comparer(b.id, a.id));
}

/** Les dates ISO et les identifiants MongoDB se comparent comme du texte ; une valeur absente est la plus petite. */
function comparer(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  const x = String(a ?? '');
  const y = String(b ?? '');
  return x < y ? -1 : x > y ? 1 : 0;
}
