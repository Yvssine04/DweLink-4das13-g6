package tn.dwelink.pharmacyservice.producteur;

import java.time.LocalDateTime;
import tn.dwelink.pharmacyservice.entity.MembrePharmacie;
import tn.dwelink.pharmacyservice.entity.Pharmacie;
import tn.dwelink.pharmacyservice.enums.RoleMembre;
import tn.dwelink.pharmacyservice.enums.StatutPharmacie;

/** Message JSON publié sur l'exchange dwelink.events (clé pharmacie.*). titulaireId est l'id du titulaire dans user-service. */
public record EvenementPharmacie(
        TypeEvenement type,
        Long pharmacieId,
        String nomPharmacie,
        Long titulaireId,
        StatutPharmacie nouveauStatut,
        LocalDateTime date
) {

    public static EvenementPharmacie de(TypeEvenement type, Pharmacie pharmacie) {
        Long titulaireId = pharmacie.getMembres().stream()
                .filter(m -> m.getRole() == RoleMembre.TITULAIRE)
                .map(MembrePharmacie::getUtilisateurId)
                .findFirst()
                .orElse(null);
        return new EvenementPharmacie(type, pharmacie.getId(), pharmacie.getNom(), titulaireId,
                pharmacie.getStatut(), LocalDateTime.now());
    }
}
