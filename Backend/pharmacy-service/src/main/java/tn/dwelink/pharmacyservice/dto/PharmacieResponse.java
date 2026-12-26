package tn.dwelink.pharmacyservice.dto;

import tn.dwelink.pharmacyservice.entity.MembrePharmacie;
import tn.dwelink.pharmacyservice.entity.Pharmacie;
import tn.dwelink.pharmacyservice.enums.StatutPharmacie;
import tn.dwelink.pharmacyservice.enums.RoleMembre;
public record PharmacieResponse(
        Long id,
        String nom,
        String numeroAutorisation,
        String adresse,
        String ville,
        Double latitude,
        Double longitude,
        String telephone,
        StatutPharmacie statut,
        Long titulaireId
) {

    public static PharmacieResponse from(Pharmacie p) {
        Long titulaireId = p.getMembres().stream()
                .filter(m -> m.getRole() == RoleMembre.TITULAIRE)
                .map(MembrePharmacie::getUtilisateurId)
                .findFirst()
                .orElse(null);
        return new PharmacieResponse(p.getId(), p.getNom(), p.getNumeroAutorisation(), p.getAdresse(),
                p.getVille(), p.getLatitude(), p.getLongitude(), p.getTelephone(), p.getStatut(), titulaireId);
    }
}
