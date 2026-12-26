/** Date du jour au format yyyy-MM-dd, dans le fuseau de l'utilisateur. */
export function aujourdhui(): string {
  const date = new Date();
  const deuxChiffres = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${deuxChiffres(date.getMonth() + 1)}-${deuxChiffres(date.getDate())}`;
}

/** Nombre de jours entre aujourd'hui et une date yyyy-MM-dd ; négatif si elle est passée. */
export function joursRestants(date: string): number {
  return Math.round((Date.parse(date.slice(0, 10)) - Date.parse(aujourdhui())) / 86_400_000);
}
