package tn.dwelink.inventoryservice.producteur;

import java.time.LocalDateTime;

// Message JSON envoyé dans stockQueue (notification-service a un record avec les mêmes champs)
public record EvenementStock(
        String type,               // "STOCK_FAIBLE"
        Long pharmacieId,
        Long medicamentId,
        int quantiteDisponible,
        int seuilMinimal,
        Long destinataireId,       // le pharmacien qui a fait l'action ; null pour une réservation
        LocalDateTime date
) {}