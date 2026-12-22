package com.dwelink.reservation.client;

import java.math.BigDecimal;
import java.util.List;

public record ReservationStockResponse(
        Long reservationId,
        Long pharmacieId,
        List<Ligne> lignes
) {
    public record Ligne(Long medicamentId, Integer quantite, BigDecimal prixUnitaire, List<String> lotIds) {
    }
}
