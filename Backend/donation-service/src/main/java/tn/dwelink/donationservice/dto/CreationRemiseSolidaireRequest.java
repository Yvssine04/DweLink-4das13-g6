package tn.dwelink.donationservice.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PastOrPresent;
import java.time.LocalDate;

public record CreationRemiseSolidaireRequest(
        @NotBlank String beneficiaireRef,
        @NotNull @Positive Integer quantite,
        @NotNull @PastOrPresent LocalDate dateRemise
) {
}