package tn.dwelink.pharmacyservice.dto;

import tn.dwelink.pharmacyservice.entity.MembrePharmacie;
import tn.dwelink.pharmacyservice.enums.RoleMembre;
import tn.dwelink.pharmacyservice.enums.StatutMembre;

/** prenom et nom viennent de user-service : null s'ils ne sont pas demandés ou pas disponibles. */
public record MembreResponse(
        Long id,
        Long pharmacieId,
        Long utilisateurId,
        RoleMembre role,
        StatutMembre statut,
        String prenom,
        String nom
) {

    public static MembreResponse from(MembrePharmacie m) {
        return from(m, null, null);
    }

    public static MembreResponse from(MembrePharmacie m, String prenom, String nom) {
        return new MembreResponse(m.getId(), m.getPharmacie().getId(), m.getUtilisateurId(), m.getRole(), m.getStatut(),
                prenom, nom);
    }
}
