package tn.dwelink.pharmacyservice.dto;

import java.util.Map;
import tn.dwelink.pharmacyservice.enums.StatutPharmacie;

/** Chiffres du tableau de bord administrateur. parVille va de la ville la plus représentée à la moins représentée. */
public record StatistiquesPharmaciesResponse(
        long total,
        Map<StatutPharmacie, Long> parStatut,
        Map<String, Long> parVille,
        long gardesEnCours,
        long membresEnAttente
) {
}
