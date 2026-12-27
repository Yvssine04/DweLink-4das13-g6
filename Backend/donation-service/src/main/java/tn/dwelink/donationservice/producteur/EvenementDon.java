package tn.dwelink.donationservice.producteur;

import java.time.LocalDateTime;

/**
 * Message JSON publié sur l'exchange dwelink.events (clé don.*).
 * destinataireId est l'utilisateur à prévenir : le titulaire de la pharmacie pour un don proposé,
 * le donateur pour une décision. Les noms ne sont remplis que pour un don proposé.
 */
public record EvenementDon(
        TypeEvenementDon type,
        Long donId,
        Long destinataireId,
        String nomMedicament,
        String nomPharmacie,
        Integer quantite,
        LocalDateTime date
) {
}
