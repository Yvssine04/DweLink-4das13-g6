package tn.dwelink.pharmacyservice.dto;

import tn.dwelink.pharmacyservice.entity.MembrePharmacie;
import tn.dwelink.pharmacyservice.entity.Pharmacie;
import tn.dwelink.pharmacyservice.enums.StatutPharmacie;
import tn.dwelink.pharmacyservice.enums.RoleMembre;
/** titulairePrenom et titulaireNom ne sont remplis que dans le détail d'une pharmacie, null ailleurs. */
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
        Long titulaireId,
        String titulairePrenom,
        String titulaireNom
) {

    public static PharmacieResponse from(Pharmacie p) {
        Long titulaireId = p.getMembres().stream()
                .filter(m -> m.getRole() == RoleMembre.TITULAIRE)
                .map(MembrePharmacie::getUtilisateurId)
                .findFirst()
                .orElse(null);
        return new PharmacieResponse(p.getId(), p.getNom(), p.getNumeroAutorisation(), p.getAdresse(),
                p.getVille(), p.getLatitude(), p.getLongitude(), p.getTelephone(), p.getStatut(), titulaireId, null, null);
    }

    public PharmacieResponse avecTitulaire(String prenom, String nom) {
        return new PharmacieResponse(id, this.nom, numeroAutorisation, adresse, ville, latitude, longitude,
                telephone, statut, titulaireId, prenom, nom);
    }
}
