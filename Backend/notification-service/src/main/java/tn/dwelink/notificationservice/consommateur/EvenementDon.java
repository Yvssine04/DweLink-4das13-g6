package tn.dwelink.notificationservice.consommateur;

import java.time.LocalDateTime;

/** Message JSON publié par donation-service sur dwelink.events (mêmes champs que son EvenementDon). */
public record EvenementDon(
        String type,
        Long donId,
        Long destinataireId,
        String nomMedicament,
        String nomPharmacie,
        Integer quantite,
        LocalDateTime date
) {
}
