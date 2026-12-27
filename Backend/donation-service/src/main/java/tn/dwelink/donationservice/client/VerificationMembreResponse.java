package tn.dwelink.donationservice.client;

public record VerificationMembreResponse(
        boolean membreActif,
        String role
) {
}
