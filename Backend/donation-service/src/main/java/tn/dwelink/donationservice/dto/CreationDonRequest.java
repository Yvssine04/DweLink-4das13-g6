package tn.dwelink.donationservice.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.time.LocalDate;

public record CreationDonRequest(
        @NotNull @Positive Long pharmacieId,
        @NotNull @Positive Long medicamentId,
        @NotNull @Positive Integer quantite,
        @NotNull @FutureOrPresent LocalDate datePeremption
) {
}