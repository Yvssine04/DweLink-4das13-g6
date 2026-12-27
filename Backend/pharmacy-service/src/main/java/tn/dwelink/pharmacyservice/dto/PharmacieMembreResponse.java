package tn.dwelink.pharmacyservice.dto;

import tn.dwelink.pharmacyservice.entity.MembrePharmacie;
import tn.dwelink.pharmacyservice.entity.Pharmacie;
import tn.dwelink.pharmacyservice.enums.RoleMembre;
import tn.dwelink.pharmacyservice.enums.StatutMembre;
import tn.dwelink.pharmacyservice.enums.StatutPharmacie;

/** Une pharmacie de l'utilisateur connecté, avec le rôle qu'il y occupe et l'état de son adhésion. */
public record PharmacieMembreResponse(
        Long id,
        String nom,
        String numeroAutorisation,
        String adresse,
        String ville,
        Double latitude,
        Double longitude,
        String telephone,
        StatutPharmacie statut,
        RoleMembre role,
        StatutMembre statutMembre
) {

    public static PharmacieMembreResponse from(MembrePharmacie membre) {
        Pharmacie p = membre.getPharmacie();
        return new PharmacieMembreResponse(p.getId(), p.getNom(), p.getNumeroAutorisation(), p.getAdresse(),
                p.getVille(), p.getLatitude(), p.getLongitude(), p.getTelephone(), p.getStatut(), membre.getRole(),
                membre.getStatut());
    }
}
