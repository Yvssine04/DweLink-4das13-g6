package com.dwelink.reservation.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record LigneReservationRequest(
        @NotNull(message = "L'identifiant du médicament est obligatoire")
        @Positive(message = "L'identifiant du médicament est invalide")
        Long medicamentId,

        @NotBlank(message = "Le nom du médicament est obligatoire")
        String nomMedicament,

        @NotNull(message = "La quantité est obligatoire")
        @Positive(message = "La quantité doit être supérieure à 0")
        Integer quantite,

        @NotNull(message = "Le champ ordonnanceRequise est obligatoire")
        Boolean ordonnanceRequise
) {
}
