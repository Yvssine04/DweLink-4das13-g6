package tn.dwelink.inventoryservice.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record ReservationStockRequest(
        @NotNull(message = "La réservation est obligatoire") Long reservationId,
        @NotNull(message = "La pharmacie est obligatoire") Long pharmacieId,
        @NotEmpty(message = "Au moins une ligne est obligatoire") List<@Valid Ligne> lignes
) {
    // Une ligne = un médicament et sa quantité
    public record Ligne(
            @NotNull(message = "Le médicament est obligatoire") Long medicamentId,
            @NotNull @Min(value = 1, message = "La quantité doit être au moins 1") Integer quantite) {}
}