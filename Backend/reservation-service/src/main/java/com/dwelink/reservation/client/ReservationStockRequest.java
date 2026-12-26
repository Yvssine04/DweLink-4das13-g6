package com.dwelink.reservation.client;

import java.util.List;

public record ReservationStockRequest(
        Long reservationId,
        Long pharmacieId,
        List<Ligne> lignes
) {
    public record Ligne(Long medicamentId, Integer quantite) {
    }
}
