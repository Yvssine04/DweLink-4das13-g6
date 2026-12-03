package tn.dwelink.inventoryservice.dto;

import java.math.BigDecimal;
import java.util.List;

public record ReservationStockResponse(Long reservationId, Long pharmacieId, List<Ligne> lignes) {
    // prixUnitaire : reservation-service le recopie dans sa ligne de réservation
    // lotIds : les lots dans lesquels on a mis les boîtes de côté
    public record Ligne(Long medicamentId, Integer quantite, BigDecimal prixUnitaire, List<String> lotIds) {}
}