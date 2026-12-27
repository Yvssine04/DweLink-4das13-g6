package tn.dwelink.donationservice.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.time.LocalDate;

/** Le médicament vient du catalogue (medicamentId) ou est écrit librement (nomMedicament) : voir DonServiceImpl. */
public record CreationDonRequest(
        @NotNull @Positive Long pharmacieId,
        @Positive Long medicamentId,
        String nomMedicament,
        @NotNull @Positive Integer quantite,
        @NotNull @FutureOrPresent LocalDate datePeremption
) {
}