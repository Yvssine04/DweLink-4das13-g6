package tn.dwelink.notificationservice.consommateur;

import java.time.LocalDateTime;

/** Message JSON publié par inventory-service dans stockQueue (mêmes champs que son EvenementStock). */
public record EvenementStock(
        String type,
        Long pharmacieId,
        Long medicamentId,
        int quantiteDisponible,
        int seuilMinimal,
        Long destinataireId,
        LocalDateTime date
) {
}