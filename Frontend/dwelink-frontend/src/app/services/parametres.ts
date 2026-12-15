import { HttpParams } from '@angular/common/http';

/** Construit les paramètres d'URL en ignorant les filtres vides. */
export function parametres(valeurs: Record<string, string | number | boolean | null | undefined>): HttpParams {
  let params = new HttpParams();
  for (const [cle, valeur] of Object.entries(valeurs)) {
    if (valeur !== null && valeur !== undefined && valeur !== '') {
      params = params.set(cle, valeur);
    }
  }
  return params;
}
