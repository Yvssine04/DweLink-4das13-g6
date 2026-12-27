package tn.dwelink.donationservice.dto;

import jakarta.validation.constraints.NotNull;

public record CreationControleDonRequest(
        @NotNull Boolean emballageIntact,
        @NotNull Boolean dateValide,
        @NotNull Boolean accepte,
        String motifRefus
) {
}