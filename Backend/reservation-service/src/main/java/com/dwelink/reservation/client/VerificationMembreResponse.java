package com.dwelink.reservation.client;

public record VerificationMembreResponse(
        boolean membreActif,
        String role
) {
}
