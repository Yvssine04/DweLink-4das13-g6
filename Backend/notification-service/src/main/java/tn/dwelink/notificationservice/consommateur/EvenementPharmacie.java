package tn.dwelink.notificationservice.consommateur;

import java.time.LocalDateTime;

/** Message JSON publié par pharmacy-service sur dwelink.events, reçu dans pharmacieQueue (mêmes champs que son EvenementPharmacie). */
public record EvenementPharmacie(
        String type,
        Long pharmacieId,
        String nomPharmacie,
        Long titulaireId,
        String nouveauStatut,
        LocalDateTime date
) {
}
