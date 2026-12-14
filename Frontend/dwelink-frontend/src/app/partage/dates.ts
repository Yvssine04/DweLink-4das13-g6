/** Date du jour au format yyyy-MM-dd, dans le fuseau de l'utilisateur. */
export function aujourdhui(): string {
  const date = new Date();
  const deuxChiffres = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${deuxChiffres(date.getMonth() + 1)}-${deuxChiffres(date.getDate())}`;
}
