const deuxChiffres = (n: number) => String(n).padStart(2, '0');

/** Date du jour au format yyyy-MM-dd, dans le fuseau de l'utilisateur. */
export function aujourdhui(): string {
  return dateLocale(new Date());
}

/**
 * Valeur d'un champ datetime-local (yyyy-MM-ddTHH:mm), en heure locale. La minute entamée est arrondie
 * à la suivante : utilisée comme minimum, elle n'est donc jamais déjà passée.
 */
export function dateHeureLocale(date: Date): string {
  const arrondie = new Date(Math.ceil(date.getTime() / 60_000) * 60_000);
  return `${dateLocale(arrondie)}T${deuxChiffres(arrondie.getHours())}:${deuxChiffres(arrondie.getMinutes())}`;
}

function dateLocale(date: Date): string {
  return `${date.getFullYear()}-${deuxChiffres(date.getMonth() + 1)}-${deuxChiffres(date.getDate())}`;
}

/** Nombre de jours entre aujourd'hui et une date yyyy-MM-dd ; négatif si elle est passée. */
export function joursRestants(date: string): number {
  return Math.round((Date.parse(date.slice(0, 10)) - Date.parse(aujourdhui())) / 86_400_000);
}
